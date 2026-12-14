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
