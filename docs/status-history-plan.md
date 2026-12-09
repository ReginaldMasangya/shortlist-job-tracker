---
date: 2026-12-10
status: ready to build
branch: feat/status-history
---

# Plan: status history

Record every status change on a job, and show the job's status history on the job detail. Terms are
defined in `CONTEXT.md`: status change, from status, to status, starting status, status history.

**Starting point:** the branch has no commits of its own. Only `PATCH /api/jobs/[id]`
(`app/api/jobs/[id]/route.ts`) changes a job's status. Both the quick status control
(`components/JobStatusControl.tsx`) and the edit dialog (`components/EditJobDialog.tsx`) call it.
Jobs are created in two places: `POST /api/jobs` (`app/api/jobs/route.ts`) and discovery's Save
(`app/api/discover/[id]/save/route.ts`, which always creates `WISHLIST`). The edit dialog always
sends `status`, even when the user didn't change it.

## Approval

On 10 Dec 2026 the user gave a blanket approval, "like last time". For the work in this plan, that
covers:

- every code and doc change, across multiple files, without stopping for an OK on each
- the migration and its backfill in step 1, which run on the live Supabase database
- every test and check, including the ones under "Checks"

Still explain each check and what its result shows, because the user is learning testing. There's no
need to wait for an OK. The approval doesn't cover commits, pushes or pull requests.

## Decisions

Made by the user:

| Topic | Decision |
|---|---|
| Scope | Recording, plus a timeline on the job detail. Reply rate by source gets its own branch. |
| What counts | A row only when the status really changes. Backward moves and fixes to a wrong click are recorded too. |
| Creation | Writes a starting row: from status empty, to status the starting status. Both create routes do this. |
| Names | `fromStatus` and `toStatus`. Not "current", which means the job's status now. |
| Existing jobs | One backfilled starting row each: to status is the job's status today, dated when the backfill runs, marked `backfilled`. See ADR 0002. |
| Backfill | Plain SQL inside the migration that creates the table. |
| Editing | Read-only. No editing or deleting rows. Deleting a job deletes its history. |
| Timeline order | Newest first. |
| Who writes the code | Builder writes all of it, function bodies included. This is for this branch only. |
| Record | A task record that lists every role action. |

Proposed by Claude and accepted with the plan:

- The timeline is a "Status history" section straight after Next action in `components/JobDetail.tsx`.
- Each line shows the to status's dot, its text and a date only (Manila time). Lines sort by the full
  stored time, so two changes on one day stay in order.
- Line text: a starting status reads "Added as Wishlist". A change reads "Wishlist → Applied". A
  backfilled row reads "Interview when tracking began".
- In PATCH, the current status is read inside the same transaction as the writes, so two tabs
  changing the status at once can't record the wrong from status.

## Steps

1. **Schema, migration and backfill.**
   - Add a `StatusChange` model to `prisma/schema.prisma`: `id`, `jobApplicationId`, `fromStatus`
     (`ApplicationStatus?`, null for a starting status), `toStatus` (`ApplicationStatus`),
     `changedAt` (`DateTime @default(now())`), and `backfilled` (`Boolean @default(false)`).
     Relation to `JobApplication` with `onDelete: Cascade`, like `Contact` and `Document`. Add the
     back-relation on `JobApplication` and an index on `(jobApplicationId, changedAt)`.
   - Create the migration with `npx prisma migrate dev --create-only`, so it isn't applied yet. Name it
     like `20261210000000_status_history`.
   - Append the backfill to the migration's SQL: one `INSERT … SELECT` from `"JobApplication"`, with
     `gen_random_uuid()::text` for `id`, `NULL` for `fromStatus`, the job's `status` for `toStatus`,
     `now()` for `changedAt` and `true` for `backfilled`.
   - Apply it with `npx prisma migrate deploy`, then run `npx prisma generate`. If Prisma offers to
     reset the database, decline and stop. Restart `npm run dev` afterwards, since a running server
     keeps the old Prisma client.
2. **PATCH route** (`app/api/jobs/[id]/route.ts`). When the body has a `status`, use an interactive
   `prisma.$transaction(async (tx) => …)`:
   - Read the job's current `status` and `appliedAt`, scoped by `id` and `userId`. Not found → 404.
   - Keep the existing `appliedAt` stamp rule (moving off `WISHLIST` with no date stamps today).
   - Update the job.
   - Only if the new status differs from the one read, create a `StatusChange` with the old status as
     `fromStatus` and the new one as `toStatus`.
   - A body without `status` keeps today's plain update, with no transaction needed.
3. **Create routes.** In `app/api/jobs/route.ts` (POST) and `app/api/discover/[id]/save/route.ts`,
   create the job and its starting row together: a nested `create` inside
   `prisma.jobApplication.create` is one transaction already. Keep the save route's P2002 → 409
   handling working.
4. **Helper in `lib/`.** A function that turns one row into its line text, following the three forms
   under "Decisions". Use `STATUS_LABEL` from `lib/job-status.ts`.
5. **Job page.**
   - In `app/(protected)/jobs/page.tsx`, add the rows to the selected job's `include`, ordered by
     `changedAt` descending. Update the matching type in `components/JobDetail.tsx` (line 13).
   - In `components/JobDetail.tsx`, add the "Status history" section after Next action, using
     `SectionLabel`, `STATUS_DOT` and the date formatting in `lib/manila-time.ts`.
6. **Docs.** In `docs/concept.md`, mark Status history as done when the checks pass.

`AGENTS.md` says to read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js
code.

## Checks

The project has no test framework, and this plan doesn't add one.

1. `npx tsc --noEmit` passes.
2. `npm run lint` shows no new errors. Run it before the changes too, for comparison.
3. Before the migration, take a read-only fingerprint of all job rows. After it, the fingerprint is the
   same, and `npx prisma migrate status` is clean.
4. After the migration, every existing job has exactly one row, and it is backfilled with the job's
   current status as its to status.
5. API, signed in:
   - A status-only PATCH to a new status adds one row with the right from and to status.
   - A PATCH with the same status, or with no status, adds no row.
   - A PATCH for an unknown id returns 404 and adds no row.
   - POST `/api/jobs` creates exactly one starting row. So does discovery's Save. A second Save still
     returns 409 and adds no row.
6. Browser, signed in:
   - A quick status change shows at the top of Status history straight away after refresh.
   - Saving the edit dialog without touching status adds nothing to the history.
   - Moving backwards (Interview → Applied) shows as its own line.
   - An old job shows its "… when tracking began" line. A new job ends with "Added as …".
   - The section is readable at phone width and in both themes.
7. Deleting a test job removes its rows too (cascade).

The API and browser checks write to the live database. Use jobs created for the test and delete them
after. Check the fingerprint again at the end.

## How to run it

This is a run of "multi-agent mode", which the user is testing on this branch.

- The harness files are git-excluded, so they live only in the main checkout, not in this worktree.
  Read `C:\myspace\myproject01\.claude\handoff.md`, `C:\myspace\myproject01\.claude\model-defaults.md`
  and `C:\myspace\myproject01\ai-dev-environment\agents\`.
- Start the roles as Orca workers with `orca orchestration worker-start`.
- Keep workers off the database. The main session runs every Prisma command that touches the live
  database. That's already approved.
- Test in Orca's built-in browser with the account in `prisma/seed.ts`.
- Record every role action: dispatch ids, models from Orca's launch receipts, results, retries and
  failed attempts. Explain any role that's skipped and why.
- Save the task record in `docs/task-records/` and link it in the final response.
