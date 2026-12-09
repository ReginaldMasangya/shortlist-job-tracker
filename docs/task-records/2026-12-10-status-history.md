---
date: 2026-12-10
status: completed
branch: feat/status-history
baseline: a084c2a
---

# Status history

**Request:** "Run on multi-agent mode, implement this plan: docs/status-history-plan.md". The acceptance
criteria are that plan's Decisions, Steps and Checks ([[status-history-plan]]), plus the Architect's extra
cases below.

**Outcome:** completed. All run checks passed and the Reviewer approved the final state. The work is
uncommitted. The migration is applied to the live database.

## What changed

| Path | Why |
|---|---|
| `prisma/schema.prisma` | `StatusChange` model, `statusChanges` back-relation, index on `(jobApplicationId, changedAt)` |
| `prisma/migrations/20261210000000_status_history/migration.sql` | Create the table, then backfill one starting row per existing job (ADR 0002) |
| `app/api/jobs/[id]/route.ts` | A body with `status` runs in a transaction that locks the row, keeps the appliedAt rule, and records a real change |
| `app/api/jobs/route.ts`, `app/api/discover/[id]/save/route.ts` | Nested create of the starting row |
| `lib/status-history.ts` | Line text for one row |
| `lib/manila-time.ts` | `formatManilaDate`, a date-only Manila formatter |
| `app/(protected)/jobs/page.tsx`, `components/JobDetail.tsx` | Load the rows newest first and show the Status history section |
| `docs/concept.md` | Status history marked done (feature table and build order) |

## Decisions and tradeoffs

- The user's decisions are in the plan. None changed.
- **Row lock in PATCH.** The plan promised that two tabs can't record the wrong from status. The
  Architect showed that a plain read inside a transaction doesn't keep that promise at Postgres's default
  isolation level, because the read takes no lock. The Builder reads with `SELECT … FOR UPDATE` through
  `tx.$queryRaw`, so a second request waits for the first to commit. The Orchestrator judged this a way to
  keep the agreed promise, not a change to it, and went ahead. The user was told and can ask for the pure
  Prisma version instead.
- **Migration command.** The plan said `prisma migrate dev --create-only`. That needs a shadow database
  (a temporary copy Prisma creates) and can offer a reset. Instead the Builder wrote the SQL by hand. The
  Orchestrator checked it against `prisma migrate diff --from-config-datasource --to-schema` (read-only)
  and found the schema part identical. Then it applied the migration with `migrate deploy`.
- **Date-only formatter.** `lib/manila-time.ts` had no date-only function, and `JobDetail`'s own
  `formatDate` uses UTC. A new `formatManilaDate` was added, so a change made before 08:00 Manila shows
  the right day.
- Ordering ties break on `id`. An empty history shows "No status history yet.", like Contacts.

## Roles

Orca Run `run_2167eedd8a33`. Models are as shown in Orca's launch receipts.

| Role | Model | Dispatch | Result |
|---|---|---|---|
| Architect | gemini-4-carbon (medium) | `ctx_e6e23e2ac8e3` | Sound with changes: 2 plan contradictions, 6 traps, 6 missing cases |
| Builder | claude-sonnet-5-5 | `ctx_f8a060bb0273` | Delivered Steps 1–5 in one pass; no blockers |
| Verifier | claude-sonnet-5-5 | `ctx_dc590254e1a4` | All run checks passed |
| Reviewer | gemini-4-neon (medium) | `ctx_99e302fd242e` (static), `ctx_0ce0c248180c` (final) | No findings; Approve |

There were no retries or failed launches. Bug Hunter was skipped because no failure needed diagnosis.
Security Auditor was skipped because the change adds writes inside routes that already check the session
and scope by `userId`. The new raw query is parameterized and keeps the `userId` filter, which the
Reviewer checked.

## Setup and harness gaps

- This worktree had no `node_modules`, `.env`, `.env.local` or `prisma.config.ts`. The Orchestrator ran
  `npm ci` and copied the three git-ignored files from the main checkout, then ran `npx prisma generate`.
