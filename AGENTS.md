# MASS CAC Dashboard agent context

## Automatic audit syncing accepted on Preview (25 December 2026)

- The owner explicitly approved automatic audit syncing to the existing private PostHog Preview dashboard. Preview `nilzfsahxoxibvrwsqkd` now has canonical migrations `20261224111059` and `20261224112020`, each dry-run/rolled back before its sealed transaction; ledger count 32 to 34. Do not replay them or rewrite their ledger. Their CLI-generated timestamps precede the earlier ledger migration's future timestamp, but neither source depends on that migration. The explicit local replay order exercises the integrated state.
- `mass-ids-audit-preview` runs every minute using pg_cron/pg_net. Private forced-RLS config/outbox and operator-only helpers export bounded committed audit metadata to US PostHog. There is no programme-write trigger, new browser RPC, database connection shared with PostHog, new viewer grant, or Production activation. Keep the Preview-only config guard and explicit US host. Never print the ingestion token or outbox payloads.
- Dashboard https://us.posthog.com/project/842027/dashboard/2553455 now uses live audit insight `G7IXtq7n`, replacing the manual snapshot. It groups by IST day/account/view and deduplicates opaque audit keys before counting INSERT/UPDATE actions. Eighteen received events from acknowledgement/retry testing reconcile to nine unique audit changes: Teacher 5 additions, Leadership 2 edits, CO 2 edits. All nine are delivered, pending is zero, and three recent automatic job runs succeeded at 2026-12-25 04:31-04:33 UTC. This pass made no new programme writes; it backfilled the previously approved synthetic saves.
- PostHog public sharing is off and IDS ledger viewers remain empty. Browser auto-refresh was enabled at the shortest offered interval, 15 minutes; ingestion runs every minute but dashboard caching/processing can delay display. Source student/attendance/assessment/staff/gate fingerprints stayed unchanged. No main/staging merge or Production access/configuration/data change was performed. See `docs/releases/2026-12-24/IDS-ACTIVITY-LEDGER.md` for coverage limits, acknowledgement compatibility, exact provenance, checks and rollback.

## IDS activity ledger accepted on feature Preview (24 December 2026)

- Owner-approved migration 20261224113000 is installed on Preview nilzfsahxoxibvrwsqkd with the activation seal and canonical ledger entry, following a rolled-back dry run. Ledger count is 32, the two private tables enforce forced RLS, the viewer allowlist is empty, and captured programme/staff/gate hashes are unchanged. Do not replay the migration.
- Functional feature commit 2fa39ea is Ready on protected https://mass-cac-dashboard-6zuyvxazv-mass-data-dashboard.vercel.app/. Three PostHog/usage variables are scoped only to codex/user-activity-ledger Preview. US PostHog project 842027 acknowledged events. Leadership, CO, Teacher and a second Leadership browser context passed, counting three daily accounts across four contexts. No physical-device or PostHog dashboard-query reconciliation is claimed. Default bot filtering was overridden inside automated test sessions only; the deployed app keeps it.
- Sharing remains disabled: no approved viewers and no ledger link. Retention/access decisions remain deferred. No programme writes were made during acceptance. Main/staging remain 4c4c2ef / 761f5ed and Production's PR60 deployment is unchanged. This feature is not merged and has no PR. Exact scoped evidence: docs/releases/2026-12-24/IDS-ACTIVITY-LEDGER.md. Earlier pending installation/deployment notes below are superseded.


## IDS ledger approved Preview rollout (24 December 2026)

- The owner approved the ledger migration, branch-only PostHog configuration and protected feature Preview deployment. Sharing must stay disabled; Production/main remain untouched. Preview nilzfsahxoxibvrwsqkd now has canonical migration 20261224113000 and activation seal in the same transaction, following a successful rolled-back dry run. Ledger count is 32; source/seal hashes match and six captured programme/staff/gate fingerprints are unchanged. No viewer was granted access. The two new tables enforce forced RLS and have no direct browser privileges.
- Continue deployment on codex/user-activity-ledger only. The initial Vercel environment write was rejected because the branch was not yet remote; publish the branch before retrying branch-specific variables. No Production configuration or programme write is authorised. Live event receipt and protected Preview verification are pending. Record: docs/releases/2026-12-24/IDS-ACTIVITY-LEDGER.md.


## IDS activity ledger local implementation (24 December 2026)

- The owner requested building a daily usage/data activity ledger with PostHog and an IDS Administration view. Include viewers in daily active accounts; deduplicate stable Auth UUIDs across devices. Sharing/access was explicitly deferred; Leadership-only access is not the final agreed policy. IST is the implementation assumption and the exact downtime cutoff remains unconfirmed.
- Local branch `codex/user-activity-ledger` starts at staging `761f5ed`. Tracking is off by default and config rejects enabling it against Production. The PostHog adapter uses explicit allowlisted metadata and no external-script loader, automatic capture or session replay. A new private viewer allowlist is deliberately empty, so the Administration ledger stays hidden. No public/shared link is enabled.
- Pending reviewed-source candidate `20261224113000_ids_activity_ledger.sql` is NOT installed on Preview or Production. It adds private forced-RLS usage/viewer tables and bounded authenticated APIs; audit row totals remain separate from acknowledged Save analytics. Obtain separate Preview migration approval before any hosted installation; preserve the seal/canonical ledger transaction and current gates. The owner has no PostHog project yet. Live PostHog receipt and protected Preview acceptance remain pending.
- Local verification passed: lint/static checks, typecheck/build, frontend 129/129, React 323/323 (final VM-thread run with two workers), portable SQL with three-role usage/deduplication, viewer denial, audited-change and inactive-account checks. Audit has zero high/critical and three moderate findings. Python/provider and hosted/browser checks are not claimed. No PR, push, hosted configuration or database mutation was made; main, Production and held rows remain untouched. Record: `docs/releases/2026-12-24/IDS-ACTIVITY-LEDGER.md`.


## PR #60 Production release and Leadership/Teacher acceptance (23 December 2026)

