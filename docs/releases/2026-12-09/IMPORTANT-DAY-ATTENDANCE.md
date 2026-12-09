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

## Approved Preview installation and hosted acceptance — 9 December

This section supersedes the earlier installation hold. The owner explicitly approved applying Important Day to Preview only and testing save, reopen, correction and deletion with synthetic records for all three roles.

Installed on Preview nilzfsahxoxibvrwsqkd: 20261209084207_important_day_attendance.sql. SHA-256 unchanged: 785328dd78e500bb719b31017424e8b6b69214ff38375707233343ceffdd4708. The dry run included the migration, activation seal and canonical ledger insert, then rolled back; the new table/ledger were absent and the prior register definition hash was restored. The same payload committed as one transaction. The stored canonical statement equals the reviewed file exactly.

Postflight verified mass_core_owner-owned SECURITY DEFINER APIs with pg_catalog search_path, authenticated execution only, anonymous/service denial, forced RLS on the private immutable journal, and no direct authenticated journal access. All feature rows and approval references have the same hash before/after installation and testing. No feature gates were changed.

### Signed-in synthetic lifecycle

| Role | Synthetic date | Save / reopen | Correction | Deletion |
| --- | --- | --- | --- | --- |
| Leadership | 2026-12-03 | Passed | Passed | Passed |
| Cluster Officer | 2026-12-04 | Passed | Passed | Passed |
| Teacher | 2026-12-07 | Passed | Passed | Passed |

Each role used Synthetic Centre 01 within its server-authorized scope. The test chose uniquely named, explicitly TEST-prefixed students from Morning and Evening. Each new event saved one P and one A; the other 22 roster entries stayed unknown. Reopening restored the celebration name and marks. Correction changed the selected P to A with an explicit reason. Confirmed deletion removed both test marks using the normal form workflow. API rereads verified each state. Replaying the initial save request returned its original result without a new event action; a new request using the stale token returned PT409. Anonymous access and Teacher foreign-centre reads/writes were denied with 42501.

The browser served the exact build from clean commit 3b6a2cb at the existing Preview origin, with real Preview Auth and APIs and no mocked programme responses. Static assets were supplied by a local origin fixture; this is explicitly not a direct Vercel-protected deployment browser claim. The published deployment identity and Preview project were checked separately. No Vercel protection or Auth configuration was changed.

Classroom attendance summaries and annual learning metrics were compared before/after every role's saves, corrections and cleanup and stayed identical. Final audit: nine immutable Important Day actions, three per role, each with one deletion action; no remaining Important Day marks. Attendance fact count returned from 200866 to 200866. The immutable history and deletion receipts remain as approved. No existing student profiles, enrolments, marks or other programme records were edited.

Main and staging were not merged or pushed; Production was not accessed or changed. PRs50/51 remain open. Google sign-in stays paused, non-CAC intake deferred, and coordinates off.

## Direct protected deployment acceptance — 9 December

The owner completed Vercel authentication. Tests ran directly against deployed assets at https://mass-cac-dashboard-kd7qqsp1c-mass-data-dashboard.vercel.app/, commit 39f556e58f87051ba897f6ed828d22e46c049f8f (deployment dpl_Hwir7HXFfwUaqg2PhRmqw3kqwywv), without a static origin fixture or mocked programme responses. Frontend, portable-sql and Vercel checks passed for this commit. This supersedes earlier pending direct-deployment acceptance statements for the tested flows.

Leadership, Cluster Officer and Teacher each repeated the approved synthetic lifecycle on their respective dates above: save a named celebration with one Morning P and one Evening A, reopen and verify name/marks, correct P to A with a reason, reopen, then confirm deletion with a cleanup reason. The remaining 22 marks stayed unknown. Leadership and Teacher additionally reopened the deleted form and confirmed zero marked students. Teacher's assigned centre was read-only; Admin, Visits and Donor navigation was absent. Cluster Officer had no Admin or Donor navigation. Leadership loaded User Management (five rows) and Donor Management (eight rows); every active-centre count matched its names list. Manage Account opened and closed without changes. Cluster Officer's monthly and shift Visits charts loaded.

Read-only database postflight confirms zero Important Day marks and the original 200866 attendance facts. The journal retains eighteen actions: six per role, including two deletion actions per role across both acceptance runs. Feature-row hash remains 1655cc7b1ddd1e49c834446b9b9a762b. Other modules and mobile checks retain their separately documented evidence; this is not a claim that every integrated rehearsal is complete.

### Remaining issue: Teacher sign-in with retained Visits route

**Status update:** fixed and directly verified in 0f68586; see the follow-up below. The reproduction evidence is retained for provenance.

