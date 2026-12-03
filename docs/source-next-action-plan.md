---
date: 2026-12-03
status: ready to build
branch: feat/source-next-action
---

# Plan: source and next action

Let the user record where a job came from and what they plan to do next on it, and list upcoming
next actions on the dashboard. Terms are defined in `CONTEXT.md`.

**Starting point:** the branch has no commits of its own. `source`, `nextAction` and `nextActionAt`
already exist on `JobApplication`, in the schema and the live database. No form or page shows them.
Only `app/api/discover/[id]/save/route.ts` writes one (`source: 'COMPANY_SITE'`).

## Approval

On 3 Dec 2026 the user approved this plan and said: "I approve for all tests and changes". For the
work in this plan, that covers:

- every code and doc change, across multiple files, without stopping for an OK on each
- the database migration in step 1, which runs on the live Supabase database
- every test and check, including the ones under "Checks"

Still explain each check and what its result shows, because the user is learning testing. There's no
need to wait for an OK. The approval didn't mention commits, pushes or pull requests.

## Decisions

Made by the user:

| Topic | Decision |
|---|---|
| Scope | The fields plus the dashboard Upcoming list. Status history gets its own branch next. |
| Note and date | The date is optional. A date needs a note. |
| Time zone | Typed times are read as Manila time and always shown in Manila time. |
| Finishing | A Done button on each Upcoming row clears the note and date. No history is kept. |
| Rejected jobs | Hidden from Upcoming. Their note and date stay saved. All other statuses show. |
| Source values | Keep the six in the schema and add `RECRUITER`, for when a recruiter made first contact. |
| Who writes the code | Builder writes all of it, function bodies included. This is for this branch only. |

Proposed by Claude and accepted with the plan:

- Done has an Undo in its pop-up message.
- Source is optional, and blank shows as "Unknown".
- Upcoming has no row limit, so old overdue items can't push out tomorrow's interview.
- Upcoming shows a short message when nothing is scheduled.

## Steps

1. **Recruiter source.** Add `RECRUITER` to `ApplicationSource` in `prisma/schema.prisma`. Create and
   apply a migration that only adds the value, then run `npx prisma generate`. If Prisma offers to
   reset the database, decline and stop. Restart `npm run dev` afterwards, since a running server
   keeps the old Prisma client.
2. **Helpers in `lib/`.**
   - Source order and labels, keyed by the generated enum like `lib/job-status.ts`. `lib/discover.ts`
     already has a `SOURCE_LABEL` for a posting's job board, so use a different name.
   - Manila time: input text to UTC (`+08:00`, no daylight saving), UTC to input text, and UTC to
     display text.
3. **API routes.** Add the three fields to the Zod schemas in `app/api/jobs/route.ts` (POST) and
   `app/api/jobs/[id]/route.ts` (PATCH).
   - Accept `nextActionAt` only as a full UTC timestamp, so a time with no zone is rejected.
   - Reject a date without a note.
   - In PATCH, `null` clears a field. `nextAction` and `nextActionAt` must be sent together or not at
     all, so a partial update can't leave a date without a note. Quick status changes send neither.
   - Keep `userId: session.user.id` in every `where`.
4. **Forms.** Add the inputs to `components/AddFormJob.tsx` and `components/EditJobDialog.tsx`, with
   the same note-and-date rule in their Zod schemas. Convert the time to UTC before sending. Radix
   `Select` doesn't allow an empty item value, so "Unknown" needs a stand-in value that is sent as
   `null`.
5. **Job page.** Show source and next action in `components/JobDetail.tsx`, and pass the values to
   `EditJobDialog`. A next action without a date shows here only.
6. **Upcoming list.** Add it to `app/(protected)/dashboard/page.tsx`, above `NewPostings`, matching
   that section's style.
   - Query: this user's jobs with a `nextActionAt`, not `REJECTED`, soonest first.
   - Each row shows the note, company, role and time, and links to `/jobs?job=<id>`. Mark a row
     overdue when its time has passed.
   - Done sends both fields as `null` to the PATCH route. Undo sends the old values back. Follow
     `components/usePostingActions.ts` for the pop-up and `components/PostingItem.tsx` for refreshing.
   - Use `messageFromResponse` from `lib/api-error.ts`. An expired session otherwise looks like
     success.
7. **Docs.** Update the source values and feature statuses in `docs/concept.md`.

`AGENTS.md` says to read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js
code.

## Checks

The project has no test framework, and this plan doesn't add one.

1. `npx tsc --noEmit` passes.
2. `npm run lint` shows no new errors. Run it before the changes too, for comparison.
3. `npx prisma migrate status` is clean, and existing jobs are unchanged.
4. In the browser, signed in:
   - Add a job with a source and a 2:00 PM next action. It shows 2:00 PM on the job page, in the Edit
     form and in Upcoming, and the database holds 06:00 UTC.
   - A date without a note is rejected by the form, and by the API when called directly.
   - Clearing the source, note and date in Edit saves them as empty.
   - A quick status change leaves the next action alone.
   - A past time shows as overdue. Marking the job Rejected hides the row, and changing it back
     returns it.
   - Done removes the row, and Undo restores the same note and time.
   - Upcoming is readable at phone width and in both themes.

The browser checks write to the live database. Use jobs created for the test and delete them after.

## How to run it

`CLAUDE.md` asks for the harness workflow, and the user is trying it out on this branch.

- Its files aren't installed in `.claude/`. Read `ai-dev-environment/handoff.md`,
  `ai-dev-environment/model-defaults.md` and `ai-dev-environment/agents/` instead.
- Builder and Verifier run as separate agents on Sonnet 5.5. Give each its role file's instructions.
- Reviewer is Gemini 4 Neon in Antigravity. Prepare the review packet for the user to paste there. The
  fallback is Opus 5.5 in a fresh Claude Code session.
- Architect wasn't consulted, because the user settled the design in the planning session.
- `CLAUDE.md` also mentions order sync, `python -m pytest tests/`, and protected-file and Docker rules
  in `AGENTS.md`. None of these exist in this project.
- Save the task record in `docs/task-records/` and link it in the final response.