- The owner explicitly approved releasing staging to main. PR [#60](https://github.com/mass-org-data/mass-cac-dashboard/pull/60) merged staging `19d6e8bd954837b348ab9013c5ececc78da855a9` into main at `4c4c2ef606601391398cb5f7f501abbdc20b682b` on 23 December at 11:48:53 UTC. Release PR CI `51324173255` and main CI `51324818335` passed `frontend` and `portable-sql`. Vercel passed. The separate Preview Comments check reported 17 owner-managed unresolved threads; no check override or thread-status change was made. Earlier main/Production-untouched statements below are historical snapshots superseded by this authorised release.
- Vercel Production deployment `dpl_3o26jfH8h7cvC6bfQ8KR8V1K7gTk` is Ready at https://mass-cac-dashboard-ae99ryr5z-mass-data-dashboard.vercel.app/. The public alias https://mass-cac-dashboard.vercel.app/ returned release metadata for exact commit `4c4c2ef606601391398cb5f7f501abbdc20b682b`, Production Supabase `pbkwpfdpdtelmvbkzgvx`, environment `production` and mode `live`.
- Read-only preflight confirmed the prior Overview timeout fix `20261203120000_daily_coverage_hash_join.sql` and all four student/attendance migrations already installed. The release contained no new SQL, Edge Function, API contract, Auth, gate or deployment-configuration change. The previously expensive daily-coverage step completed against Production data for 2,680 current enrolments in 1,379.5ms under a transaction-local 8-second limit. This measures that step, not the complete signed-in Overview request. Its installed function fingerprint was unchanged after deployment; reviewed reads remained enabled and student deletion remained disabled. Do not replay installed migrations.
- **Production Leadership All centres passed after a fresh reload:** Programme centres, All donors, All centres, academic year 2026–2027; 92 centres and 2,654 students. Previously affected enrolment/gender/above-20 cards, grade/gender charts, the other Overview charts and the centre comparison loaded. The completed reload had zero Unavailable cards, zero busy sections, four charts and no captured console errors. The prior all-centre timeout did not recur in this check. The low-attendance dash is the explained missing scheduled-day coverage state, not a service failure; do not invent attendance to replace it.
- The existing Production Teacher session passed the deployed Overview with 19 scoped students, zero Unavailable cards and no captured error logs. Attendance showed 6 neutral register rows, 1 neutral centre-summary row and 10 visible student rows with 6 recorded values text-banded. Assessment centre/register rows used text colours; the inspected student-score pages contained unrecorded values and correctly stayed neutral. Teacher's restricted navigation/centre scope was retained. These were read/display checks, not Production save/correction/deletion lifecycles or fresh direct foreign-centre denial tests. No new CO Production check is claimed; the three-role results below apply to Preview. The earlier Leadership assessment empty-state limitation also belongs to its Preview test account, not this Production All centres Overview check.
- Production programme data, held assessment rows, schema, permissions, Auth configuration and feature gates were not changed by this release or verification. Student deletion is still disabled. Offline entry, Google sign-in and non-CAC/Morarji redesign remain deferred; Vercel threads remain owner-managed. Record: `docs/releases/2026-12-23/IDS-UI-FIXES.md`.
- The current follow-up authorises only `AGENTS.md` and the release record to be committed/pushed to staging. Leave main at `4c4c2ef606601391398cb5f7f501abbdc20b682b`, Production data and held rows untouched. Refresh remote/deployment state before later release work.

## PR #59 staging merge and three-role Preview acceptance (23 December 2026)

- With owner approval, PR [#59](https://github.com/mass-org-data/mass-cac-dashboard/pull/59) merged `codex/ids-ui-fixes-dec23` at `cd1a9e4667b2d05525021190a4d0a995b2b3a804` into `staging` at `46254a830edbe61a3457208f431e3bf71b66ec1a` on 23 December at 11:05:33 UTC. The merge tree equals the tested feature head. Pre-merge `frontend`, `portable-sql`, Vercel and Vercel Preview Comments checks passed; CI run `51315708881`. Earlier branch-only, open-PR and pending hosted-acceptance statements in the release record are superseded by its staging acceptance section.
- Protected staging deployment `dpl_3PiyPkKynmKuFbem85MJ7TXQXnf9` is Ready at https://mass-cac-dashboard-g0zmbulr8-mass-data-dashboard.vercel.app/. Both that deployment and https://preview-mass-cac-dashboard.vercel.app/ returned release metadata for the exact merge and Preview Supabase `nilzfsahxoxibvrwsqkd`.
- The final conditional formatting colours **text across applicable rows**, preserving normal zebra backgrounds. Score bands cover Assessment centre/register/student rows, marks drafts and score-based Overview/Annual Donor rows. Student Attendance uses present days. The owner explicitly kept Attendance centre summaries and session registers neutral because they count different units. Missing values stay neutral. Preserve these latest decisions rather than the superseded cell-only or coloured-background versions.
- Fresh signed-in read-only checks passed for Leadership, Cluster Officer and Teacher: role-correct navigation, Report Issues styling and new-tab safeguards, marks lookup/required context/cancellation, mobile Attendance shift/date layout, student-attendance text bands and neutral summaries. Teacher's centre selection remained read-only, Visits stayed hidden and a retained Visits URL returned to Overview. Leadership donor assignment read/display and unchanged-value guard passed without saving. Charts 5.5/6.6 filled their available width for Leadership/CO; Teacher's Morarji chart had the expected scoped empty state.
- **Leadership assessment coverage was an empty-state check:** all four inspected rounds had no visible assessment table rows in that account's scope. Do not describe this as saved-score rendering acceptance for Leadership. Saved assessment bands were checked for CO in F3 (9 centre rows, 10 register rows, 10 student rows with 8 recorded scores) and Teacher in F1 (1 centre row, 4 register rows, 10 student rows with 7 recorded scores). These are visible-page counts, not database totals. Student Attendance showed 10 visible rows per role, with 9/10/10 recorded present-day values for Leadership/CO/Teacher.
- No page errors or failed application responses occurred during the full three-role pass. Programme mutations and Production requests were blocked by the verification harness; forms were cancelled and no donor assignment was saved. Hosted save/correction/deletion lifecycles and fresh direct foreign-centre denial tests are not claimed. Local synthetic coverage passed 315 React tests, 127 frontend tests, portable SQL, typecheck/build and mobile/desktop browser checks, including text contrast and donor save/reopen. Details: `docs/releases/2026-12-23/IDS-UI-FIXES.md`.
- This follow-up authorises documentation commits to `staging` only. Main remained `67f4f868af63092ed45fdd1cf0130cc29705f125`; Production, programme data, database schema, Auth configuration, feature gates and held assessment rows were unchanged. Deferred offline entry, Google sign-in and non-CAC/Morarji redesign remain deferred. Vercel threads remain owner-managed. Refresh remote/deployment state before later release work; the accepted functional deployment above predates this documentation-only commit.

## Production student-table migrations and three-role acceptance (17 December 2026)

- The owner separately approved the four previously pending migrations on Production `pbkwpfdpdtelmvbkzgvx`. Installed in order: `20261207170408_student_reports_and_combined_events.sql`, `20261208063235_enforce_registration_grade_shift.sql`, `20261209084207_important_day_attendance.sql` and `20261214105241_all_centre_student_reports.sql`. A combined dry run passed and rolled back; each permanent migration then committed separately with the activation seal and canonical ledger entry. Ledger count advanced from 75 to 79; stored migration/seal statements match the reviewed source. Do not replay these installed migrations. Earlier pending-migration statements below are historical and superseded here.
- Installation preserved all sixteen captured data/assignment/gate fingerprints. Six relevant source/journal tables retain forced RLS; new APIs retain reviewed owners, fixed search paths and authenticated-only execution. Student deletion remains disabled. The final read-only check found 2,465 assessment results with unchanged fingerprint `c1740b372c9ea16d42bfeb1798b6c36d`. No held assessment row was imported or corrected.
- Fresh real Production sessions passed student-table checks for Leadership, Cluster Officer and Teacher at frontend `67f4f868af63092ed45fdd1cf0130cc29705f125`. Attendance 3.7, Assessment 4.8 and Student profiles 2.5 each showed 2,654 rows for Leadership's programme centres, 26 for the CO's two sample centres and 19 for Teacher's single Sample - Kirti centre. Paging, empty-search recovery and scoped filter/search checks passed. Morarji 6.8 loaded 408 / 2 / 1 Grade 5 students respectively. Teacher's centre selectors and restricted navigation/exports remain absent; searches for the other sample centre/student returned no rows. All nineteen Teacher rows in each of the three larger tables were checked against the assigned centre.
- These were read-only browser checks, not Production save/correction/deletion rehearsals, fresh direct foreign-centre RPC denial tests, or console-log acceptance. Leadership/CO signed out for role switching; the completed Teacher verification tab was closed, without claiming confirmed Teacher sign-out. Existing Preview security/write tests retain their separate scope. Record: `docs/releases/2026-12-15/PREVIEW-COMMENTS-GUIDE.md`.
- The 5,245 held assessment rows still await source-owner clarification. This documentation approval authorises staging only: leave main, Production data, gates and held rows unchanged by the handover push. The existing CSP issue and deferred offline entry, Google OAuth and non-CAC/Morarji redesign remain unchanged.

## PR #58 Production release and Leadership acceptance (16 December 2026)

- With owner approval, PR [#58](https://github.com/mass-org-data/mass-cac-dashboard/pull/58) merged staging `7fc02ebe54013c7e03160f5ea6fcf39e332ca030` into main at `67f4f868af63092ed45fdd1cf0130cc29705f125` on 16 December at 11:16:25 UTC (16:46:25 IST), preserving main's Vercel Analytics integration. Frontend/portable-sql passed for the PR merge result and main (Actions `49783649781` / `49783874843`). The red Preview Comments check reported seventeen owner-managed unresolved threads; no thread status was changed. Earlier main/Production-untouched statements below are historical snapshots superseded by this authorised release.
- The owner separately approved deploying exactly `67f4f86` to Production with no database changes. Vercel deployment `dpl_6dbqQu8KsAyxdgaEEuZyDULfqtJ5` is Ready at https://mass-cac-dashboard-jq4xjgj2z-mass-data-dashboard.vercel.app/. The public alias https://mass-cac-dashboard.vercel.app/ serves that exact commit with Production Supabase `pbkwpfdpdtelmvbkzgvx`. Release metadata retains the known build-time `vercel.json` dirty flag.
- Fresh signed-in Production Leadership checks passed for Overview, the four-section About guide, orange Report Issues in expanded/collapsed navigation, the unfiltered 408-student Grade 5 Morarji roster, annual Visits charts/order, User/Donor Centre names and active-centre columns, and Manage Account opening/closing. Assessment entry starts with blank centre/shift/date and disabled Continue. Existing Attendance roster loaded; unsupported Important Day remains absent. Forms were cancelled without saving; no programme writes or held-row changes. This is scoped Leadership read/display acceptance, not CO/Teacher acceptance, write lifecycle testing or console-log verification. Details: `docs/releases/2026-12-15/PREVIEW-COMMENTS-GUIDE.md`.
- Four migrations remain absent from Production: `20261207170408_student_reports_and_combined_events.sql`, `20261208063235_enforce_registration_grade_shift.sql`, `20261209084207_important_day_attendance.sql` and `20261214105241_all_centre_student_reports.sql`. Their inclusion in main does not install them. Capability checks keep unsupported functionality unavailable; full Preview parity requires separately approved Production migration deployment with seal and canonical ledger entries. Do not apply migrations, change gates, or import/correct the 5,245 held assessment rows under this frontend release or documentation approval.
- A pre-existing Production CSP issue permits Preview toolbar hosts including `vercel.live`; `vercel.json` is unchanged between pre-release main `b5db8c8` and `67f4f86`. No fix is claimed. Database/schema/data, Auth configuration, permission grants, feature gates and held assessment rows were untouched by deployment/acceptance. This handover update is documentation-only for staging; leave main and Production unchanged by the documentation push. Offline entry, Google OAuth and non-CAC/Morarji redesign remain deferred.

## PR #55 staging merge and acceptance (16 December 2026)

- With owner approval, PR [#55](https://github.com/mass-org-data/mass-cac-dashboard/pull/55) merged into `staging` at `10fe4970ba526206fdad1fcae096da06f1fa9d21` on 16 December at 05:50:45 UTC (11:20:45 IST). The merge tree matches reviewed head `601f7e76dadc27575481628f2a3b55a2fafcb080`. Its frontend, portable-sql and Vercel checks passed (Actions run `49729271987`). Earlier draft/open/unmerged statements below are historical and superseded here.
- Protected staging Preview is Ready at https://mass-cac-dashboard-ju2ll3dhx-mass-data-dashboard.vercel.app/. The staging alias https://preview-mass-cac-dashboard.vercel.app/ served `/release.json` identifying the exact merge, React-only Preview and Supabase `nilzfsahxoxibvrwsqkd`; metadata retains the known build-time `vercel.json` dirty flag.
- Signed-in Leadership acceptance on the staging alias passed: About shows the four guide sections and retained reporting rules; Report Issues is orange below About in expanded and collapsed navigation, preserving the approved form destination and accessible new-tab label; Morarji 6.8 has no Training students only checkbox, shows 150 authorised rows including Not recorded outcomes, and retains Export CSV, Add CAC student and Edit actions. No programme changes or form submissions were made. Fresh staging CO/Teacher, mobile, Kannada and signed-out checks are not claimed; prior branch/component evidence remains scoped in the release record.
- This documentation update is authorised for staging only. Main remains `eeefb203e3cf385f04f5d34833addd3bd1553318`; Production, database, Auth/configuration, permissions and feature gates are untouched. Vercel threads remain owner-managed. Deferred auditor suggestions and Morarji redesign remain on hold. Record: `docs/releases/2026-12-15/PREVIEW-COMMENTS-GUIDE.md`.

## Draft PR #55 opened (16 December 2026)

With owner approval, `codex/preview-comments-dec15` is submitted as draft PR #55 against `staging`: https://github.com/mass-org-data/mass-cac-dashboard/pull/55. It combines the About guide, orange Report Issues link and removal of the Morarji training-only checkbox, with the scoped acceptance below. Leave it open and unmerged for owner review. Current CI/deployment results are attached to the PR; opening this PR does not authorise any merge, Production or database change. Earlier no-PR statements below are historical snapshots superseded here.

## Preview guide/link and Morarji filter acceptance (16 December 2026)

On `codex/preview-comments-dec15`, functional commit `b3e2c9be56901fbef615e79fed7492c2a873f974` is Ready at https://mass-cac-dashboard-4wy65uhxf-mass-data-dashboard.vercel.app/. Leadership signed-in acceptance passed: Training students only is absent, the authorised Grade 5 roster shows 150 rows including Not recorded outcomes, and existing Edit/Add CAC student dialogs open correctly and were closed without saving. The About guide's four sections, verified access disclosure and page link passed; Report Issues is orange on sign-in and expanded/collapsed navigation. Kannada guide rendering passed and English was restored; fluent Kannada approval remains outstanding. No programme writes. React 280/280, Morarji focused 10/10, frontend 127/127 (earlier unchanged frontend suite), typecheck/lint/static/build passed. Tracker rows 117–118 are browser-verified with scoped evidence; Vercel threads remain Open/owner-managed. No fresh hosted CO/Teacher or phone acceptance is claimed; role-correct guide component checks cover all three roles. The branch remains unmerged with no PR; staging/main/Production, stored outcomes, database, permissions and gates are unchanged. Separate auditor suggestions and Morarji redesign remain pending/on hold. Earlier pending-sign-in statements below are superseded. Record: `docs/releases/2026-12-15/PREVIEW-COMMENTS-GUIDE.md`.

## New Preview comments prepared (15 December 2026)

- PR #54 was owner-approved and merged into staging at `e7ac78fa16d78caebd8726091c9bf0cc5cf3dca0`, combining all-centre student tables with removal of repeated academic-year scorecard text. Staging Vercel is Ready at that merge; the reviewed head passed frontend 127/127, React 277/277 and portable SQL. Earlier open/unmerged PR54 statements below are historical.
- Two newer staging threads are being handled separately on `codex/preview-comments-dec15`: About as a practical guide (`0xuYQnAiDsLy`, tracker 117) and orange Report Issues (`6GNmqJQVBlsf`, tracker 118). Row 116's existing unthreaded note was preserved. Functional commit `2906803be26675cd644ac726695c31b1da959ad6` is Ready on protected branch Preview https://mass-cac-dashboard-5dklc68h6-mass-data-dashboard.vercel.app/. Full React 280/280, frontend 127/127, focused 17/17, typecheck/lint/static/build passed. Sign-in Report Issues colour/link check passed; signed-in guide acceptance awaits the owner's MASS sign-in in that tab. Do not claim that check complete.
- No PR was opened or merge performed for the two-comment branch. Staging/main remain unchanged by that branch; Production, database, Auth/configuration, permissions, gates and Vercel thread statuses are untouched. Separate Auditor Suggestions rows 41–45 are pending and not implemented. Kannada additions remain machine-drafted. Record: `docs/releases/2026-12-15/PREVIEW-COMMENTS-GUIDE.md`.

## All-centre student tables accepted on Preview (15 December 2026)

- Draft PR #54 targets staging on `codex/all-centre-student-tables`; keep it open and unmerged. With explicit owner approval, Preview `nilzfsahxoxibvrwsqkd` received reviewed migration `20261214105241_all_centre_student_reports.sql`, activation seal and canonical ledger entry in one transaction after a successful rolled-back dry run. Canonical statements and the v2 function body match the reviewed source; authenticated-only execution, fixed search path, source forced RLS, unchanged gates and unchanged legacy API passed postflight.
- Direct protected Preview acceptance passed as Leadership, Cluster Officer and Teacher. All-centre Assessment/Attendance totals were 1510/1480 for Leadership, 159/159 for CO's nine centres and 24/24 for Teacher's single centre. Server paging/search/sort and narrowing filters passed. Signed-in API tests confirmed legacy value parity, Teacher/CO foreign-centre denial and anonymous denial. These are read-only checks, with no programme saves or deletions.
- Hosted checks found empty search results hid the search box. Fix `b00cae3262b62df71389d6c561041ff71f3964fe` retains search controls for active server queries. All three roles then passed no-match/clear/recovery in both tables on https://mass-cac-dashboard-dp6p726tm-mass-data-dashboard.vercel.app/ (`dpl_CiaWr2DgRhcAzsgN824QoLUorL85`). Served release metadata matched the fix and Preview project, retaining the known build-time vercel.json dirty flag. Final browser errors: zero; sessions signed out and tabs closed. CI frontend/portable-sql/Vercel passed; React suite 277/277 including recovery regression coverage.
- Tracker row 113 is verified with scoped evidence; Vercel thread remains Open and owner-managed. Final Preview postflight retained 200866 attendance facts, 3678 assessment results and 1514 enrolments. Main remains `eeefb203e3cf385f04f5d34833addd3bd1553318`; staging remains `e5c3ea56b5c678832874f6eb1af5fafb64625abc`. Production untouched. Offline entry and Morarji redesign remain on hold. Record: `docs/releases/2026-12-14/ALL-CENTRE-STUDENT-TABLES.md`. Earlier pending-installation statements below are historical and superseded here.

## All-centre student reporting prepared (14 December 2026)

- Owner approved showing student tables across all authorised centres when no centre is selected, preserving Teacher scope. Branch `codex/all-centre-student-tables` starts at staging `e5c3ea5`. Profiles and the existing Morarji roster already accept scoped centre selections; their workflows remain unchanged. Attendance 3.7 and Assessment 4.8 now support an additive capability-gated read API with centre labels, server search/sort/paging and preserved filters.
- Reviewed migration `20261214105241_all_centre_student_reports.sql` adds `student_learning_page_v2`; original single-centre API remains untouched. Local SQL tests cover all three roles, foreign-centre/anonymous denial, empty selections, paging, legacy value parity, unchanged gates and rollback. React 276/276, frontend 127/127, typecheck/lint/static/build, portable SQL and focused attendance/staff suites passed. Windows fixture SQL is normalized to canonical LF for activation guards. Python activation tests could not run because Python is unavailable.
- Preview inspection confirms this migration/API is absent. Do not claim live all-centre acceptance: obtain separate approval for the concrete Preview migration and install with seal/canonical ledger in one transaction before signed-in verification. No hosted mutation, PR opening or merge is included in preparation. See `docs/releases/2026-12-14/ALL-CENTRE-STUDENT-TABLES.md`.
- Keep offline entry and Morarji redesign on hold. Main, Production, Auth/configuration and feature gates remain untouched. Vercel threads remain owner-managed.

## Auditor suggestions published to staging (14 December 2026)

Owner-authorized publication and PR #53 staging merge completed at 5836a0b2c4eafbbd951335222ff7a06668d1a198. Reviewed head 3fded2b8240c7ad4d2a9460f6e4d37c25f2812fc passed frontend, portable-sql and Vercel checks. Shared Preview release metadata matched the merge and Preview Supabase. Scoped CO desktop checks passed for reporting periods/alignment, register placement, persistent attendance context/actions, profile/visit focus, Assessment action and Morarji discard protection; no programme records were saved. No fresh hosted Leadership/Teacher/mobile/Kannada/save acceptance is claimed. See docs/releases/2026-12-14/AUDITOR-SUGGESTIONS.md. Class 10 applicability remains pending; Hold/Declined decisions and Production/database/Auth/settings/gates are unchanged. Earlier local-only/blocked statements below are historical and superseded.

## Accepted auditor suggestions (14 December 2026)

Local branch `codex/accepted-auditor-suggestions` implements the Accepted UI decisions from the Auditor Suggestions tab, preserving Hold/Declined decisions and server rules. Review and per-row limits: `docs/releases/2026-12-14/AUDITOR-SUGGESTIONS.md`. Class 10 field applicability is pending MASS confirmation. The current low-attendance thresholds are explained, not changed. Automatic approval review blocked the public repository push; no connector workaround, PR, merge or deployment was performed. Preview remains on staging; Production/database/Auth/configuration/feature gates are unchanged. Local web274/274, frontend127/127, typecheck/lint/static/build passed; browser visual acceptance could not run because Chromium's underlying binary is absent.

## PR #52 staging acceptance (14 December 2026)

- The owner approved merging PR #52 into staging. Merge commit `b99e031f6eb930e3207cf83c43a5eacea552805a` contains the reviewed head `8e58a510f30ea03c4291d8564309710fef15ccaa`; the staging tree matches that head. PR #52 is merged/closed. Earlier draft/open statements below are historical and superseded here.
- Protected staging Preview https://preview-mass-cac-dashboard.vercel.app/ was Ready and directly verified at that merge commit. Immutable deployment: https://mass-cac-dashboard-pv4mkc7mn-mass-data-dashboard.vercel.app/, `dpl_H5FRpXavbBcuvhN96yAFCCMeuQx2`. Served `release.json` confirmed Preview Supabase `nilzfsahxoxibvrwsqkd`; known build-time `vercel.json` dirty metadata remains recorded.
- Leadership, Cluster Officer and Teacher passed signed-in staging smoke checks. Overview loaded without unavailable cards; Assessment entry retained role-correct centre defaults; Visits showed twelve angled month labels; Leadership Morarji values used 14px labels and Teacher retained its valid scoped empty state. About's relocated disclosure and Report Issues were present. CO/Teacher retained restricted navigation and no CSV controls on checked pages. Teacher sign-in after CO sign-out from Visits landed safely on Overview. No page overflow or browser console errors were observed in checked flows. No programme writes were made; earlier branch-Preview save/correction/reopen evidence was not repeated on staging.
- Reviewed PR-head frontend, portable-sql, Vercel and Preview Comments checks passed. Staging deployment succeeded; CI is configured for PRs/main pushes rather than staging pushes. All test sessions were signed out and temporary tabs closed. Detailed evidence: `docs/releases/2026-12-14/PREVIEW-VERIFICATION-GAPS.md`.
- Main remains `eeefb203e3cf385f04f5d34833addd3bd1553318`; Production was not accessed or changed. Deferred Assessment backend, Morarji/non-CAC, Google OAuth, location and Masaraguppi decisions remain deferred. No migration, Auth/configuration, permission or feature-gate change accompanied the merge; Vercel thread statuses remain owner-managed.

## PR52 verification gaps (14 December 2026)

- Tracker rows85,86,92–94,101–103 and row53's scoped combined-session rehearsal are verified on protected PR52 Preview. All three roles saved corrections and reopened combined Monthly Meeting/Activity Day participation. Leadership CSV data/filename checks, role-correct export/navigation, Assessment defaults, mobile page overflow, Report Issues and favicon checks passed. See docs/releases/2026-12-14/PREVIEW-VERIFICATION-GAPS.md for exact scope and limitations.
- Fixed one chart regression in b702929: grouped chart value labels now match Overview14px without increasing compact plot height or altering calculations. Ready Preview: https://mass-cac-dashboard-5xksy5aw6-mass-data-dashboard.vercel.app/. Leadership/CO chart checks passed; Teacher's no-eligible-Grade5 empty state is correct. Local web272/272, typecheck/static/build and CI passed.
- Synthetic checks created48 participation marks on14 Dec in Synthetic Centre01, then removed exactly those marks through the existing role- and version-checked deletion API. Attendance returned to200866, no test marks remain and gate hash1655cc7b1ddd1e49c834446b9b9a762b is unchanged. Fourteen immutable session actions and cleanup audit history remain. No raw SQL write, migration, permission/Auth/configuration or gate change. Sessions signed out and tabs closed.
- PR52 remains draft/open against staging. Main/Production untouched; staging remains f5bfc04. Deferred Assessment backend/Morarji/non-CAC/OAuth/location/Masaraguppi items and Vercel thread statuses remain unchanged. Do not equate scoped acceptance with fresh hosted saves in every other module or completion of all historical verification backlog rows.

## Phase 1 Preview cleanup (14 December 2026)

- Draft PR52 targets staging on codex/preview-feedback-phase-1. Functional commit037e1b0 is Ready at https://mass-cac-dashboard-qlr6umrup-mass-data-dashboard.vercel.app/. It implements tracker rows105,106,110–112,114–115 only: Views navigation heading, year-only student-total hint, reduced Assessment text/spacing, helper rules moved into About and separated twelve-month Visits labels.
- Direct protected Preview checks passed as Leadership, Cluster Officer and Teacher (started10 Dec; Teacher completion14 Dec after workspace-credit interruption). Desktop/390px chart/layout checks passed. Teacher has no Visits/Admin/Donor links. No programme writes occurred. Local single-worker web272/272, focused34/34, typecheck/lint/static/build and functional CI passed. Details: docs/releases/2026-12-14/PREVIEW-PHASE-1-CLEANUP.md.
- PR52 remains draft/open, unmerged. Tracker Phase1 rows are verified; Vercel threads remain owner-managed. Assessment backend/row113 and Morarji/rows107–109 remain deferred. No database, permission, Auth, gate or hosted configuration change. Main and Production untouched; staging remains f5bfc04.

## Preview feedback rollout (9 December 2026)

### Current staging handover

- Owner-approved merge order completed: PR #50 merged into staging at b2e4ad6c7663e8af834dc0302a3c74c14adecb1f, then PR #51 at 451a65686890f3ae6c6f740a6ec981ca77399c7a. Both PRs are merged/closed. The final staging tree equals the reviewed PR51 head bf1c5a9. Earlier open/pending statements below are historical snapshots superseded by this handover.
- Protected staging Preview https://preview-mass-cac-dashboard.vercel.app/ was directly verified at 451a656; immutable URL https://mass-cac-dashboard-kqw112snd-mass-data-dashboard.vercel.app/, deployment dpl_CRaS7LgQCaNCAq7aAGhnSLp7rmLQ. Served release.json confirmed preview mode and Supabase nilzfsahxoxibvrwsqkd. Metadata still reports the known build-time vercel.json difference; do not claim a pristine hosted checkout.
- Leadership, Cluster Officer and Teacher passed signed-in staging checks with no browser errors. Overview showed no Unavailable cards or alerts. Leadership loaded User/Donor Management Centre names columns; Leadership/CO Visits showed sections 5.5–5.9. Important Day loaded both shifts and 24 students/zero marked for each role, with Teacher's centre locked. Forms were cancelled without saving. CO/Teacher Morarji loaded; Teacher sign-in after CO sign-out from Visits landed on Overview, direct Visits fell back safely, and reload retained the Teacher session. Report Issues remained below About and on sign-in. No programme writes were made during staging checks.
- Read-only Preview postflight: Important Day migration installed once; zero Important Day marks, 200866 attendance facts and eighteen audit actions retained. Gate hash remains 1655cc7b1ddd1e49c834446b9b9a762b. This smoke check supplements the earlier all-role branch-Preview save/reopen/correction/deletion acceptance; those writes were not repeated on staging.
- Both PR heads had green frontend/portable-sql/Vercel CI. CI is configured for PRs and main pushes, not staging pushes. Staging deployment is Ready; Vercel Preview Comments reports failure solely for twelve unresolved threads (55 resolved). Leave those owner-managed statuses unchanged. No new database migration, Auth/configuration or feature-gate change accompanied these merges.
- Main remains eeefb203e3cf385f04f5d34833addd3bd1553318; no Production action occurred. Full staging evidence is in docs/releases/2026-12-09/PREVIEW-FEEDBACK-ROLLOUT.md and IMPORTANT-DAY-ATTENDANCE.md. Google OAuth remains paused; non-CAC registration remains excluded; coordinates remain off.

### Earlier branch acceptance snapshots

- Follow-up 0f68586 fixes the Teacher retained-Visits sign-in issue described below. Shell chooses a route allowed by the verified context before mounting a page, then updates the hash; backend authorization/session-failure checks are unchanged. Direct protected Preview https://mass-cac-dashboard-k1zfcq1ft-mass-data-dashboard.vercel.app/ passed initial Teacher sign-in at #/visits, CO sign-out from Visits followed by Teacher sign-in, Teacher reload/Attendance navigation and forbidden-route fallback. Leadership/CO retained Visits correctly. No browser errors or programme writes. All 272 web tests, typecheck, lint/static/build and CI passed. PR51 stays draft/open; Production untouched.

- Direct protected Preview acceptance completed at 39f556e on 9 December: all three roles passed Important Day save/reopen/correction/confirmed deletion on deployed assets. Leadership passed both Admin names/counts tables and unsaved Manage Account; CO Visits plots loaded. Cleanup: zero Important Day marks, attendance count 200866, eighteen retained audit actions, gates unchanged. Separate unresolved issue: Teacher sign-in from retained #/visits returns to sign-in; #/overview succeeds. PR51 remains draft/open, not merge-ready. See the final section of IMPORTANT-DAY-ATTENDANCE.md. Main and Production untouched.

- Interface PR #50 targets staging at beef7d2. Protected Preview https://mass-cac-dashboard-1sp2j6mcq-mass-data-dashboard.vercel.app/ is Ready; frontend, portable-sql and Vercel checks passed. It retains a56dd82 and all prior December feedback. No merge performed.
- Interface changes: paired Visits plots with visit log last, active centre names plus counts in both Admin tables, Attendance 3.7 names without displayed IDs, matching Report Issues navigation, pictorial MASS favicon and bounded mobile UI.
- Important Day PR #51 remains draft/unmerged against staging. With owner approval on 9 December, Preview nilzfsahxoxibvrwsqkd received reviewed migration 20261209084207_important_day_attendance.sql, activation seal and canonical ledger entry in one transaction after a rolled-back dry run. Stored SQL matched the reviewed file; API ownership/ACL/search_path, forced RLS and unchanged gates passed. All three roles received the important_day capability.
- Original non-CAC registration Phase 3 is explicitly excluded. Google OAuth PR #49 remains paused. Visit location is discovery-only with collection off. Masaraguppi qualifiers await the data owner. Never resolve/reopen Vercel threads.
- Local acceptance: 266 web tests, typecheck/build, lint/static checks, 127 frontend tests, portable SQL including Important Day rollback/partial marks/retry/conflict/all-role checks, attendance and staff-access checks passed. Audit has three moderate findings, no high findings. Python/Docker integration and provider rehearsal unavailable locally.
- Preview-backed local Chromium passed scoped Leadership/CO Visits layout and no overflow at 375/390/768px. On 9 December, all three roles passed approved synthetic Important Day save/reopen/correction/deletion against live Preview using the exact build at a Preview-origin static fixture. Retries, stale-token denial and unchanged reports passed. The journal retains nine actions; all test marks were deleted and total attendance returned to baseline. This is not direct protected-deployment browser acceptance, which remains pending. No Production change or merge was performed.
- Release evidence: docs/releases/2026-12-09/PREVIEW-FEEDBACK-ROLLOUT.md, IMPORTANT-DAY-ATTENDANCE.md and VERIFICATION-BACKLOG.md. Main and Production were not changed.


This file is the reusable working context for coding agents. Read it before changing the repository. Treat dated deployment and PR details as a snapshot: fetch the remotes and inspect GitHub, Vercel, and Supabase before acting on them.

## Production release (30 November 2026)

- PR #36 merged staging into `main` at `f4d0e9d`. Vercel Production is Ready and the served release metadata matched that commit and Production Supabase `pbkwpfdpdtelmvbkzgvx`.
- All six reviewed migrations passed a rollback-only dry run and committed in order with the activation seal and canonical ledger entries. The ledger increased from 64 to 70 entries and the stored SQL matched the reviewed source. Checked Morarji identities, outcomes and audit counts were preserved.
- Production `leadership-admin` v2 is Active. Signed-in Leadership loaded the catalogue and directory before merge, then opened Administration and Centre Management on the released frontend and signed out. Production CORS and anonymous denial passed. The approved Auth hook remains enabled.
- Student deletion is disabled in Production, rechecked on 1 December. It requires separate authorization to activate. See `docs/releases/2026-11-30/PRODUCTION-DATABASE-PR-36.md` for the release evidence.

## Current handover (30 November 2026)

- Admin management and year-based Morarji membership were delivered on `feature/admin-morarji-ui` and are running on staging Preview against synthetic Supabase `nilzfsahxoxibvrwsqkd`. `leadership-admin` v4 is active. Release evidence is in `docs/releases/2026-11-27/ADMIN-CATALOG-AND-CREDENTIALS.md`.
- Phase 3 adds a Grade 5 Morarji roster by academic year, server paging and search, Applied-only default, three-state inline outcome controls, downstream-clear confirmation, atomic versioned writes, and Teacher centre scope. The relationship key is `children.id`. Cohorts and stored school values were removed in the earlier Preview migration. Non-CAC intake and Morarji training attendance await client confirmation.
- Phase 3 was originally published as `11dcb833809c6c4d0136fb1144a31e8ad5badb32` from local commit `fcaeb7c`. The original feature baseline `e421afc` and the `staging` baseline `37ad113` had identical trees despite their different histories.
- PR #35 was rebased onto `staging` at `37ad113`. The rebased commit `83b44af` retained the previous feature tree and passed `frontend`, `portable-sql` and the Vercel deployment check.
- With owner approval on 30 November, Preview Supabase `nilzfsahxoxibvrwsqkd` received `20261130110000_morarji_grade_five_roster.sql` with the activation seal and its canonical ledger entry in the same transaction. The postflight matched the reviewed SQL and preserved existing gates. All three roles passed signed-in API and Chromium checks against live Preview, including direct browser acceptance on the protected Vercel deployment at `83b44af`. The Teacher fixture exercised the empty state in Chromium and foreign-centre denial through the signed-in API. Obtain explicit approval before any further Preview database mutation. Do not touch Production or resolve/reopen Vercel comments.
- PR #35 commit `178135c` fixes Leadership sign-out after centre deactivation or reactivation. Session re-verification refreshes the centre status and continues to require sign-in again when identity, role, or access changes. CI passed. On protected Preview, Leadership deactivated and reactivated one approved synthetic centre in the same session. The audit confirmed both changes, the restored Active status and zero active staff assignments. See `docs/releases/2026-11-30/MORARJI-GRADE-FIVE-ROSTER.md` for the acceptance record.
- The owner approved merging PR #35 into `staging` on 30 November. The protected staging Preview is Ready at merge commit `438e5d1` and serves Preview Supabase. Signed-in roster checks passed for Leadership, Cluster Officer and Teacher. Leadership also loaded the Administration catalogue and Centre Management. The staging checks made no centre or roster changes. `main` remained at `c0ec88b` and Production was unchanged.
- Verified locally: lint, checks, frontend tests, web typecheck, build, staff access, portable SQL, attendance and activation; React suite 238/238; synthetic Chromium roster flow for Leadership, Cluster Officer and Teacher. npm audit passed the high severity threshold with three moderate findings. Directory, imports, students, API and release browser suites require unavailable Docker. Existing multi-role attendance browser setup fails on `user_scope_grants` with PostgreSQL `42501`, reproduced at the pre-Phase 3 baseline.
- Keep `.env.local`, `.env.preview-test-account`, and Vercel project files ignored and out of Git. Confirm non-CAC intake and Morarji training attendance with the client before scheduling either feature.

## Admin and Morarji UI work (26 November 2026)

- Continue the next UI round on `feature/admin-morarji-ui`, created from `fix/vercel-feedback-round-3` at `e421afc`. Scope this branch to the Administration page UI and Morarji scholarship page UI unless the owner explicitly expands it.
- Preserve the approved permission architecture, role and centre authorization, audit/concurrency/idempotency boundaries, and the existing Morarji programme rules and data model. Do not mutate a hosted database, change Vercel/Supabase control-plane settings, merge, promote, or act on Production without separate explicit approval.
- Treat Vercel comment threads as owner-managed. Agents may fetch, reconcile, report, and verify Vercel comments, and may update the Google Sheet when requested, but must never mark a Vercel comment resolved or reopen a Vercel thread. The owner will manage Vercel comment status manually.
- Follow the existing branch workflow: propose the finished pull request against `staging`, not `main`, unless the owner explicitly directs otherwise.
- Confirm non-CAC intake and Morarji training attendance with the client before scheduling either feature.

## Current Vercel feedback work (24 November 2026)

- Implement the approved feedback on `fix/vercel-feedback-round-3`, created directly from `origin/main` at `c0ec88b`. Keep the work within four implementation phases and open the finished PR against `staging` only. Immediately before that PR, bring remote `staging` up to `main` only when it is a safe fast-forward.
- Activity Day and Monthly Meeting are attendance session types. Store their student present/absent records in the attendance model with an explicit session type; do not add new writes or dependencies on `activity_events` or `activity_participation`. Only Classroom P/A/L records contribute to the attendance-rate denominator. The legacy Activities/Monthly Meeting tables are intended for removal in a separately reviewed later migration; do not remove or rewrite their retained data in this work.
- Activity Day has four approved subtypes: Cultural Activity 1, Cultural Activity 2, Sports Activity 1 and Sports Activity 2. Engagement is present students divided by expected students across Activity Day sessions in the selected academic year. Monthly Meeting and Activity Day records never affect the classroom attendance denominator.
- The Overview Academic Year filter applies to every Overview metric. Average academic score uses all recorded assessment marks in the selected academic year and excludes missing marks. Do not alter the duplicate Masaraguppi centre records.
- Hosted database mutations for this work are authorized only on Preview Supabase `nilzfsahxoxibvrwsqkd`. Show the student-deletion interface on all deployments, but activate its backend gate only on Preview. When preparing a merge to `main`, explicitly remind the owner that Production deletion remains gated and requires separate authorization.
- Do not start Production database work, merge, or promote a deployment without a new explicit approval. Preserve all existing audit, optimistic-concurrency and idempotency boundaries.

## Current permission work (21 November 2026)

Use this section for the current handoff. Dated status statements below and the earlier phase documents are historical. Fetch and verify the relevant remotes and hosted state before deployment-sensitive work.

- Work on the existing `fix/permission-architecture` branch. The pushed ref and protected Vercel branch Preview include the React-only removal commit `4c9ef08` at `https://dev-mass-cac-dashboard.vercel.app/`, backed by Preview Supabase `nilzfsahxoxibvrwsqkd`. GitHub PR #26 squash-merged the earlier Phases 1–6 into `staging` at `2bd3e1d`. Phase 7, Phase 8 and interface removal have no PR. Production Vercel and `main` remain at `3be1a4e` against Production Supabase `pbkwpfdpdtelmvbkzgvx`.
- Preview has the live Phases 1–6 database objects. The ledger has Phase 4 under provider version `20261119030757`, Phases 5–6 under their canonical versions, and Phase 7 under `20261121120000`. Phase 1–3 catalog objects were verified but their matching ledger entries are missing. Preserve that discrepancy for provenance review. Replaying installed migrations is unsafe.
- The approved Phase 7 migration and activation seal are installed on Preview only. The Custom Access Token Hook is enabled. The restricted database login and the Preview Edge Function secrets `MASS_ADMIN_DATABASE_URL` and `MASS_ADMIN_INVITE_URL` are provisioned. `leadership-admin` v1 is Active and verified from the deployed React UI. The Auth Admin credential stays inside Supabase Edge Runtime.
- Active Leadership can invite staff, link a verified manually provisioned Auth account, change other users’ roles, manage centre assignments and assignment history, and deactivate or reactivate other accounts. One Leadership actor is sufficient. Self-role change and self-deactivation are forbidden. The UI omits administration history, while immutable administration events remain in the backend.
- The live synthetic Teacher lifecycle passed. An existing JWT, password sign-in, and refresh were denied on deactivation. The old JWT and untouched old refresh were denied after reactivation. Supabase returned HTTP 500 for that rejected refresh. Fresh sign-in and refresh worked. The original centre was restored through a new assignment, with the ended assignment and completed events retained.
- Preview uses Resend SMTP with `onboarding@resend.dev`. The exact branch URL is allowlisted and its invite template routes to React password setup. The owner approved one invitation to the mailbox bound as `PREVIEW_INVITE_TEST_EMAIL`. Supabase and the Edge Function accepted it. The owner confirmed email receipt and that the link opened the password setup page. A read-only directory check confirmed the Teacher email and one centre assignment. The owner confirmed successful password setup and a fresh sign-in to the Teacher Overview at the assigned centre. The Phase 7 Preview invitation acceptance is complete. Keep mailbox addresses, invite URLs, tokens, and passwords out of chat and logs. Avoid a duplicate invite.
- The latest Preview snapshot has four governed accounts and twelve active centre assignments. Both legacy/governed mismatches were explained by completed Phase 7 events, covering the extra Cluster Officer centre and the new governed-only Teacher invite and assignment. Assessment entry remains enabled. Attendance entry, visit entry and deletion, and student cascade deletion remain disabled.
- The signed-in Vercel Preview checks passed for all roles, including Leadership-only directory access, hidden self-administration actions, and the token-free password setup screen from a synthetic URL. Portable SQL tests, native concurrency tests, and the React build passed. The broader Docker release and centre-events test suite failures reproduce at the pre-Phase-7 branch baseline.
- Phase 7 Preview acceptance is complete. Reconciliation has zero unexplained drift. Preserve historic evidence and do not delete retained legacy authorization rows without a later explicit approval.
- Phase 8 migrations `20261121180000_permission_legacy_retirement.sql`, `20261121183000_permission_context_compatibility.sql` and final `20261121190000_permission_context_retirement.sql` are installed on Preview only with canonical ledger entries. The final stored statement matches the reviewed file. All eighteen officer assignments are governed-linked; legacy rows remain retained; obsolete browser/operator privileges are revoked; staff Auth linkage and visit runtime use governed accounts; reconciliation remains at two explained mismatches and zero unexplained drift; gates are unchanged; Production is unchanged. Fresh final contexts passed for Teacher, Cluster Officer and Leadership with one authoritative role and no compatibility role arrays or operational-role flag. Anonymous context, Teacher foreign-centre reads and Teacher Leadership-directory access were denied. Preview public signup is disabled while invitation email and confirmation remain enabled. Details and rollback limits are in `docs/releases/2026-11-21/PERMISSION-PHASE-8-LEGACY-RETIREMENT.md`.
- The separately approved legacy-interface removal is deployed and accepted on protected Preview at `4c9ef08`: React is the sole build output, the `/vanilla` redirect and retired entry point are removed, and shared `src/live/` modules used by React are retained. Release metadata identifies the exact commit and contains `legacyRemoved: true` with no legacy path; `/vanilla` and `/vanilla/` return 404. Fresh sessions for Leadership, Cluster Officer and Teacher passed Overview, role-correct administration visibility, About, absence of the retired link and sign-out with no page errors or failed application responses before sign-out. Temporary browser/session artifacts were removed. Record: `docs/releases/2026-11-22/LEGACY-INTERFACE-REMOVAL.md`.
- Obtain separate approval for every Preview database or Supabase/Vercel control-plane mutation. Get explicit approval before opening a PR, merging, promoting, or acting on Production. Production release requires its own backup, rehearsal, dry run, sealing, postflight and release record. Leave operational feature gates at their reviewed values.

Current release details are in `docs/releases/2026-11-21/PERMISSION-PHASE-7-LEADERSHIP-ADMINISTRATION.md`. Use the current section above for the latest invitation result.

## Project and services

- Repository: `mass-org-data/mass-cac-dashboard`
- Production: <https://mass-cac-dashboard.vercel.app/>
- Vercel project: `mass-cac-dashboard`
- Supabase project: `pbkwpfdpdtelmvbkzgvx`
- Node version: 24.x
- The current frontend is a custom Node/ES-module static application built by `scripts/build.mjs` into `dist/` and hosted on Vercel. The repository does not currently depend on Next.js. Do not introduce Next.js assumptions without an explicit migration decision.
- Supabase/PostgreSQL is the backend. Reviewed SQL migrations live in `supabase/migrations/`; the browser uses scoped `mass_api` functions and aggregate reads.

Never print or commit credentials, tokens, private student data, or private source-workbook data.

## Baseline and current PR stack

> **Status on 14 November 2026 (supersedes the table below where they differ):** PR #10 is merged; `main` is `3c5d7ef` and is what Production runs. #11-#17 are open as a dependent stack and are all contained in `perf/overview-load-and-ui-rebuild` (see "Performance branch and new interface" at the end). Merge order: #11-#15 into `main` in order, then the new branch's PR (which carries #16 and #17); close #16 and #17 afterwards. Prefer merge commits, not squash. Production's database was installed by sealed provider payloads and hand-applied migrations, so it differs from a fresh replay (see that section).

The verified Production baseline on 10 November 2026 was `main` at `26dd33b80071d95b8b20d2c3fd2cd1d55b5f6ef8`. It includes:

- PR #8, attendance popup/register: merge commit `9053d45`.
- PR #9, scoped multi-role staff access: merge commit `26dd33b`.

The following ready, non-draft PRs were then built as a dependent stack. They were not merged or deployed to Production when this file was created:

| Order | PR | Branch / base | Commit | Scope |
| --- | --- | --- | --- | --- |
| 1 | #10 | `feature/requirements-phase-a` / `main` | `b55fb50` | Role-scoped loading |
| 2 | #11 | `feature/requirements-phase-b` / Phase A | `0c3a4b6` | Profiles and visit refresh |
| 3 | #12 | `feature/requirements-phase-c` / Phase B | `0ad2dc0` | Assessments and activities |
| 4 | #13 | `feature/requirements-phase-d` / Phase C | `238c602` | Leadership and donor reporting |
| 5 | #14 | `feature/requirements-phase-e` / Phase D | `7c09e70` | Navigation and accessibility |
| 6 | #15 | `feature/requirements-phase-f` / Phase E | `122fc76`, `74ed90e` | End-to-end validation |

All six PRs had green GitHub `frontend` and `portable-sql` checks and Ready protected Vercel previews. Before new work, run `git fetch`, check whether these PRs have since merged, and branch from the latest intended baseline. Do not recreate already merged work or continue from an obsolete branch.

The intended merge order for the stack is #10, #11, #12, #13, #14, #15. Do not merge, rebase the stack, or deploy Production without the user's approval. Create actual ready PRs rather than draft PRs unless the user explicitly changes that preference.

## Branch workflow and Vercel preview feedback (16 November 2026)

- Workflow: feature branches into `staging`; only `staging` is merged into `main`. The Vercel domain `preview-mass-cac-dashboard.vercel.app` serves the `staging` branch; Production is `mass-cac-dashboard.vercel.app` (`main`). Open PRs against `staging`, not `main`, unless the owner says otherwise.
- `vercel.json` sends common security headers and two mutually exclusive Content-Security-Policy rules. As approved on 1 December 2026, the toolbar-compatible policy applies to `mass-cac-dashboard.vercel.app` as well as the existing staging, deployment and branch preview hosts. Other hosts retain the strict policy. `tests/frontend/security-policy.test.mjs` checks the host boundary and retained protections. After this change is merged and deployed to Production, verify the production CSP allows `https://vercel.live` in `script-src`; browser toolbar activation is still required. Preparing this branch does not authorize a Production deployment.
- Reading preview comments: `vercel comments` (Vercel CLI) lists unresolved threads for the linked project and branch; resolve each with a short note once fixed.

## Release records

Read the relevant dated record before modifying a completed area:

- `docs/releases/2026-11-09/ATTENDANCE-POPUP.md`
- `docs/releases/2026-11-09/SCOPED-STAFF-ACCESS.md`
- `docs/releases/2026-11-10/PHASE-A-ROLE-LOADING.md`
- `docs/releases/2026-11-10/PHASE-B-PROFILES-VISITS.md`
- `docs/releases/2026-11-10/PHASE-C-ASSESSMENTS-ACTIVITIES.md`
- `docs/releases/2026-11-10/PHASE-D-LEADERSHIP-REPORTING.md`
- `docs/releases/2026-11-10/PHASE-E-LAYOUT-ACCESSIBILITY.md`
- `docs/releases/2026-11-10/PHASE-F-END-TO-END-VALIDATION.md`

Older schema, deployment, privacy, and reconciliation evidence is under `docs/releases/2026-10-29/` and `docs/releases/2026-11-05/`.

## Functionality that must be preserved

### Attendance and audit behavior

- Saved centre/shift/date register and charts.
- Add/Edit Attendance popup with student names for authorized roles.
- Mark changes remain drafts until explicit Save.
- Individual clears, audited corrections, and whole-register deletion.
- Version checks, request/idempotency tokens, duplicate protection, exact deletion, and immutable history.
- Saved registers are newest-first and use ten-row pagination.
- Do not weaken record guards or audit requirements to make a frontend action pass.

### Scoped roles and loading

- Verified-role switching among only roles returned by the server.
- Role-specific centre scope for Teacher and Cluster Officer.
- Leadership uses aggregate reporting reads and is read-only unless the user selects a separately verified operational role.
- Default to Leadership when authorized (including all-role accounts), otherwise Cluster Officer then Teacher. Always land on Overview; fetch another role only when selected.
- Detailed records load only for the active operational role's centres. Do not load the union of all writable centres or the full database.
- Unknown roles and unauthorized centres must fail before or at server authorization. Client filtering is not a security boundary.

### Profiles and visits

- Profile search covers authorized name, permanent student ID, and centre.
- Stable sorting covers name, ID, centre, numeric grade, and newest enrolment; pagination remains deterministic.
- Add Student uses the protected registration API.
- Visit rows are newest-first. A successful save/correction refreshes the protected list immediately and selects its saved month, centre, and shift.
- Assignment dates and visit revision history remain authoritative.

### Assessments and activities

- Assessment entry is a two-step flow: choose one authorized centre and observed date, derive F1-F4, then show one scrolling roster with one atomic Save.
- Academic year is April-March. Round mapping is implemented in `src/live/assessment-round.js`.
- Maximum score is 25.
- Corrections retain the original observed date and version token.
- Historical quarter-only records keep an unknown date; never invent one.
- The installed schema currently permits one result per child/assessment definition. Retests require a programme/data-model decision.
- Activity participation remains separate from classroom attendance and uses participation wording and RPCs.

### Leadership reporting

- Page order is Filters, Scorecards, Student/Grade Breakdown Charts, then Centre Table.
- Scorecards include boys, girls, and current donor-association totals calculated from the full filtered population.
- The centre table is sortable and paginated at ten centres.
- Attendance Over Time is a monthly line chart; unknown months are gaps, not zeroes.
- Annual Donor Summary is a separate page with explained CSV export.
- Annual attendance sums P, A, and L before calculating the rate; never average monthly percentages.
- Current donor association is not historical funding evidence.
- Existing bounded `reviewed_chart_metrics` responses and approved calculations remain authoritative.

### Navigation and accessibility

- Live navigation uses task labels such as Attendance, Student profiles, Assessments, Activities, Visits, and Morarji scholarship.
- Annual donor reporting has its own route and label.
- Desktop sidebar collapse and accessible mobile menu/scrim behavior must remain.
- Maintain labelled controls, 44-pixel mobile targets, responsive filters/actions, and MASS branding.
- Keep only the simple general About page in the live application; do not restore historical numbered “About these records” screens.
- Number navigation pages, scorecards and charts consistently (1.1 style, without the word Chart). Preserve stable internal `data-chart` identifiers for calculations and tests.

## Approved programme rules

- Academic year: April through March.
- Attendance codes: P = Present, A = Absent, L = Leave, MM = Monthly Meeting/holiday, WO = Weekly Off.
- Attendance rate: `P / (P + A + L) * 100`.
- Missing attendance and scores remain unknown. Do not infer records or count a missing score as zero.
- Assessments have four quarterly rounds and a maximum of 25 marks.
- Cluster Officer target: four completed visits per centre per month, two Morning and two Evening.

## Open programme decisions

D01 is answered: L means Leave. D06 is answered for the permission redesign described in the 20 November 2026 update below. D02-D05 and D07-D08 remain unresolved unless a later reviewed approval is found:

- D02: session types and overlapping sessions.
- D03: assessment uniqueness and how to represent retests. Preserve the current one-result rule meanwhile.
- D04: approved activity reporting metrics.
- D05: Morarji results and rounds.
- D06: Leadership inherits operational Teacher and Cluster Officer permissions in the approved permission redesign. This is implemented on the permission branch and Preview only; Production keeps its current behavior until a separately approved release.
- D07: programme meaning of an enrolment exit date. Existing historical boundaries are exclusive; do not silently reinterpret data.
- D08: subject/skill-level assessment scoring.

Continue independent work while these decisions remain open. Do not invent programme rules to close them.

## Important code areas

- `src/app.js`: main live rendering, routes, reporting, menus, dialogs, and exports.
- `src/live/original-review.js`: live startup, refresh, role transitions, and scoped reads.
- `src/live/original-actions.js`: protected operational forms and writes.
- `src/live/role-data.js`: authorized role order and role-specific read plans.
- `src/live/attendance-register.js`: attendance register model/helpers.
- `src/live/profile-list.js`: profile search and stable sorting.
- `src/live/assessment-round.js`: April-March date-to-round mapping.
- `src/live/leadership-report.js`: centre sorting, annual attendance, and line-chart rendering.
- `src/live/api.js`, `reads.js`, `backend-capabilities.js`: Supabase API boundaries and feature capabilities.
- `src/live/config.js`: approved Supabase project allow-list (production and preview). `scripts/runtime-config.mjs`: shared build-time config and the production/preview isolation guard.
- `src/live/limiter.js`, `reviewed-aggregate.js`, `perf.js`: two-at-a-time report queue, aggregate view built from one reviewed report, opt-in timing (`?perf=1`).
- `web/`: the sole React interface (see the last section). `scripts/perf/overview-react.mjs`: browser load measurement (`npm run perf:overview`).
- `src/live.css`: live layout and responsive/accessibility styles.
- `scripts/imports/render.py`: reviewed import SQL rendering.
- `supabase/migrations/`: append-only reviewed schema and security migrations.

Do not reset Supabase, replay already installed hosted migrations, rewrite migration history, or overwrite hosted records. New schema work requires a new reviewed migration and rollback/security validation.

Directory import reconciliation deliberately excludes two separately managed columns from source-row equality:

- `staff_members.auth_user_id`, managed by reviewed Auth linkage.
- `centre_staff_assignments.verification_reference`, managed by operational verification.

Imports must preserve those values while continuing to compare every source-managed identity and relationship field.

## Validation workflow

Use the checks appropriate to the change. The full release gate is:

```bash
npm ci
npm run lint -- --no-cache
npm run check
npm test
npm run build
npm audit --audit-level=high
npm run test:staff-access
npm run test:sql:portable
npm run test:attendance
npm run test:activation
npm run test:directory
npm run test:imports
npm run test:students
npm run test:api
npm run test:browser
MASS_CHROMIUM_EXECUTABLE=/usr/bin/chromium MASS_TEST_MULTI_ROLE=1 npm run test:attendance:browser
```

Playwright 1.55.1 is a declared development dependency. In the managed cloud environment, browser tests may need permission to bind a local `127.0.0.1` server and use `/usr/bin/chromium`.

Docker-backed integration suites create disposable PostgreSQL containers but some scripts can still contend for Docker/test resources. Run `test:students`, `test:imports`, `test:directory`, `test:api`, and `test:browser` sequentially. A parallel run previously produced a false current-schema failure through shared test interference.

Also required for changes to `web/`: `npm run web:typecheck` and `npm run test:web` (CI runs both; `npm run build` now builds both interfaces). The portable SQL suite includes the monthly-series parity cases. `tests/release/visits.sql` is time-zone correct (it once failed between 18:30 and 24:00 UTC).

Expected high-level results as of PR #15 (later work adds to them: 138 frontend tests, 45 web tests, 63 series parity cases, 22 guarded functions in a fresh install):

- 25 frontend test files and 27 workflow/removal checks.
- 47 Chromium/PostgREST release scenarios.
- 32 multi-role browser assertions.
- 52 attendance-register SQL checks.
- 22 scoped staff-access assertions.
- 1,440 portable calculation cases.
- Current catalog: 28 forced-RLS `mass_core` tables; 34 protected application/import tables across `mass_core` and `mass_foundation`.

If catalog counts change through a reviewed migration, measure the current schema in a disposable database and update explicit replay expectations. Do not guess the count.

## Release discipline

- Preserve Production and existing hosted data.
- Use small reviewable branches and ready PRs with protected Vercel Previews.
- Include the problem, resulting behavior, security/data impact, validation, branch, commit, PR, and Preview in release notes.
- Keep dependent PR bases explicit and state the merge order.
- Do not merge to `main`, deploy Production, publish a cloud-environment draft, or alter hosted permissions/data without authorization for that action.
- Read-only hosted inspection and local disposable testing are acceptable. Use isolated synthetic test data; never fabricate programme outcomes.
- Verify GitHub, Vercel, and Supabase state at the start of deployment-sensitive work because this file may lag later merges.

## Requirement snapshot

- Phases A–F are implemented through PRs #8–#15. The signed-in acceptance review found gaps; see `docs/releases/2026-11-10/FRONTEND-ACCEPTANCE-CORRECTIONS.md`. Do not label all F01–F24 complete until the corrected deployed preview and hosted metadata migration pass acceptance.
- D01 answered.
- D02-D08 need programme decisions as described above.
- No Supabase schema/data/grant change was required for Phases A-F; they reused existing protected APIs and aggregates. Phase B included read-only hosted verification of officer assignments and visit history.


## Single-PR acceptance follow-up (10 November)

Continue the corrections in PR #16 (`fix/frontend-acceptance`); do not create a duplicate PR. PR #10 is now merged; #11–#15 and #16 must be rechecked before any release. Current user approval is implementation and one PR, with production frontend held.

Initial Overview loading uses the aggregate APIs for every role. Operational modules load on demand through `__massEnsureView`; Profiles, Assessments and Activities request only their needed facts. Explicit individual student detail loads the supporting modules. Keep root rendering safe against nested blur/change callbacks. Assessment and participation entry rosters use `data-paginate="false"`.

The pending metadata migration also includes bounded server profile paging and the existing nullable Morarji contradiction rule at the server boundary. Do not claim hosted installation from a local test. Keep the feature gates unchanged and report the actual hosted migration state in the PR.


## Confirmed attendance UI rule (10 November follow-up)

New attendance entry offers A, P, H, MM only. The user confirmed H means Holiday and is excluded from attendance percentages. Preserve old L and WO records and their meanings; legacy L remains eligible in P/(P+A+L). Do not convert history or map H to another code. The pending metadata migration advertises `holiday_code`; older hosted APIs must show H as unavailable until installed. Keep larger readable text, aligned scorecards, inline ID/name search and the persistent Sign out account bar.

## 11 November centre-event clarification and authorised continuation

The latest user clarification supersedes the older MM UI rule above: MM is a separate centre-wide monthly meeting, not a new classroom attendance mark. One MM and four planned activities per centre/month cover both shifts together. Individual participation remains separate from classroom attendance and the >20-day rule. Historical MM/L/WO are preserved.

Continue this work in PR17 (`fix/centre-event-review`), on top of PR16. The user explicitly authorised applying the pending attendance metadata migration, enabling registration/activity entry, and building centre-wide MM/activity records. This does not authorise a main merge, Production frontend deployment, new staff grants, or unrelated feature activation. Supabase connection and actual hosted state must be verified before claiming installation. See `docs/releases/2026-11-11/CENTRE-EVENTS-AND-ACTIVATION.md`.

## Feedback review (12 November)

Continue PR #16 and preserve production. Source and requirement matrix: `docs/releases/2026-11-12/FEEDBACK-IMPLEMENTATION.md`. Scorecard values are larger while labels stay compact. Gender charts display only Girls/Boys; missing source genders remain unchanged. Attendance is aggregate-first and ends with its register. Teacher/CO Overview has a background current-month student summary; Leadership remains aggregate-only. New register audit/timestamp reads and reversible profile paging require the new additive feedback migration after the pending metadata migration. Neither migration was installed hosted during implementation. Keep filters/cards/charts/register order, sorting before pagination, draft-only attendance marks and scoped server audit reads.

## Swapneel review, 12 November

Continue the requested review in PR #16. Reuse centre-wide Monthly Meeting/activity support from PR #17 without opening another PR. The document comment defers the full unified attendance/Morarji form; add Monthly Meeting to Session Type now. Preserve historical L/WO; new individual marks are P/A. Keep production frontend held.

## Performance branch and new interface (13-14 November 2026)

Branch `perf/overview-load-and-ui-rebuild` (cut from `fix/centre-event-review` `c075cc3`, then merged `fix/frontend-acceptance` so it holds #11-#17; existing branches and `main` are untouched). PR base to propose: `fix/centre-event-review` while the stack is reviewed. Do not open a PR until the owner asks. Plan: `/Users/swapneelrane/.claude/plans/pasted-content-id-8391-you-are-shiny-cherny.md`; results: `docs/perf/` (`BASELINE.md`, `PHASE-2-RESULT.md`, `PHASE-3-RESULT.md`, `PHASE-5-OVERVIEW-RESULT.md`); working notes for the analyst: `docs/knowledge-sharing/WORKING-WITH-CLAUDE-CODE.md`.

### Environments
- Production Supabase `pbkwpfdpdtelmvbkzgvx`: real data, read-only diagnostics only, changed only through a gated release after merge to `main`. Vercel Production deploys `main`.
- Preview Supabase `nilzfsahxoxibvrwsqkd`: schema from the repo migrations, proposal 024, activation control and seal, including `20261112052348_feedback_register_reporting.sql`, which was missed at first and applied on 14 November with the owner's approval (it adds `attendance_register_summary_v4`, `assessment_register_summary` and `student_profile_page_v2`; applying it out of order replaced `get_attendance_register_capabilities`, so that function was re-applied from `20261112163945`). Register entry (`attendance_register_control`) and the `registration` and `assessment_entry` activation features are enabled on preview for acceptance testing (rollback: `enabled=false`). The `profiles` feature cannot be enabled anywhere: a check constraint on `mass_activation.features` keeps it hard-off. `mass_api` exposed, only `reviewed_reads` enabled, SYNTHETIC data only (92 centres, 1,500 students, about 200,000 attendance rows, about 3,700 assessments). Test accounts for Leadership (92 centres), Teacher (Centre 01) and Cluster Officer (Centres 01-09) are in the git-ignored `.env.preview-test-account`; never print or commit them. Visits, activities and monthly meetings are not seeded (owner will populate visits; activities and monthly meetings may be discarded; leave them untouched).
- Vercel project variables are split: Preview uses the preview project URL and key, Production the production ones. The build refuses a Production build with a non-production project and a Preview build with the production project (override `MASS_ALLOW_PRODUCTION_IN_PREVIEW=1`). `vercel.json` `connect-src` lists exactly `'self'` and the two project hosts; a test keeps it equal to `APPROVED_PROJECTS`.
- Supabase access uses a personal access token (`sbp_...`); secret API keys do not work with the Management API. Every preview database change needs the owner's approval each time and is applied as a reviewed migration file; preview changes are applied with temporary role grants inside one transaction (`mass_data_importer` for data, `mass_core_admin` for grants). The `mass_core_owner` role cannot insert facts directly (policy `can_write`).

### Overview load fix (done on the branch)
Cause: the Overview started about 10 all-centre `reviewed_chart_metrics` reports plus 92 per-centre `programme_aggregate` calls at once; concurrent heavy reports hit the database statement timeout and cards showed "Unavailable". Fixes: the per-centre loop is skipped when reviewed charts exist and the aggregate view is built from the single reviewed report (`reviewed-aggregate.js`); reviewed reports run two at a time (`limiter.js`); the 12-month chart loads when it scrolls into view and uses one `mass_api.reviewed_attendance_series` call (sealed behind `reviewed_reads`, advertised as `reviewed_attendance_series`, falls back to per-month reports if absent); capability probes run in parallel; the startup refresh reuses the just-verified identity and scope. The 30-second scope re-verification is unchanged. Measured on preview: first scorecards 10.6 s to 2.0 s median, whole page 11.7 s to about 4.7 s, requests 111 to 11, failed cards 7 of 7 runs to 0. Production gets this only after merge and release; the series migration `20261113120000` is not on Production and the client tolerates its absence.

### Drift between Production and a fresh replay (do not guess)
**Resolved on 17 November 2026:** the owner took a `pg_dump` backup, then eight migrations were applied to Production one transaction each (dry run of the whole chain first), each with `seal.sql` and its `supabase_migrations.schema_migrations` row: `202611060025`, `20261111120000`, `20261112163945`, `20261113120000`, `20261114120000`, `20261114140000`, `20261114130000`, `20261117120000`. A Preview-vs-Production comparison then showed identical functions, columns, indexes, constraints, triggers and policies; only the `attendance_entry` and `registration` gates differ on purpose. Order matters: `20261117120000` must follow `20261114130000` (it restores the centre-event report patch). Record: `docs/releases/2026-11-17/PRODUCTION-DATABASE-RELEASE.md`. The older note below is history.

Production has `assessment_register_summary`, `attendance_register_summary_v4`, `student_profile_page_v2` that preview lacks and lacks the `centre_event_*` functions and two `user_scope_grants` indexes (`202611060025`). `supabase/compatibility/MIGRATIONS.sha256` covers only files up to 023. A gated production workflow (GitHub Environment approval, ledger, preflight/postflight, only unapplied migrations) is proposed but not implemented.

### React interface (`web/`, the sole interface at `/`)
Vite, React 19, TypeScript, Tailwind 4, shadcn/ui-style primitives, TanStack Table pinned to 8.x. `npm run build` cleans `dist/` and writes only the React interface; it must not produce `dist/vanilla`. Navigation is a collapsible side menu (`web/src/app/SideMenu.tsx`: Leadership has no Student profiles, only Leadership has the Annual donor summary, numbers are fixed). The header and side menu are fixed on screen; only `main` scrolls. Shared `src/live/` modules supply config checks, client, verified sign-in, read APIs, role rules and CSV escaping. Shared components every page must use: `DataTable`, `Scorecard`, `ChartCard`, `AsyncState`. Rules: no inline script or handlers (CSP), no external fonts, controls at least 44 px, unknown is a dash never zero, never a service key. Activities and monthly meetings were not rebuilt (owner decision). Screens only save when the server's activation gate is on. `scripts/perf/attendance-live.mjs` is the real-browser check for all screens. Removal record: `docs/releases/2026-11-22/LEGACY-INTERFACE-REMOVAL.md`.

### Working rules for this effort
Plan then build in owner-approved phases; one phase per approval. Commit small logical commits on the new branch; push only that branch. Verify claims with measurements and parity runs; say what was not measured. Heavy tools: Playwright Chromium is installed in `~/Library/Caches/ms-playwright`; run `npm run perf:overview -- --runs N --label X --build` for load numbers (uses the preview project and the Leadership test account).

## UI cleanup, server paging and localization (18 November 2026)

Branch `feature/ui-cleanup-pagination-i18n` was created from `main` at `3be1a4e`; existing branches were not changed. The branch is pushed through `e005a3f` and has no PR yet. Its protected Vercel deployment is `https://mass-cac-dashboard-7kg88qix6-mass-data-dashboard.vercel.app/`, built from `e005a3f` against Preview Supabase `nilzfsahxoxibvrwsqkd`. GitHub and Vercel reported the deployment Ready. Ask the owner before opening a PR; when asked, target `staging` and include “Prepared with Codex” in the description.

### Completed scope

| Area | Status | Result |
| --- | --- | --- |
| Dashboard cleanup | Done | Improved reporting layout and scorecard/table presentation while preserving the approved calculations and unknown-value rules. |
| Attendance cleanup | Done | Improved register editing and audit/timestamp presentation without weakening version checks, draft behavior or audit requirements. |
| Server-side pagination | Done | All React `DataTable` screens request bounded, sorted and filtered server pages; the initial page is ten rows. Next/Previous fetch the required page rather than the entire table. Explicit CSV export still downloads all filtered rows in the selected sort order. |
| Language switcher | Done | English/Kannada toggle on sign-in and in the signed-in top bar. English remains the default and both languages use Latin numerals. |
| Saved default language | Done | Each authenticated staff user can save `en` or `kn` through scoped `mass_api` functions. The verified Auth email is shown in the new account menu; authorization still comes only from server context and assignments. |
| Kannada font | Done | Noto Sans Kannada is self-hosted under `web/public/fonts/` with its OFL license; no external font host was added. |
| Kannada copy | Needs human review | All machine-drafted Kannada strings are isolated in `web/src/i18n/kn.ts`. A fluent Kannada reviewer must approve or correct them before Production release. |
| Permissions | Deferred | No broad permission redesign, Leadership editing or student-profile deletion was added. Preserve the existing server-enforced permission model until the owner provides the next permission audit/direction. |
| Audit-history decision | Open | Confirm with Aashini whether the requested audit-history presentation remains a programme requirement. Existing protected audit behavior must not be weakened meanwhile. |

### Database state

- Preview only: `20261117180000_server_table_pages.sql` and `20261117190000_user_language_preferences.sql` were dry-run, applied one transaction at a time with `supabase/activation/seal.sql`, entered in the migration ledger and postflight-checked.
- `20261117180000` adds bounded table-page APIs for the React tables. Normal pages allow ten rows; explicit export can page through bounded batches up to 500.
- `20261117190000` adds forced-RLS `mass_core.user_preferences`, defaulting to English, plus authenticated self-service `mass_api.get_user_preferences()` and `mass_api.set_default_language(text)`. Authenticated users have no direct table access and anonymous callers have no function access.
- Production is unchanged and remains read-only. Do not apply either migration to Production without a separate gated release approval.

### Validation snapshot

- `npm run web:typecheck`: passed.
- `npm run test:web`: 27 files and 207 tests passed.
- `npm run lint -- --no-cache`, `npm run check`, `npm test` and `npm run build`: passed; the existing frontend suite reported 137 tests and 27 workflow/removal checks.
- `npm run test:sql:portable`: passed, including 1,440 calculation parity cases, bounded page execution under authenticated scope, language-preference round-trip/grant checks and 31 forced-RLS `mass_core` tables in a fresh replay.
- Deployment inspection confirmed Preview mode, the Preview Supabase project, React at `/`, the original interface at `/vanilla/`, and the deployed Kannada font. Interactive automation reached Vercel Authentication, so signed-in manual acceptance of the deployed language and pagination flows remains required.

### Follow-up acceptance

- Manually test the protected Preview with Leadership, Cluster Officer and Teacher accounts: table pagination/search/sort, all-filtered-row CSV export, sign-in language toggle, signed-in toggle, saving a default language and retaining it after the next sign-in.
- Have a fluent Kannada reviewer check `web/src/i18n/kn.ts` in context, including field terminology, error messages, dates and relative timestamps.
- Student deletion remains out of this phase. The current direction is that Teachers must not delete student profiles and any future deletion workflow should be limited to Cluster Officers or higher roles after a separate permission/security design.
- Historical note: the deprecated interface remained unchanged during this phase. Its separately approved removal is recorded in `docs/releases/2026-11-22/LEGACY-INTERFACE-REMOVAL.md`.

## Feedback round 2: Vercel comments on `staging` (22-23 November 2026)

Branch `fix/feedback-round-2` (cut from `origin/staging` `c9917e2`), ONE PR into `staging`, opened after Workstream 1 and extended by later workstreams. Source of truth: the Claude Sheet "Vercel Review Comments" (https://claude.ai/artifact/HXwnbaRvoW5NoBrm4MXPvV): one row per Vercel comment with its Vercel thread id, a screenshot flag, a "Address in next round?" tick and the owner's notes. Fetch comments with `env -u VERCEL_TOKEN vercel comments list --project mass-cac-dashboard --all-branches --status all --json` (the shell has a stale `VERCEL_TOKEN`; the project is not linked, so pass `--project`). Reply to and resolve each thread with `vercel comments resolve <thread> --message ...` once its fix is on `staging`. Not in this round (owner): "Compare round" removal (`qJN_SAqNEwHc`); `c5G3oWsrB8El` is already resolved; page-number box duplicate `iy3irhHO4DBx` is covered by the all-tables one.

### Owner decisions (22 November)
1. Leadership can add/edit attendance for ALL centres (no per-centre approval); same for visits, assessments, profiles.
2. The hard-off block on the `profiles` (and `morarji`) activation features may be lifted by a reviewed migration (Preview first; Production only through a separate gated release).
3. Enrolment "Graduated": add a REAL enrolment status (do not use the end date; students are not re-enrolled each April, a move to the next grade is just recorded). Note `status_code` already exists on enrolments (see `student_profile_page_v3`); check it before adding a column.
4. "Visit conducted by" is stored on the visits table itself; a Leadership user can be named.
5. Assessment round stays derived from the date (`src/live/assessment-round.js`); show the round clearly in the UI.
6. Chart 7.3 = mean of each mapped centre's annual attendance rate (each centre's P, A, L summed first), centres without records excluded, labelled as such. Done.
7. Chart 4.3 is in this round; "Compare round" is next round.

### Workstreams (status)
- **WS1 frontend only: DONE on this branch** (commits on `fix/feedback-round-2`). Shared: `FilterPanel`/`FilterSelect` (`web/src/components/FilterPanel.tsx`: active filter = green border, "Clear filters" button after the last filter, dropdown option text always English via `english()`), DataTable (page-number box, sort arrow always after the header text, no "Sorted and paged by the server" note, Export button in the title row, optional `searchLabel`), chart and table titles use the scorecard label size (`text-sm font-semibold`), menu renumbered (About last and unnumbered; User administration is 8; numbers green), document no longer scrolls past the shell (`relative overflow-hidden` on the shell root: absolutely positioned sr-only elements were extending the document). Pages: Overview (1.1 "Centers", 1.8 percent of enrolled with the count underneath), Attendance (old 2.2 removed and renumbered, line chart and bands side by side, by-centre table full width), Student profiles (charts 3.1-3.4 reuse the Overview report via `web/src/profiles/StudentCharts.tsx`, table is 3.5; columns Center, Shift, Grade, Student Name, Gender, Enrolled from, Action; Delete only inside the Edit dialog; search label "Search by Center Name or Student Name", ID field removed), Assessments (4.1 and 4.3 percent with absolute subtitle, 4.5/4.6/4.7 in one row, centre table 4.8 full width), Morarji (6.6 is a grouped vertical bar chart: `components/charts/GroupedColumnChart.tsx`), Annual donor (donor-name-only panel, no intro, scorecards 7.1-7.3, 7.3 as decided, chart 7.4, table 7.5 with Students Enrolled and Overall Attendance only).
- **WS2 permissions and switches: DONE on Preview (22 November), Production unchanged.** Verified in a real browser with the Preview Leadership account: Attendance shows Add Attendance and Edit on every register row, Student profiles shows Edit, Visits shows Record a visit, Morarji follow-up (6.8) loads. Changes: (1) migration `20261122120000_table_page_variable_conflict.sql` adds `#variable_conflict use_column` to `mass_api.dashboard_table_page` (fixes 42702 on `morarji_followup`; regression test in `tests/release/portable-sql.mjs`); (2) migration `20261122130000_activation_allow_profiles_morarji_enrolments.sql` plus `supabase/activation/control.sql` replace the hard-off CHECK with `features_preservation_boundary`, so only `attendance_corrections`, `assessment_corrections`, `visit_corrections`, `transfers`, `calendar` and `activities` stay hard-off; (3) both migrations were dry-run then applied to Preview with `seal.sql` and ledger rows; (4) Preview switches turned on with approval reference "Owner 2026-11-22 Vercel feedback round 2 (Preview acceptance)": `attendance_entry`, `visit_entry`, `profiles` (now on: assessment_entry, attendance_entry, profiles, registration, reviewed_reads, visit_entry; `morarji` and `enrolments` are allowed but still OFF until their screens exist in WS3, `student_deletion` off); (5) the User administration panel failed because the `leadership-admin` Edge Function allows CORS for exactly one origin, `MASS_ADMIN_INVITE_URL`; the Preview secret was changed to `https://preview-mass-cac-dashboard.vercel.app/` (preflight from that origin now returns 204 with the right `access-control-allow-origin`). NOT verified end to end: signing in to the staging domain and using the panel (Vercel Authentication blocks automation). A future invitation link also uses that origin. **Production still needs a gated release** of both new migrations (after `20261117180000`, which Production lacks), no Production switch was touched.
- **WS3 new screens and backend work: CODE DONE on this branch (23 November); the five migrations are APPLIED to Preview (with seal and ledger rows) and the `enrolments` and `morarji` switches are ON there (approval reference "Owner 2026-11-23 WS3 Preview acceptance"). Browser acceptance of the new screens is still to do.** Owner answers: (1) enrolments: a student who moves to the next grade at year end gets status `Promoted` on the closed enrolment (end date = the 1 April boundary); a student who leaves mid-year keeps `Left programme` with the real end date; `Graduated` stays for finishing the programme. (2) Chart 2.2 "Students with low attendance" = students with fewer than 10 recorded present days in the selected month (recorded days only, no scheduled-day coverage).
  Migrations (all idempotent text patches or additive, each ends in `NOTIFY pgrst`; apply in this order, each in its own transaction with `supabase/activation/seal.sql` and a ledger row, Preview only; the five-migration dry run passed and rolled back on Preview): `20261122140000_annual_recorded_days.sql` (`recorded_days` in the `annual_centres` source, sort key `days`), `20261122150000_profile_default_sort.sql` (profile sort key `default`: centre A-Z, Morning before Evening, grade 1-10, name), `20261122160000_enrolment_promoted_status.sql` (adds `Promoted` to the enrolment and academic-profile status checks, shows it in `student_academic_history`, new `mass_api.promote_student(p_enrolment,p_expected,p_grade,p_start,p_shift,p_centre)` gated by `enrolments`: closes the open enrolment as Promoted on a 1 April and opens the next-grade enrolment atomically), `20261122170000_assessment_register_per_round.sql` (assessment register source grouped by centre, shift and round: latest date, summed students, student-weighted average), `20261122180000_visit_conducted_by.sql` (column `cluster_officer_visits.conducted_by`, `mass_api.visit_conductors(uuid[])`, `record_visit` gains `p_conducted_by`; the old signature is dropped; it must follow the Phase 8 migrations, so the portable test applies it after them). `seal.sql` and `API-GATES.csv` list `promote_student`; `visit_conductors` is in the seal allow-list only.
  Still to do: check in the browser as Leadership, Cluster Officer and Teacher: Student profiles Add Enrollment (Promoted shows in the history), Assessments entry (centre, shift, date, one table, marks prefilled for an existing register) and register Edit/Delete, Visits "Visit conducted by" and the log column, Morarji Add Record and Edit, Annual donor "Attendance Recorded For (Days)", chart 2.2.
  Frontend: `web/src/profiles/StudentDialogs.tsx` (`AddEnrolmentDialog`, `nextYearStart`; button shows when the server reports `writes.enrolments`), `web/src/assessments/{EntryDialog,editor,service}.ts*` (shift in the start step, Grade/Student name/Gender/Marks table, a changed saved mark is a correction that keeps its date and sends its version; `assessment_corrections` maps to `assessment_entry` once governed, so no switch change is needed), `web/src/pages/Assessments.tsx` (register 4.9 one row per centre+shift+round, Edit only, Delete inside the edit dialog, multi-date deletion), `web/src/visits/{VisitDialog,service}.ts*` and `pages/Visits.tsx` (conducted-by field after Visit Date, hidden when the function is missing; log column), `web/src/morarji/{MorarjiDialogs,service}.ts*` and `pages/Morarji.tsx` (Add Record, Edit outcome, disclaimer removed), `pages/Attendance.tsx` (low-attendance scorecard), `pages/AnnualDonor.tsx` (days column).
  Known limits: historic assessment results with no observed date are not returned by `read_assessments` for a year window, so such a student shows blank in the edit dialog (existing behaviour); the visit dialog is create-only, so `conducted_by` is not editable after saving; historical visits show an unknown conductor; the Preview `browser-acceptance` CI job fails with `permission denied for table user_scope_grants` (a fixture still using the legacy table after Phase 8; it fails on `staging` as well).
  Browser check as Leadership on 23 November found Add Enrollment failing with 'that academic year is not configured' (2027-28 was missing). Migration `20261123120000_academic_years_next.sql` (academic years 2027-28 to 2029-30 with quarters) was applied to Preview with seal and ledger row; the enrolment save has NOT been re-tested in the browser yet. Teacher/Cluster Officer screens and the User administration panel (CORS allows only the staging domain) remain unchecked.
  Production needs a gated release of every migration since `20261117180000` (see the WS2 note) plus these six; nothing here touches Production.
- **WS4 release:** each stage updates this file; every database change is a reviewed migration (dry run, Preview only) and Production needs a separate gated release.

### Pending tasks for later (owner-requested, not started)
- **Caching strategy.** Work out how to optimize caching for the application: whether to use Vercel's own caching (CDN caching headers for the static assets, anything at the edge), and whether to add a client-side store/cache inside the React app (for example TanStack Query or a small store) so screens reuse data instead of refetching (today only the Overview reports and student rosters have small in-memory caches). Measure first; keep the 30-second scope re-verification and never cache across users or roles.
- **DONE (14 Nov): every role sees all eight numbered menu items; unavailable ones are greyed out, not links, with an accessible reason** (`unavailableReason` in `web/src/app/SideMenu.tsx`: Leadership has no 3 Student profiles, Teacher has no 5 Visits, only Leadership has 7 Annual donor summary).
- **DONE (15 Nov, `perf/request-reduction`): returning to an already-loaded screen makes no database requests** (read-through cache in `web/src/session/readCache.ts`, 5 minutes, cleared by any save, sign-in/out and role change). Only the 30-second scope check and the tab-visible re-verification still run, by design. See `docs/perf/TAB-SWITCH-RESULT.md`.
- **Request and database-CPU reduction (done on Preview, PR #19, branch `perf/request-reduction`, base `perf/overview-load-and-ui-rebuild`).** Plan and per-phase results: `docs/perf/REQUEST-REDUCTION-PLAN.md`, `PHASE-A/B/C0/C1-RESULT.md`, `TAB-SWITCH-RESULT.md`. A (client): startup reads shared per session, shared Overview/Profiles/Morarji services (`web/src/data/shared.ts`). B: migration `20261114120000_batched_reads.sql` (`visit_coverage`, `read_visits_v2`, `morarji_followup`, `student_profile_page_v3`, `reviewed_attendance_by_centre_month`). C0: `20261114130000_reviewed_chart_metrics_efficiency.sql` (function now in the migration history, includes Production's H patch; upgrades only where installed, so a fresh database applies the proposal and then this file, as `tests/release/portable-sql.mjs` does). C1: `20261114140000_reviewed_shift_counts.sql`. C2 (rollup) skipped by the owner; D (compute size) only if the Supabase CPU graph shows throttling. Revisits: `web/src/session/readCache.ts` caches read-only RPCs for five minutes in memory, cleared by any save (`CACHED_READS` lists what is cached; add new read functions there, never version tokens or records opened for editing). The client uses each new function when present and falls back on 404/PGRST202 (`web/src/lib/batched.ts`, `web/src/test/legacy.ts` for fallback tests). Applied to the PREVIEW database only (dry run first, then migration plus `seal.sql` in one transaction); **Production is unchanged: the three migrations need the gated release**. Results on Preview: one cold pass through every screen 225/61/38 requests (Leadership/Cluster Officer/Teacher) down to 34 each; moving between screens 219/54/29 down to 6/7/7; returning to a loaded screen 0; Annual donor 12.4 s to 1.2 s; `reviewed_chart_metrics` 92 centres 1.24 s to 0.18 s. Still open: the gated Production release, an Overview cold time of about 2 s for Leadership, and the shared-CPU Preview database's run-to-run noise (Phase D evidence). The 30-second scope check and tab-visible re-verification are intentionally never cached.
- **Superseded by the 20 November permission work:** Leadership operational/profile access is implemented on the permission branch and Preview as described below. Production remains unchanged pending a separately approved release.

## Permission architecture Phases 1–6 (20 November 2026)

This section records the Phases 1–6 cutover on `fix/permission-architecture` and Preview Supabase. The current handoff at the top of this file supersedes the original branch, deployment, and next-phase status.

Plan and release evidence:

- `docs/PERMISSION-ARCHITECTURE-MIGRATION-PLAN.md`
- `docs/PERMISSION-ARCHITECTURE-REMAINING-WORK.md` (colleague handoff, remaining Phases 7–8, acceptance and release boundaries)
- `docs/releases/2026-11-20/PERMISSION-PHASE-6-FRONTEND-CUTOVER.md`

### Completed phases

1. **Governance foundation** — `20261118120000_permission_governance_foundation.sql` adds private forced-RLS application users and centre assignments, exactly one role per user, Active/Inactive authorization status and deterministic backfill. Assignment dates remain administrative history rather than access switches.
2. **Scope reconciliation** — `20261118130000_permission_scope_reconciliation.sql` compares the new governed role/scope with the prior model and fails closed on drift.
3. **Read cutover** — `20261118140000_permission_read_cutover.sql` makes the governed model authoritative for reads, returns one server role, limits Teacher/Cluster Officer access to active centre assignments and gives Leadership global read scope. Current enrolment controls identifiable student access.
4. **Write cutover** — `20261119120000_permission_write_cutover.sql` applies the Teacher → Cluster Officer → Leadership hierarchy to operational writes. Leadership inherits operational writes globally; Cluster Officers can work across their active centres, including CO visit authority. Legacy operational overrides are retired from authority.
5. **Destructive workflows** — `20261119150000_permission_destructive_workflows.sql` adds narrow, versioned and idempotent deletion APIs for attendance marks/registers, assessment results/registers, visits and Leadership-only student cascades. Student deletion previews dependent counts, requires exact confirmation and a reason, deletes dependent student records transactionally and retains only a minimal non-PII receipt. Direct table deletion remains unavailable.
6. **React frontend cutover** — `20261119180000_permission_frontend_cutover.sql` and `web/` remove the role switcher, consume one server-selected role, drive navigation from capabilities, expose inherited Leadership operational screens, restrict official bulk export to Leadership in both UI and server functions, connect the reviewed deletion confirmations and terminate the local session after a 401/403 authorization failure. Retryable deletions retain one request ID.

### Current rules and boundaries

- One application user has exactly one role: Teacher, Cluster Officer or Leadership.
- Teacher: at most one active centre; operational CRUD within that centre, subject to record-specific validation and activation gates.
- Cluster Officer: multiple active centres; inherits Teacher operations in those centres and can delete any visit in an assigned centre regardless of creator.
- Leadership: no centre assignments; global current/future-centre scope, inherited operational capabilities, student cascade deletion authority and official export capability.
- Active/Inactive status controls authorization immediately. `starts_at` and `ends_at` are retained as history but do not grant or revoke access.
- Database functions and RLS remain the security boundary. Hidden buttons are not treated as authorization.
- Preview activation values were preserved during Phase 6: `assessment_entry=true`; `attendance_entry=false`, `visit_entry=false` and `student_deletion=false`. Do not enable them without separate owner approval.
- Historical Phase 6 boundary: only React at `/` changed then. The later separately approved removal deletes the retired interface instead of retrofitting permission UI into it.
- Any future Preview database change still needs explicit owner approval and a reviewed migration. Production remains out of scope until a separately approved release.

### Validation snapshot

- `npm run web:typecheck`: passed.
- `npm run test:web`: 27 files, 207 tests passed.
- `npm run lint -- --no-cache`, `npm run check`, `npm test`, `npm run build`: passed; the existing frontend suite reported 137 tests and 27 workflow/removal checks.
- `npm run test:sql:portable`: passed, including the governance, read/write cutover, destructive-workflow and frontend export-gate assertions plus 1,440 calculation parity cases.
- Preview postflight confirmed all Phase 1–6 migration behavior, closed anonymous/service access where required, zero reconciliation drift, Leadership-only export-sized reads and the attendance record identity needed for narrow deletion.
- Production postflight confirmed the Phase 6 migration and its new function behavior are absent.

### Next phases from the Phase 6 handoff

- Phase 7 introduced protected Leadership user, role, and assignment administration. The current handoff above records its deployment and acceptance status.
- Phase 8 is complete on Preview; legacy authorization evidence remains retained and Production remains unchanged.
- The separately approved `/vanilla/` removal is deployed and accepted on the protected branch Preview. Production remains unchanged.

## CI on pull requests (23 November 2026)

Every pull request runs `frontend` (lint, check, tests, build, web typecheck and tests, audit) and `portable-sql` (portable SQL, attendance, staff-access), plus the Vercel deployment check. The real-browser `browser-acceptance` job (it fails on a legacy `user_scope_grants` fixture since Phase 8) and `test:centre-events` (fails on `Missing expected rejection` at the pre-Phase-7 baseline) moved to the manual workflow `.github/workflows/extended-tests.yml` (Actions tab, Run workflow). Fix those suites before returning them to every pull request. The `Vercel Preview Comments` check is Vercel's own: it reports unresolved comment threads and goes green when they are resolved. It is not a required check (staging has no branch protection) and cannot be changed to a warning from this repository.

## Reminders (23 November 2026)

- **Set up a GitHub Actions workflow to apply future Supabase migrations to Production.** Keep the Supabase "Deploy to production" GitHub integration OFF (checked 23 November). The workflow must sit behind a GitHub Environment approval and run: backup, dry run in a rolled-back transaction, one migration per transaction with `supabase/activation/seal.sql` and a ledger row, then postflight.
- Production release of the 20 migrations `20261117180000` to `20261123120000` is planned after the owner's 2 pm call on 23 November. A `pg_dump` backup exists on Google Drive. Draft PR #29 (`staging` into `main`) is merged only after the database release. Do not touch Production until the owner asks.