After Cluster Officer sign-out left #/visits in the URL, valid Teacher sign-in returned to blank sign-in without an explanatory alert. The same credentials succeeded from #/overview and the complete Teacher lifecycle passed. A clean repeat after Teacher sign-out, navigating to #/visits before submitting those credentials, reproduced the return to sign-in. Browser error-log inspection did not establish a specific failed RPC or HTTP status.

Source inspection shows that the hash route survives sign-out; hiding Visits in Teacher navigation does not prevent Shell from rendering the retained Visits route. The application also signs out on backend authorization-failure notifications. This is a plausible path, not a confirmed network-level root cause. Preserve server permission checks; a follow-up should safely select an allowed landing route before mounting a page. No runtime code or hosted configuration changed in this verification task. PR51 remains draft/open with this issue outstanding. No merge, main or Production action occurred. Test sessions were signed out and the test tab closed.

## Teacher retained-route fix and deployed verification — 9 December

Commit 0f68586d2f901e8dc14966a18cd2f8d46afa2cc2 uses the verified server context and existing role navigation policy to select an allowed route synchronously before page mount. An unavailable retained hash renders Overview immediately, then synchronizes the URL. This prevents Teacher from mounting Visits and issuing its restricted reads after sign-in. Authorized routes stay intact. The navigation callback is stable. No backend permission, JWT verification, authorization-failure handling, database, gate or hosted configuration change was made.

Six new shell regression cases verify that Teacher retained Visits/Admin/Donor pages never mount; Leadership/CO Visits remain accessible; and a context change to Teacher cannot remount the previous role's page. All 272 web tests, existing session-controller authorization-failure tests, typecheck, lint, static checks and build passed. Frontend, portable-sql and Vercel CI checks passed for the functional commit.

Direct protected Preview: https://mass-cac-dashboard-k1zfcq1ft-mass-data-dashboard.vercel.app/ (deployment dpl_7v5bGYNb3Y5i3npqcva9hXb1ZyJT, commit 0f68586). Existing Vercel authentication worked; no new user sign-in was needed. Teacher signed in from #/visits and reached #/overview with its correct role and no Visits/Admin/Donor links. Signed-in direct Visits, Admin and Donor URLs also fell back to Overview. The original sequence passed: CO signed in to Visits, signed out leaving #/visits, and Teacher then signed in successfully to Overview. Teacher navigated to Attendance and remained signed in after a full reload. Leadership and CO separately retained authorized Visits access. Browser error log count was zero. All test sessions were signed out and the temporary tab closed. No programme records were saved or changed.

Tracker row53 records the fixed issue while retaining its broader rehearsal status and previous notes. Vercel thread statuses remain owner-managed. PR51 remains draft/open and unmerged; main, staging and Production remain untouched.

## Staging release follow-up — 9 December

The owner subsequently approved PR50 then PR51 into staging. PR50 merged at b2e4ad6c7663e8af834dc0302a3c74c14adecb1f; PR51 merged at 451a65686890f3ae6c6f740a6ec981ca77399c7a. Both are now merged/closed. Staging's tree equals the reviewed PR51 head bf1c5a9 and includes the Teacher retained-route fix 0f68586. This supersedes the preceding open-PR snapshot.

Direct checks on https://preview-mass-cac-dashboard.vercel.app/ (immutable deployment https://mass-cac-dashboard-kqw112snd-mass-data-dashboard.vercel.app/, dpl_CRaS7LgQCaNCAq7aAGhnSLp7rmLQ) verified the served commit 451a656 and Preview Supabase nilzfsahxoxibvrwsqkd. Leadership, Cluster Officer and Teacher signed in successfully. Each opened Important Day with both shifts, celebration name and 24 students/zero marks on its empty synthetic date; Teacher's centre remained locked. Forms were cancelled without saving. CO sign-out on Visits followed by Teacher sign-in reached Overview successfully; Teacher retained its session after reload and had no Visits/Admin/Donor navigation. Leadership Administration columns and Leadership/CO Visits sections also loaded. All test sessions were signed out, the tab closed and no browser errors were logged.

Read-only postflight confirmed one canonical Important Day migration entry, zero Important Day marks, 200866 attendance facts, eighteen journal actions and unchanged gate hash 1655cc7b1ddd1e49c834446b9b9a762b. This was a no-write staging smoke check; earlier branch-Preview lifecycle testing remains the save/reopen/correction/deletion evidence. No new migration or hosted configuration change occurred.

Both PR heads had passing frontend/portable-sql/Vercel checks. Staging is Ready, with the Vercel feedback check red for twelve owner-managed unresolved comments; no threads were changed. CI does not trigger on staging pushes. Main remained eeefb203e3cf385f04f5d34833addd3bd1553318 and Production remained untouched. See PREVIEW-FEEDBACK-ROLLOUT.md for the full role matrix and known release-metadata limitation.
