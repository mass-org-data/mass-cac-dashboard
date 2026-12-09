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

## Published candidate

PR #51: https://github.com/mass-org-data/mass-cac-dashboard/pull/51 (draft, staging, unmerged). Functional code commit da79f47a7d236cab9ceeb35d76b2384b3942f573. Protected Preview https://mass-cac-dashboard-ezyeke318-mass-data-dashboard.vercel.app/ is Ready. Frontend, portable-sql, Vercel and Preview Comments checks passed. Protected release metadata reports the expected commit and Preview database; it also reports a vercel.json build-time tracked difference, as on the interface Preview. No pristine hosted-checkout claim is made.

Reviewed migration SHA-256 (LF): 785328dd78e500bb719b31017424e8b6b69214ff38375707233343ceffdd4708. No hosted SQL was changed. Final read-only inspection found the prior two canonical migrations installed and Important Day absent.

Tracker: seven missing threads reconciled into rows 98–104, with original text/context/link and Open status. Notes on Important Day, Google pause, location discovery, Masaraguppi and rehearsal were updated. Existing notes and statuses were preserved; verification checkboxes were not promoted without complete browser evidence. Metadata readback confirmed unique IDs and wrapped notes; Google-rendered sheet visual inspection was unavailable.

## Final read-only browser/API evidence

Documentation commit f5940b3 also passed frontend, portable-sql and Vercel checks; its Ready protected Preview is https://mass-cac-dashboard-gacegan8m-mass-data-dashboard.vercel.app/. Protected release.json confirms f5940b38d3d616466a98a84f8fd5cc66b3bc51b9 and the Preview project.

The exact local build connected to live Preview passed responsive page reads at 375/768/1440px for Overview, Profiles, Assessments, Morarji and About as all three roles, plus Annual Donor Summary as Leadership. These are page-layout/read checks, not saved-record rehearsal.

Leadership catalog and directory API reads passed. A real Edge Function preflight allowed the protected Preview origin. An exact-build origin-fixture browser then passed both Admin tables' live names/counts, 375/768/1440px overflow checks and opening/dismissing Manage Account without saving. The fixture serves local static assets at the Preview origin to test real API CORS; it is explicitly not direct protected-deployment browser acceptance. That final deployed-browser check remains pending.

No hosted programme writes, coordinate requests, OAuth changes or feature-gate changes were made. Main remains eeefb203e3cf385f04f5d34833addd3bd1553318 and staging remains 1330580c4ff046d24a4f578fdaee3706bfe4547d.
