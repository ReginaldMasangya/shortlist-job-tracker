// Next action times are typed and shown in Manila time, and stored in UTC.
// Manila is always UTC+8: it has no daylight saving.
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000

// ISO timestamp -> "yyyy-MM-ddTHH:mm" in Manila, the value of a datetime-local input.
export function isoToManilaInput(iso: string): string {
  return new Date(new Date(iso).getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 16)
}

// "yyyy-MM-ddTHH:mm" read as Manila time -> UTC ISO timestamp, or null if it isn't a real time.
export function manilaInputToIso(text: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return null

  const date = new Date(`${text}:00+08:00`)
  if (Number.isNaN(date.getTime())) return null

  // Date rolls an impossible day over (31 Feb becomes 3 Mar), so the text must survive the round trip.
  const iso = date.toISOString()
  return isoToManilaInput(iso) === text ? iso : null
}

// Date only, in Manila time: "Dec 10, 2026".
export function formatManilaDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatManila(date: Date): string {
  return date.toLocaleString('en-US', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
