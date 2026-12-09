import type { ApplicationStatus } from './generated/prisma/enums'
import { STATUS_LABEL } from './job-status'

// The text of one status history line. The branch order matters: a backfilled row also has a null
// fromStatus, so it must be checked first.
export function statusChangeText(row: {
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  backfilled: boolean
}): string {
  const to = STATUS_LABEL[row.toStatus]

  if (row.backfilled) return `${to} when tracking began`
  if (row.fromStatus === null) return `Added as ${to}`
  return `${STATUS_LABEL[row.fromStatus]} → ${to}`
}
