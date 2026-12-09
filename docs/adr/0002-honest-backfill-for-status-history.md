---
date: 2026-12-10
status: accepted
---

# 0002: Existing jobs get a marked backfill row, not a made-up starting status

Status history began on 10 Dec 2026, but jobs already existed, some of them well past Applied. We
give each existing job one starting row: its status on the day the backfill ran, dated that day,
with `backfilled = true`. The timeline shows it as "Interview when tracking began", not "Added as
Interview". A job sitting at Interview was almost certainly added as Applied, so an unmarked row
would put a false fact into data that reply rate by source will later count on.

## Considered options

- **Unmarked starting row dated from `appliedAt`** (the first idea in `docs/concept.md`). Simple, but
  false for any job past its starting status. Wishlist jobs also have no `appliedAt` to date it with.
- **No backfill.** Honest, but old jobs show nothing, and every query has to handle a job with no rows.

## Consequences

Anything that reads status history, such as reply rate, has to treat backfilled rows as "status known
from this date", not "status the job was added with". The backfill runs inside the migration that
creates the table, so no status change can slip in between the two.
