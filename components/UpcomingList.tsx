'use client'
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { messageFromResponse } from '@/lib/api-error'

export type UpcomingRow = {
  id: string
  company: string
  role: string
  note: string
  at: string // exact ISO timestamp, sent back by Undo
  timeLabel: string // formatted on the server, in Manila time
  overdue: boolean // decided on the server, so the first client render matches
}

// Includes the note and time, so a job that later gets a different next action isn't still hidden.
const rowKey = (row: UpcomingRow): string => JSON.stringify([row.id, row.at, row.note])

// Returns an error message, or null on success.
async function patchNextAction(id: string, nextAction: string | null, nextActionAt: string | null): Promise<string | null> {
  try {
    const res = await fetch(`/api/jobs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nextAction, nextActionAt }),
    })

    return await messageFromResponse(res)
  } catch (err) {
    console.error('Next action update failed.', err)
    return 'Something went wrong. Please try again.'
  }
}

// The dashboard's Upcoming rows. The Done and Undo logic lives here, not in a row, because a done
// row leaves the list while its Undo pop-up is still on screen.
export default function UpcomingList({ rows }: { rows: UpcomingRow[] }): React.JSX.Element {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [hidden, setHidden] = useState<string[]>([]) // done, possibly before the refresh arrives
  const [busy, setBusy] = useState<string[]>([])

  const refresh = (): void => startTransition(() => router.refresh())

  const undo = async (row: UpcomingRow): Promise<void> => {
    const message = await patchNextAction(row.id, row.note, row.at)

    if (message) {
      toast.error(`Could not undo "${row.note}". ${message}`)
      return
    }

    // Unhide here rather than waiting for fresh rows: Done's refresh may still be in flight.
    setHidden((keys) => keys.filter((k) => k !== rowKey(row)))
    refresh()
  }

  const done = async (row: UpcomingRow): Promise<void> => {
    const key = rowKey(row)
    setBusy((keys) => [...keys, key])

    const message = await patchNextAction(row.id, null, null)
    setBusy((keys) => keys.filter((k) => k !== key))

    if (message) {
      toast.error(message)
      return
    }

    setHidden((keys) => [...keys, key])
    refresh()
    toast(`Done · ${row.company}, ${row.role}`, {
      duration: 6000,
      action: { label: 'Undo', onClick: () => undo(row) },
    })
  }

  const visible = rows.filter((row) => !hidden.includes(rowKey(row)))

  if (visible.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
        Nothing scheduled. Add a next action with a date to a job and it shows up here.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {visible.map((row) => (
        // `relative` anchors the link's overlay, which makes the whole row clickable. The Done
        // button sits above it with `relative z-10`, so it isn't nested inside the link.
        <div
          key={row.id}
          className="group relative flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 hover:border-ring/40"
        >
          <div className="min-w-0 flex-1">
            <Link
              href={`/jobs?job=${row.id}`}
              className="font-semibold leading-tight wrap-anywhere after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring group-hover:underline"
            >
              {row.note}
            </Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground wrap-anywhere">
              <b className="font-semibold text-foreground">{row.company}</b>
              <span>{row.role}</span>
              <span>{row.timeLabel}</span>
              {row.overdue && (
                <span className="rounded-full bg-destructive/10 px-2 text-[11px] font-semibold leading-5 text-destructive">
                  Overdue
                </span>
              )}
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="relative z-10 shrink-0"
            onClick={() => done(row)}
            disabled={busy.includes(rowKey(row))}
          >
            Done
          </Button>
        </div>
      ))}
    </div>
  )
}
