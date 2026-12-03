---
date: 2026-12-04
status: completed
branch: feat/source-next-action
baseline: c85566b
---

# Source, next action and the Upcoming list

**Request:** "Run on orca mode. Implement docs/source-next-action-plan.md". The acceptance criteria are
that plan's Decisions, Steps and Checks ([[source-next-action-plan]]), plus the Architect's extra cases
below.

**Outcome:** completed. All checks passed and the Reviewer approved the final state. The work is
uncommitted. The migration is applied to the live database.

## What changed

| Path | Why |
|---|---|
| `prisma/schema.prisma`, `prisma/migrations/20261204000000_add_recruiter_source/` | Add `RECRUITER` to `ApplicationSource` |
| `lib/application-source.ts` | Source order, labels and the forms' "Unknown" stand-in |
| `lib/manila-time.ts` | Manila input to UTC, UTC to input, display text |
| `lib/next-action-schema.ts` | Field rules shared by both API routes |
| `app/api/jobs/route.ts`, `app/api/jobs/[id]/route.ts` | Accept and validate the three fields |
| `components/AddFormJob.tsx`, `components/EditJobDialog.tsx` | New inputs |
| `components/JobDetail.tsx` | Show source and next action |
| `components/UpcomingList.tsx`, `app/(protected)/dashboard/page.tsx` | Upcoming list with Done and Undo |
| `docs/concept.md` | Real source values, feature statuses |

## Decisions and tradeoffs

- The user's decisions are in the plan. None changed.
- In PATCH, a missing key means "leave alone" and `null` means "clear". The Zod transforms sit inside
  `.nullable().optional()`, so they never run on a missing key. Otherwise a status-only update would be
  rejected.
- Overdue and time text are computed on the server. They don't update while the page stays open.
- Undo overwrites a next action added to the same job within its 6 seconds. A failed Undo has no retry
  button. The Reviewer judged both acceptable.

## Roles

Orca Run `run_d02585a5189d`. Models are as shown in Orca's launch receipts.

| Role | Model | Dispatch | Result |
|---|---|---|---|
| Architect | gemini-4-carbon (medium) | `ctx_82fc1cc3e357` | Design sound; implementation traps and missing cases listed |
| Builder | claude-sonnet-5-5 | `ctx_e39ec0177157`, fix `ctx_582ab6862292` | Delivered; one review nit applied |
| Verifier | claude-sonnet-5-5 | `ctx_4a1c0c141029` | All checks passed |
| Reviewer | gemini-4-neon (medium) | `ctx_e5c402305e63`, final `ctx_5a6c386cd92f` | Approved |

Bug Hunter was skipped: no failure needed diagnosis. Security Auditor was skipped: the change adds
fields to routes that already check the session and scope by `userId`, and the Reviewer checked that
scoping.

## Verification

| Check | Result | Source |
|---|---|---|
| `npx tsc --noEmit` | Exit 0 | Verifier |
| `npm run lint` | Exit 1 with the same 1 error (`prisma/seed.ts:41`) and 10 warnings as before the change | Orchestrator (before), Verifier (after) |
| `npx prisma migrate deploy`, then `migrate status` | Exit 0; "Database schema is up to date!" | Orchestrator |
| Fingerprint of all 20 existing jobs | Same before and after the migration, and after test cleanup | Orchestrator, Verifier |
| API: whitespace note with date, one field of the pair, time with no zone or `+08:00` | 400 each | Verifier |
| API: status-only PATCH; unknown id | 200 with next action kept; 404 | Verifier |
| Browser: every case in the plan's Checks | Passed | Verifier |
| Extra cases: note without date, pre-08:00 Manila time, immediate Undo, empty message after the last Done, expired session | Passed | Verifier |

Failed attempts kept from the run: one automated Save click in the Edit dialog did not submit and the
next did. It probably landed during the dialog's opening animation, which isn't proven. One Undo
attempt came after the pop-up had closed.

## Review findings

- Nit: the dashboard ran two independent queries in sequence. Fixed with `Promise.all`, then re-verified.
- No Important findings in either round.

## Gaps

- Tested only in Chromium at emulated widths, on a machine set to Manila time.
- Not tested: another user's job id at runtime, a failed Undo, a double-click on Done, a network failure.

## Follow-ups (owner: project owner)

- `AddFormJob` treats an expired session as success and loses the input. Use `messageFromResponse`.
- The Applied date shows the UTC day, so it is a day early for jobs added before 08:00 Manila.
- The icon-only Add Application button has no accessible name at phone width.
- The dialog scrollbar is white in the dark theme.
- Status history is the next branch, per the plan.

## Final file identity (SHA-256)

```text
fd412688cb333d4cbba1318a6194b76269d466522b44b598b6e023cf89898d0b  app/(protected)/dashboard/page.tsx
82cf9d7c2cb3d0df6aa7ae84b71bf86df7e3e44e748849395849be2ff0f6ce05  app/api/jobs/[id]/route.ts
ea7577e6aa8796d3f3114f3aa97f10111f9735947e32372f927925b5c565c56d  app/api/jobs/route.ts
59a9718051ec9fb84abac5c737ab24eddf8997669fe36e9c2310d02d274831dc  components/AddFormJob.tsx
0ac29e95f8ed36e2700c1515ae342f7ed238ab11fa6f00e8707c683038a1a5d9  components/EditJobDialog.tsx
0cee04939db34e366607889d6b7bbc67e7f073ab4790ae8e7b50b7fdb4ddd7fb  components/JobDetail.tsx
532a1f275643573ff2061efec69ca4731913980221a20a6e8560e05c693d1ea4  components/UpcomingList.tsx
8c0cd4912d92bee2e862776b515bfaa311adc58e8cdbfc8edcdc50e93938afc7  docs/concept.md
b7278bbdc910dcd6f92413b8219fcaf023a95727c447e553bc13799663da97ab  lib/application-source.ts
78eaab4e638245f04738d42d4b7c8342921f52083f5c31028c2ab34cf7f29ab8  lib/manila-time.ts
7ea12f9e7001b585ed376ef7bec2c3bd6ffcd04f5399c859000f1f20c8cc5cbd  lib/next-action-schema.ts
d058d31d6db7f1c18b2532586de75374dbc1b6666439ff6245bb77351a778045  prisma/schema.prisma
3cf04ed3b3258cceadcb158cd35cf09303c4f05fbd6d93ceb639379102f65deb  prisma/migrations/20261204000000_add_recruiter_source/migration.sql
```
