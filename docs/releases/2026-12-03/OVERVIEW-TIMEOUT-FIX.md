# Overview timeout fix (3 December 2026)

Problem: on Production the Overview cards 1.2, 1.3, 1.4, 1.10 and 1.11 showed "Unavailable" for All centres. The all-centre `mass_api.reviewed_chart_metrics` call (and the `reviewed_centres` table page) were cancelled at the 8 s `authenticated` statement timeout (`57014`). Single centres and donors worked.

Cause: the `daily_coverage` step (low-attendance classification, added with the confirmed weekday calendar) expands every active enrolment to every day of the year (about 586,000 rows) and merge-joined attendance on enrolment only, producing about 26 million intermediate rows (7.7 s in isolation).

Fix: migration `20261203120000_daily_coverage_hash_join.sql` reads the classroom marks once and hash-joins on enrolment and date (about 0.9 s). Same calculation. Read-only check against Production data: the old and new step returned identical rows (EXCEPT both ways = 0). A rolled-back dry run of the migration on Production matched the installed function. Rollback: `supabase/rollbacks/20261203120000_daily_coverage_hash_join.sql`.

Validation: `npm run test:sql:portable` passes, including a patch/rollback round trip.
Note: the migration tolerates a fresh replay, whose attendance join has no `session_type` filter, as well as Production's text.

Status: committed on `fix/verification-completion`. Not applied to Preview or Production.