- The role files point to `.claude/scripts/snapshot.ps1` and the Builder guard hooks. Those scripts don't
  exist, so file identity was checked with `sha256sum` against `ai-dev-environment/run/identity.txt`, and
  the Builder's allowed paths were enforced by its packet only.

## Verification

| Check | Result | Source |
|---|---|---|
| `npx tsc --noEmit` | Exit 0 before and after | Orchestrator (before), Builder, Verifier |
| `npm run lint` | Exit 1 with the same 1 error (`prisma/seed.ts:41`) and 10 warnings as before | Orchestrator (before), Builder, Verifier |
| Migration SQL vs `prisma migrate diff` | Schema part identical | Orchestrator |
| `migrate deploy`, then `migrate status` | Applied; "Database schema is up to date!" | Orchestrator |
| Fingerprint of all 20 jobs | `a0d9ea09…` before, after the migration, and after test cleanup | Orchestrator, Verifier |
| Backfill (Check 4) | 20/20 jobs have exactly one row: backfilled, from status empty, to status = job status, date set | Orchestrator |
| API (Check 5) | Starting rows; one row per real change; none for same or no status; 404 unknown id; 400 body adds no row; appliedAt stamp vs explicit date; discovery Save 201 then 409 with no extra row; logged-out request redirected | Verifier |
| Browser (Check 6) | Quick change, backwards move, untouched Edit save adds nothing, Edit status change adds one line, backfilled line, "Added as" last, same-day order and dots, Manila date at the UTC day boundary, 375px, both themes | Verifier |
| Cascade (Check 7) | Deleting the 4 test jobs left no rows | Verifier |

The file hashes matched `identity.txt` before and after the Verifier's run, and again in the Reviewer's
final pass.

## Gaps

- Not tested: another user's job id (only one user exists), two tabs changing status at once, the Edit
  dialog opened without `?job=`, and the dialog's `{status, appliedAt: null}` body. The Reviewer judged
  that none of these needed a check before closeout.
- Tested only in Chromium (Orca's browser) at emulated widths, on a machine set to Manila time.
- `ai-dev-environment/history.mjs` prints `changedAt` 8 hours early. The `pg` library reads a time-zone-less
  column as local time. The app shows the right dates.

## Follow-ups (owner: project owner)

- The Applied date still shows the UTC day (seen again: a job stamped 17:04 UTC showed "Dec 9" for Applied
  and "Dec 10" in Status history). `formatManilaDate` could replace `JobDetail`'s `formatDate`, but
  check first: `appliedAt` from the edit form is stored as UTC midnight.
- Reply rate by source gets its own branch, per the plan.

## Final file identity (SHA-256)

```text
b99c98cfc9fae938d5ab3d4bb2fc4e0f901275e694a446245a724ffa4920ce2c  prisma/schema.prisma
b28e666f4b53c135faa3b771ab52e8bf6a2acc040188b5e3353121f014d1d555  prisma/migrations/20261210000000_status_history/migration.sql
a5e09919e2a35bc6ea61ee46510b946888bc3ccbe4e0540f58b9bdfc3c62c23d  app/api/jobs/[id]/route.ts
761e1cf5b818991d6a075d46dd15347ab188ec359daf74f90af2beced22d7a2d  app/api/jobs/route.ts
9224e98e41d170a1c488b3f9eac918e1769ef6586e39258386c5ba366e66efd5  app/api/discover/[id]/save/route.ts
fcf6b709d9e1fd6315bd6179e2406a885a1e5ea7c23799e399b003c60afa3a44  lib/status-history.ts
d016899684ac91b48d759800c6c2261ac060ff0b049ca554334bf7a1108a9fb2  lib/manila-time.ts
5d28c2f8e326ba31c11c1ac42d282bc6c953c4c1a1fff8ad66401a1eb31bb581  app/(protected)/jobs/page.tsx
64a0ac0a4ffd6f0207665af8e0df9e46504d25601cf6c34850558d40e8f95b76  components/JobDetail.tsx
7a3c84067492ab90564a86e44ffa127e6f18c293d610e3beac076bdd6b9126d0  docs/concept.md
```
