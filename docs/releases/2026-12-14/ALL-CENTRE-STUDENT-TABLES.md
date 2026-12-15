# Authorised all-centre student tables

Owner-approved scope: when no individual centre is selected, student-level tables show all centres within the verified user's scope. Teacher scope stays unchanged. Offline entry and Morarji redesign remain on hold. This work targets Preview only, from staging `e5c3ea56b5c678832874f6eb1af5fafb64625abc` on `codex/all-centre-student-tables`.

## Resulting behaviour

- Attendance 3.7 and Assessment 4.8 use the selected authorised centre list instead of requiring exactly one centre, when the backend advertises `student_learning_all_centres`.
- A Centre column identifies each row. Search includes centre label, name and permanent student ID; sorting and ten-row paging run globally on the server. Centre, academic year, month/round, shift, grade and gender filters remain authoritative.
- Student Profiles and the existing Morarji roster already support scoped centre lists. No Morarji workflow, population, intake, outcome or attendance redesign is included.
- Older backends retain the original single-centre UI/API. No client-side full-database fetch, new export permission or change to entry forms is introduced.

## Reviewed database change

Migration: `supabase/migrations/20261214105241_all_centre_student_reports.sql`, generated with the Supabase CLI. Canonical LF SHA-256: `b28207c574263052e7099518876245a1e16213258d235e578670bb7b8d4711bf`.

The additive `mass_api.student_learning_page_v2` takes a bounded centre array. A null array resolves only centres readable by the verified session; an empty array returns no rows. Supplied foreign centres fail closed rather than being silently dropped. The browser supplies its actual selected centre IDs, preserving any programme-centre selection. Each roster retains `can_read_profile` checks. Attendance joins stay tied to the row's enrolment and centre; non-classroom records and unscheduled days remain excluded. Recorded zero and missing marks remain distinct.

The new function follows the existing protected API model: staff session, reviewed-read gate, `mass_core_owner`, stable function, fixed `pg_catalog` search path and authenticated-only execution. No table, RLS policy, staff grant, Auth setting, feature-gate value or existing API contract changes. The activation seal classifies the new API; the gate manifest documents its read-only boundary. The rollback removes only the added capability and API.

## Validation

- React: 276/276 tests passed, including new multi-centre paging, search/sort, selection reset, empty-array and legacy-fallback coverage.
- Frontend: 127/127 tests; typecheck, lint, static checks and build passed. Existing large-chunk and optional canvas warnings remain.
- Portable PostgreSQL suite passed, including 1,440 calculation parity cases and new all-centre tests for Leadership/CO/Teacher, mixed/foreign-centre denial, anonymous access, bounded input, disabled read gate, global paging, centre search, original single-centre value parity and rollback.
- Focused SQL suites passed: staff hierarchy 16, attendance register 52, metadata 82, feedback 31 and workflow review 45 assertions.
- Windows SQL fixtures now normalize CRLF to canonical LF before replay, avoiding a pre-existing activation-marker mismatch. Focused historical attendance fixtures exclude this migration alongside their already-excluded later dependencies.
- Python activation tests were unavailable: the Python launcher reports no installed Python. No Docker-backed or hosted all-centre browser acceptance is claimed.

## Preview installation pending separate approval

Read-only inspection of Preview `nilzfsahxoxibvrwsqkd` found the existing student-report and Important Day ledger entries, the original student API owned by `mass_core_owner`, and no v2 API/ledger entry. No hosted SQL was mutated. The read-only feature/enabled fingerprint used for this preparation was `464bfe97ab3b1f12ef0635c31a4ea8f7` (this uses a different representation from older release fingerprints).

After approval of this concrete migration:

1. Recheck live migration ledger, function definitions, ACLs, profile permissions and gates; do not replay an installed version.
2. Run a rolled-back dry run containing migration body, activation seal and canonical ledger entry `20261214105241` / `all_centre_student_reports`.
3. Install the same reviewed payload plus seal and canonical statement ledger entry in one transaction. Preserve gate values and notify PostgREST after installation.
4. Verify stored statement/definition, owner, search path and ACLs, capability advertisement, unchanged gates and source facts.
5. On the protected branch Preview, check Leadership and CO multi-centre populations, centre labels, global search/sort/page transitions and narrowing filters; Teacher must retain only its assigned centre. Recheck existing Profile/Morarji scoped reads without redesigning them. Use read-only API denials for foreign-centre attempts.
6. Add exact commit/Preview/role evidence to tracker row 113 and this release record. Keep the Vercel thread open for its owner.

No PR opening, staging merge, main update or Production action is included in preparation. This record distinguishes local implementation from hosted installation and acceptance.

Implementation commit `be3f8d6eaa67fa8e63dbb65f1dcf40bd383ffcae` was pushed to the isolated branch. Protected Preview is Ready at https://mass-cac-dashboard-clvrpsadk-mass-data-dashboard.vercel.app/ (`dpl_93s5qaYjAguQaujVSo6HzR142jYK`). Direct browser inspection of `release.json` confirmed that commit, Preview environment and Preview Supabase, retaining the known build-time `vercel.json` dirty flag. This is deployment identity verification, not signed-in all-centre acceptance. Tracker row 113 now records the approved expanded scope and pending installation; its verified checkbox remains false and Vercel status remains Open.

## Preview installation and acceptance — completed 15 December 2026

This section supersedes the preparation-only status above. The owner explicitly approved draft PR creation, installation on Preview only and three-role acceptance. Draft PR #54 is open against staging: https://github.com/mass-org-data/mass-cac-dashboard/pull/54. No merge is authorized or performed.

