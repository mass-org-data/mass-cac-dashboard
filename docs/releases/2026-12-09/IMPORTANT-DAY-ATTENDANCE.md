# Important Day attendance — reviewed Preview candidate

## Delivery

Dependent on the interface release beef7d2 (PR50), preserving all work from a56dd82. Non-CAC registration and Morarji training attendance remain excluded.

The capability-gated Important Day form records a named centre-wide celebration across both CAC shifts. Marks are P/A; unmarked students remain unknown. Each centre/date has one event context independent of its display name. Saved events reopen with their name and marks. Corrections and whole-event deletion require a reason; deletion also requires confirmation.

## Database contract

Migration: 20261209084207_important_day_attendance.sql. New attendance codes IDP/IDA and Important Day session type preserve classroom and Activity Day calculations. Existing attendance identities and mutation guards remain authoritative. The new private, forced-RLS important_day_actions journal is immutable and stores retry signatures and before-record snapshots. New scoped APIs are read_important_day(uuid,date) and save_important_day(uuid,uuid,date,text,text,jsonb,text,boolean). Reads carry a snapshot token over both shifts, roster and latest event revision. One transaction saves all marks; retries preserve the request UUID. Unknown marks are explicit nulls; saved clears use the existing versioned audited deletion API.

Names are 1–120 trimmed characters. New events require an active centre and the active academic year. Historical saved events retain correction support. APIs require a current staff session and centre write scope. Installation changes no feature gates. Teacher, Cluster Officer and Leadership use their existing authority. Anonymous/service callers and direct journal writes are denied.

## Installation hold

NOT APPLIED TO PREVIEW. The approved rollout requires separate owner approval of this concrete migration. Install only on nilzfsahxoxibvrwsqkd, with activation/seal.sql and canonical ledger version 20261209084207 in the same transaction. Recheck live ledger and definitions before installation; do not replay installed migrations. Main and Production are outside this release.

After approval: transactional dry run and rollback, migration+seal+ledger installation, definition/ACL/RLS/gate postflight, signed-in form checks for all roles and approved synthetic save/reopen tests. Until then the Preview backend does not advertise important_day and the option remains hidden.

## Verification

Isolated PostgreSQL replay passed named partial saves, retry receipts, stale tokens, audited corrections/clears, whole-event deletion, one-event register grouping, all three scoped roles, anonymous and foreign-centre denial, journal immutability and unchanged classroom/learning metrics. Migration rollback and unchanged-gate checks are included. Frontend tests cover hidden-until-capability behavior, both-shift roster, required celebration name and preserving null marks.

## Rollback

An installation transaction failure rolls back DDL, receipt schema and codes together. Once records exist, retain their facts and journal: use a reviewed forward repair and, if necessary, a frontend rollback that hides the capability. Never drop Important Day facts, rewrite old migrations or disable unrelated feature gates as a rollback.

## Remaining dependencies

Masaraguppi labels need data-owner qualifiers (the synthetic Preview contains no matching labels). Google OAuth PR49 stays paused. Visit coordinates are not collected; agree purpose, precision, access, retention and refusal behavior first.

Final local checks: 266/266 web tests passed. Typecheck, build, lint/static, portable SQL and the focused attendance/staff-access suites passed. The annual donor test now waits for asynchronously loaded learning metrics; no calculation changed. npm audit passed the high threshold with three existing moderate findings. Python and Docker are unavailable locally.
