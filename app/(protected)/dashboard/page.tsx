import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from "@/lib/prisma"
import { Card, CardContent } from "@/components/ui/card"
import NewPostings from "@/components/NewPostings"
import UpcomingList, { type UpcomingRow } from "@/components/UpcomingList"
import { formatManila } from "@/lib/manila-time"

const STATS = [
  { status: "APPLIED", label: "Applied" },
  { status: "INTERVIEW", label: "Interviewing" },
  { status: "OFFER", label: "Offers" },
  { status: "REJECTED", label: "Rejected" },
] as const

// Every dated next action on a job that isn't rejected, soonest first. No row limit, so old
// overdue items can't push out tomorrow's interview.
async function getUpcoming(userId: string): Promise<UpcomingRow[]> {
  const jobs = await prisma.jobApplication.findMany({
    where: {
      userId,
      status: { not: "REJECTED" },
      nextAction: { not: null },
      nextActionAt: { not: null },
    },
    select: { id: true, company: true, role: true, nextAction: true, nextActionAt: true },
    orderBy: { nextActionAt: "asc" },
  })

  const now = new Date()

  return jobs.map((job) => ({
    id: job.id,
    company: job.company,
    role: job.role,
    note: job.nextAction!, // the where above excludes null for both
    at: job.nextActionAt!.toISOString(),
    timeLabel: formatManila(job.nextActionAt!),
    overdue: job.nextActionAt! < now,
  }))
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user.id) {
    redirect('/login')
  }

  const [jobs, upcoming] = await Promise.all([
    prisma.jobApplication.findMany({
      where: { userId: session.user.id },
      select: { status: true },
    }),
    getUpcoming(session.user.id),
  ])

  return (
    <section className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {session.user.name}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {STATS.map(({ status, label }) => (
          <Card key={status}>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="text-3xl font-bold text-foreground">
                {jobs.filter((job) => job.status === status).length}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <section aria-label="Upcoming" className="space-y-3">
        <div className="flex items-baseline gap-3">
          <h2 className="text-[15px] font-bold">Upcoming</h2>
          <span className="text-sm text-muted-foreground">Manila time</span>
        </div>
        <UpcomingList rows={upcoming} />
      </section>

      <NewPostings userId={session.user.id} />
    </section>
  )
}
