// The source and next action fields shared by POST /api/jobs and PATCH /api/jobs/[id].
// In each, a missing key stays missing (leave the column alone), and null or "" clears it.
// The transform sits inside .nullable().optional() so it never runs on a missing key.
import { z } from 'zod'
import { ApplicationSource } from './generated/prisma/enums'

const emptyString = z.literal('').transform(() => null)

export const sourceField = z.union([z.enum(ApplicationSource), emptyString]).nullable().optional()

export const nextActionField = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .optional()

// z.iso.datetime() accepts only a full UTC timestamp (ending in Z), so a time with no zone is rejected.
export const nextActionAtField = z
  .union([z.iso.datetime().transform((v) => new Date(v)), emptyString])
  .nullable()
  .optional()

type NextAction = { nextAction?: string | null; nextActionAt?: Date | null }

export const dateHasNote = (data: NextAction): boolean => !data.nextActionAt || !!data.nextAction

export const DATE_NEEDS_NOTE = { path: ['nextAction'], message: 'A date needs a note' }