The migration's canonical LF SHA-256 remains `b28207c574263052e7099518876245a1e16213258d235e578670bb7b8d4711bf`. Fresh preflight found the v2 API and ledger version absent. The initial dry-run envelope had a JavaScript replacement-string dollar-quoting error; PostgreSQL rejected its syntax before any installation. Corrected literal assembly passed the rolled-back dry run, after which API/ledger absence and original capability/gate hashes were verified. Workspace-credit exhaustion prevented the first commit attempt from executing. After the owner resumed, the absent-state preflight was repeated and the reviewed migration, activation seal and canonical ledger entry committed together. No installed migration was replayed.

Postflight found exactly one version `20261214105241` / `all_centre_student_reports`; stored migration and seal statements match the reviewed files exactly. The new function body matches the source, is stable/security-definer under `mass_core_owner` with `search_path=pg_catalog`, and permits authenticated execution while denying anon/service_role execution. Signed-in capabilities advertise support. Source children/enrolment/profile/attendance/assessment tables retain forced RLS.

The unchanged legacy function hash is `9e369990125aebc169ac4fe63a47cf31`. The installation's full-feature-row fingerprint is `baddc4933b7b12ce2b967c0a2991c609`, unchanged from fresh preflight; its representation differs from the preparation fingerprint. Counts remained 200866 attendance facts, 3678 assessment results and 1514 enrolments. Final read-only postflight was captured at 2026-12-14 18:32:51 UTC (15 December 00:02:51 IST).

### Browser and signed-in API evidence

Initial browser checks used https://mass-cac-dashboard-8b395t48e-mass-data-dashboard.vercel.app/ at `0fb3f722fa8010aca5964207244bc8560202686d`. Final browser checks used https://mass-cac-dashboard-dp6p726tm-mass-data-dashboard.vercel.app/ at fix `b00cae3262b62df71389d6c561041ff71f3964fe`, deployment `dpl_CiaWr2DgRhcAzsgN824QoLUorL85`. Served release.json confirmed that commit, Preview mode and Preview Supabase, with the known build-time vercel.json dirty metadata retained.

| Role | Verified evidence |
| --- | --- |
| Leadership | Assessment 4.8 loads across 92 authorised centres with 1510 eligible year-overlap rows; Attendance 3.7 has 1480 December rows. Centre-name search narrowed to Centre 02; Centre 02 + Grade 5 + F1 returned four assessment rows. Global next-page reads changed rows without overlap. November/Morning Attendance showed recorded P/A/L values, including zero, and December missing marks stayed Not recorded. Existing Profile/Morarji tables loaded without workflow changes. |
| Cluster Officer | Both tables returned 159 rows within nine assigned centres. Centre 02 search, centre ascending/descending sorting and November Attendance passed. At 375px the table scrolled internally without document overflow. Profile table retained scoped loading. |
| Teacher | Both tables returned 24 rows, all Centre 01. Foreign-centre name search returned no rows. November Attendance retained recorded counts and omitted displayed permanent IDs. The 375px table had no page overflow. Existing Morarji behavior remains outside redesign scope; its scoped empty-state evidence from the prior round is retained, not claimed as a new outcome write. |

Fresh SDK sessions for all three roles independently checked null/all scope, centre-name search, nonoverlapping pages and exact value parity with the original API for a single centre. Mixed own/foreign selections returned PostgreSQL 42501 for Teacher and CO; anonymous calls were denied. Only counts and pass/fail evidence were logged. The temporary credential-free verifier was removed. No programme data writes occurred.

### Search recovery fix

Teacher's no-match search exposed an interface bug: the generic empty-state rendering hid the search box. Fix `b00cae3` preserves the body/search controls when a server query is active. The initial genuinely empty-table state is unchanged. A regression test covers no-match entry followed by clearing and row restoration. All three roles directly passed that sequence in both student tables on the fixed deployment, restoring the same totals shown above. Final browser console error count was zero. Accounts were signed out, viewport overrides reset and temporary tabs closed.

Focused table tests passed 22/22; typecheck and build passed. PR CI reran frontend and portable SQL successfully, including the full 277-test React suite and 127 frontend tests; Vercel and Preview Comments checks passed. Python activation tests remain unavailable locally; no additional claim is made for Docker-backed suites.

Tracker row 113 records the approved scope, installed migration and verification; its browser-verified checkbox is true. Existing notes remain; the Vercel thread remains Open. Other deferred rows and owner decisions are unchanged. Main remains `eeefb203e3cf385f04f5d34833addd3bd1553318`, staging remains `e5c3ea56b5c678832874f6eb1af5fafb64625abc`, and no Production access/change, Auth/configuration change or feature-gate change occurred. Offline entry and Morarji redesign stay on hold.


## Combined staging release preparation — 15 December 2026

The owner approved combining the student-table work with removal of repeated academic-year text from scorecards, then merging PR #54 into staging. Overview and Annual Donor Summary no longer repeat the selected year on every card; the Overview enrolled-card year-only hint is removed too. Page-level year filters, donor report heading/CSV year, monthly reporting context, F2 context, metric hints and calculations are preserved. No new database migration, permission, gate, Auth or configuration change accompanies this display edit. The all-centre migration is already installed and accepted on Preview; do not replay it. Main, Production, offline entry and Morarji redesign remain untouched. Validation and merge status will be recorded after checks complete.
