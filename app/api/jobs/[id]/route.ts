import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isRecordNotFound } from '@/lib/prisma-errors'
import type { ApplicationStatus } from '@/lib/generated/prisma/enums'
import { z } from 'zod'
import { getServerSession } from 'next-auth'
import {authOptions} from '@/app/api/auth/[...nextauth]/route'
import {
  DATE_NEEDS_NOTE,
  dateHasNote,
  nextActionAtField,
  nextActionField,
  sourceField,
} from '@/lib/next-action-schema'

const emptyToNull = (v: string | null | undefined) => (v === ''? null:v)

const updateSchema = z.object({
  company: z.string().min(1).optional(),
  role: z.string().min(1).optional(),
  status: z.enum(['WISHLIST', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED']).optional(),
  link: z.union([z.url(), z.literal('')]).optional().transform(emptyToNull),
  salary: z.string().optional().transform(emptyToNull),
  notes: z.string().optional().transform(emptyToNull),
  // null clears the date. null must come first: z.coerce.date() turns null into 1970-01-01.
  appliedAt: z.union([z.null(), z.coerce.date()]).optional(),
  requirements: z.array(z.string()).optional(),
  source: sourceField,
  nextAction: nextActionField,
  nextActionAt: nextActionAtField,
})
  // Sent together or not at all, so a partial update can't leave a date without a note.
  .refine((data) => (data.nextAction !== undefined) === (data.nextActionAt !== undefined), {
    path: ['nextAction'],
    message: 'Send the next action and its date together',
  })
  .refine(dateHasNote, DATE_NEEDS_NOTE)

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  const {id} = await params

  if (!session?.user.id){
    return NextResponse.json(
      {error: 'Unauthorized'},
      {status: 401}
    )
  }

  const body = await req.json()
  const parsed = updateSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  try {
    const userId = session.user.id
    const { status, ...rest } = parsed.data

    // No status in the body: today's plain update, no history to write.
    if (status === undefined) {
      const job = await prisma.jobApplication.update({
        where: { id, userId },
        data: rest,
      })

      return NextResponse.json(job)
    }

    // A status in the body: read the current row, update it and record the change in one transaction.
    const job = await prisma.$transaction(async (tx) => {
      // FOR UPDATE locks the row until this transaction ends, so a second tab changing the status
      // at the same moment waits here and then reads the new status, not a stale one.
      const rows = await tx.$queryRaw<{ status: ApplicationStatus; appliedAt: Date | null }[]>`
        SELECT "status", "appliedAt" FROM "JobApplication"
        WHERE "id" = ${id} AND "userId" = ${userId} FOR UPDATE`
      const current = rows[0]

      if (!current) return null

      const data = { ...rest, status }

      // Moving a job off WISHLIST means it was just applied for. Stamp today's date if it has none,
      // unless the body sends a date. A null in the body doesn't count: an applied job needs a date.
      if (status !== 'WISHLIST' && !data.appliedAt) {
        if (current.status === 'WISHLIST' && current.appliedAt === null) {
          data.appliedAt = new Date()
        }
      }

      const updated = await tx.jobApplication.update({
        where: { id, userId },
        data,
      })

      // Only a real change is recorded. The edit dialog always sends status, even when untouched.
      if (status !== current.status) {
        await tx.statusChange.create({
          data: { jobApplicationId: id, fromStatus: current.status, toStatus: status },
        })
      }

      return updated
    })

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 })
    }

    return NextResponse.json(job)
  } catch (err) {
    if (isRecordNotFound(err)){
      return NextResponse.json({error: "Job not found"}, {status: 404})
    }

    throw err
  }
  

  
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  const {id} = await params

  if (!session?.user.id){
    return NextResponse.json(
      {error: 'Unauthorized'},
      {status: 401}
    )
  }

  try {
    await prisma.jobApplication.delete({
      where: { 
        id: id,
        userId: session.user.id 
      },
    })

    return NextResponse.json({ message: 'Job deleted successfully' })
  } catch (err) {
    if (isRecordNotFound(err)){
      return NextResponse.json({error: "Job not found"}, {status: 404})
    }

    throw err
  }
}