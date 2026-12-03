import { ApplicationSource } from './generated/prisma/enums'

export const SOURCE_ORDER: ApplicationSource[] = [
  'LINKEDIN',
  'INDEED',
  'JOBSTREET',
  'COMPANY_SITE',
  'REFERRAL',
  'RECRUITER',
  'OTHER',
]

// Not SOURCE_LABEL: lib/discover.ts already uses that name for a posting's job board.
export const APPLICATION_SOURCE_LABEL: Record<ApplicationSource, string> = {
  LINKEDIN: 'LinkedIn',
  INDEED: 'Indeed',
  JOBSTREET: 'JobStreet',
  COMPANY_SITE: 'Company site',
  REFERRAL: 'Referral',
  RECRUITER: 'Recruiter',
  OTHER: 'Other',
}

// Radix Select doesn't allow an empty item value, so the forms use this for "no source"
// and send it as null.
export const UNKNOWN_SOURCE = 'UNKNOWN'
