# IDS usage and data activity ledger

## Scope and current state

Branch: `codex/user-activity-ledger`, based on staging `761f5ed`.
The owner requested implementation after choosing daily active accounts, including read-only viewers, with reports in PostHog and IDS. Access/sharing was explicitly deferred. IST is the implementation assumption for daily boundaries. The precise Thursday deployment cutoff remains unconfirmed.

This is a local implementation. No PR, push, hosted deployment, hosted database mutation, Auth change or gate change is claimed. Main, Production and held assessment rows are untouched. The owner does not yet have a PostHog project. Tracking is disabled by default and configuration rejects enabling it against Production.

## Resulting behavior

- Identify verified staff by stable Auth UUID. The same account is one daily account across devices, browsers and sections. Shared accounts cannot distinguish individual people; different accounts for the same person remain separate.
- Record meaningful section use while visible, including reading. Background refresh and an idle tab do not generate daily activity. The first use of a section each IST day is stored once per account; the server supplies identity and time. Browser delivery is a best-effort usage signal, not proof that data was changed.
- PostHog receives explicit section-use and acknowledged-save events. Its account identity resets at sign-out/account change. No automatic clicks/form capture, session recording, surveys or feature flag fetching. A small in-memory startup queue is cleared on account change.
- Only allowlisted section/action/role metadata is sent. Request IDs are used locally for retry deduplication but are not exported. Student data, form values, names, emails, URL/referrer/title and raw RPC arguments are excluded. The SDK uses the no-external-scripts entry point. CSP adds only the exact US/EU ingestion hosts to `connect-src`; scripts remain restricted.
- IDS Administration has an Activity ledger tab, shown only after server capability approval. Its viewer allowlist starts empty. This is a temporary fail-closed implementation boundary while access is undecided, not adoption of the rejected Leadership-only access proposal. Public/shared links and non-Leadership access are not implemented or enabled.
- The ledger shows one selected IST day, distinct active accounts, account UUID, section, whether used, audited row additions and row edits. Data is fetched only when this tab opens, with 50-row paging and a bounded 31-day server limit. Nothing is added to Overview's reporting queries.

## Counting limits

Usage starts when enabled; past viewing cannot be reconstructed. Audit-based change totals have their own historical coverage and do not establish past daily activity. They count database rows changed, not unique students or logical Save actions. One registration may create child/profile/enrolment rows. Combined-shift attendance can affect many records in one save. Acknowledged-save analytics is not a replacement for immutable database audit or an exact cross-device business-action ledger.

Audit coverage includes profiles/enrolments, assessment results, attendance records, visits, Morarji memberships/outcomes and centre record changes where the existing audit contains a staff actor. Batch-linked imports and actorless events are excluded. This does not prove that every unbatched actor-attributed historical event was a manual entry. Deletions and staff/donor administration action histories are outside this first row-change view and must not be presented as covered. Analytics loss or blocking must never cause sign-out, failed saves, draft loss or zero-valued error reports.

## Database preparation

Pending, **not applied**: `20261224113000_ids_activity_ledger.sql`.

- Adds two forced-RLS private tables: daily usage and approved ledger viewers. Browsers have no direct table grants.
- Adds three authenticated APIs, with current staff/session checks, bounded inputs and a separate viewer check for the read report. No account/role can grant itself ledger access.
- Reads selected existing audit metadata, returning only bounded grouped totals. No student values, raw audit JSON or email addresses are returned.
- Activation seal classifies the three APIs; the API gate record describes their boundaries. Existing programme gates are preserved.
- The rollback revokes collection/report execution and hides the tab, preserving collected evidence. Re-enabling after rollback requires a separately reviewed permission restoration; do not replay the installed migration.

Before hosted installation: review the migration, transaction/seal/canonical-ledger payload, retention and sharing decisions; obtain separate Preview approval; dry-run and postflight the actual Preview state. Never replay an installed migration or use this approval for Production.

## Setup still needed

1. Create a MASS-owned PostHog project and choose US/EU hosting. Configure its public project token and exact ingestion host only for the branch Preview. Never put a personal API key in browser configuration.
   Set the PostHog report timezone to IST and chart unique identified accounts for `ids_section_used` by day. Do not count all SDK events or sum daily counts to claim unique people over a longer period. Keep future Production analytics in a separate project from synthetic Preview activity.
2. Separately approve and apply the reviewed Preview migration with the activation seal and canonical ledger entry atomically.
3. Set `MASS_IDS_USAGE_ENABLED=1` on the approved Preview only after database support is present. Optional PostHog variables are `MASS_POSTHOG_PROJECT_TOKEN` and `MASS_POSTHOG_HOST`.
4. Decide viewer access before granting any account access or building shared links. The current allowlist intentionally contains no rows. Agree retention before collecting live staff telemetry.
5. Run hosted synthetic acceptance: all three roles, one account on two devices, a second account, next-day interaction, save success/failure/retry, shared-login explanation, sign-out/account switch, analytics blocked, and Overview performance comparison. Use the synthetic environment, not Production data.

## Validation

Passed locally on Node 24.18.0:

- Lint, static checks, web typecheck and React production build.
- Frontend tests: 129/129.
- React tests: 323/323 in the final complete run (`--pool=vmThreads --maxWorkers=2`). The JSON report is kept in ignored `perf-results/activity-react.json`.
- Portable PostgreSQL suite, including the existing calculation/role/security cases and new transactional installation, all-three-role usage, server deduplication, default sharing denial, forced RLS/direct-grant denial, bounded reads, audited additions/edits, limited output fields, inactive-account denial and unchanged programme gates.
- npm audit at the high threshold: zero high/critical; three moderate findings.
- `git diff --check`.

React and database evidence are synthetic. No live PostHog event receipt, two-real-device run or protected Preview acceptance is claimed until project setup and separately approved database installation are complete. The build retains the existing large-chunk warning.

Earlier concurrent React runs encountered timing failures during SQL replay. An intermediate run also loaded the old analytics filter while its test expectation was being updated; the final complete run above passed on the settled source. Python activation/provider rehearsal is unavailable on this machine (the `py` launcher reports no installed Python); the portable PostgreSQL suite exercises the activation seal directly. Do not report that as the full Python/provider gate passing. Docker/managed-Auth/browser suites were not run for this local implementation.

## Approved Preview installation (24 December 2026)

The owner explicitly approved the migration, PostHog configuration and feature branch deployment, with sharing disabled and Production untouched. Preview project nilzfsahxoxibvrwsqkd was healthy and the migration was absent. A complete dry run (migration, activation seal and canonical ledger insert) passed and rolled back at ledger count 31. The permanent transaction then committed canonical version 20261224113000, name ids_activity_ledger, with exact source and seal statements; ledger count is 32. Source MD5 f840f12890bb0dfc9faba309e35c1e80 and seal MD5 2ff60c7f708472e491585ad3a7e184e0 match local reviewed SQL.

Both new relations enforce forced RLS. Anonymous API execution and direct authenticated table privileges are absent. The viewer allowlist has zero entries. Before/after hashes for children, enrolments, assessment results, attendance records, staff accounts and programme gates are unchanged. No programme record was changed by installation.

PostHog US ingestion configuration is intended for Vercel Preview branch codex/user-activity-ledger only. The first environment write was rejected because the branch had not yet been pushed; no variables were created by that request. Publish the branch, then configure its Preview variables. No project token is stored in Git. Deployment and live verification results follow separately. Production alias still identifies deployment dpl_3o26jfH8h7cvC6bfQ8KR8V1K7gTk at main 4c4c2ef; no Production mutation was requested or performed.

## Protected feature Preview acceptance

Functional commit: 2fa39ea0d05cade5c8d214643c736c296b63fdee. Ready deployment: dpl_45Dn1HQiQBXYsREeqxJitMcWbWde at https://mass-cac-dashboard-6zuyvxazv-mass-data-dashboard.vercel.app/. Its release.json identifies the exact clean commit, deployment environment preview, and Supabase nilzfsahxoxibvrwsqkd. The earlier automatic deployment preceded environment setup; the accepted deployment was created after all three branch-specific variables were installed. Vercel's deployment API uses an omitted target for Preview, verified as target null plus release environment preview.

PostHog project 842027 uses US Cloud. All three environment variables were read back with target preview and gitBranch codex/user-activity-ledger. No Production, staging-wide or development variable was changed.

Fresh synthetic Leadership, Cluster Officer and Teacher sessions loaded Overview and Attendance and produced successful record_ids_usage responses and HTTP 200 acknowledgements from PostHog ingestion. Leadership Administration retained its existing tabs and did not expose Activity ledger. A separate fresh browser context for the same Leadership account also passed. Across these four contexts, Preview has three distinct daily accounts, seven account/day/section usage rows, zero duplicate keys and zero approved ledger viewers. These are browser-context tests, not physical phone/laptop tests. No public ledger link was created and Deployment Protection remains enabled.

PostHog correctly suppresses automated browsers by default, including navigator.webdriver. Initial headless tests therefore generated no analytics requests. For final synthetic acceptance only, each test runtime used the SDK's opt_out_useragent_filter option; deployed configuration retains normal bot filtering. The real SDK initialization regression test is also included. HTTP 200 confirms ingestion acknowledgement; a PostHog dashboard/query reconciliation is not claimed. No live programme Save/correction/deletion was performed or tested in this pass.

All four contexts had zero captured page errors and zero Production requests. The harness blocked programme writes and Production Supabase. Six captured data/staff/gate hashes remain identical after acceptance. Security advisors reported the general authenticated SECURITY DEFINER warning, including these three intentionally exposed guarded RPCs, plus leaked-password protection disabled. The new APIs retain active-staff checks, fixed search paths, private forced-RLS tables and an explicit viewer allowlist; anonymous execution/direct browser table grants are absent. Auth settings were not changed. This is not a zero-advisory claim. Main/staging remote heads remain 4c4c2ef / 761f5ed, and the public Production alias remains dpl_3o26jfH8h7cvC6bfQ8KR8V1K7gTk. No PR or merge was performed. GitHub Actions currently reports no branch run; local checks and Vercel readiness are the available evidence.

Access/sharing and retention choices remain open before broader/live rollout. Preview usage now intentionally contains the approved synthetic test signals. Production remains unconfigured for this feature.

Final follow-up validation passed 324/324 React tests, including the real SDK startup test, plus web typecheck and diff checks. This follow-up adds only release/handover evidence and that test; functional acceptance remains scoped to 2fa39ea above.

## Automatic Preview audit export and live PostHog table

The owner approved replacing the manually verified PostHog snapshot with automatic audit syncing, keeping it on Preview with sharing disabled and Production untouched. This section supersedes the earlier pending dashboard reconciliation and no-programme-save statements for the subsequent acceptance described here.

The earlier signed-in synthetic saves passed for Teacher, Leadership and Cluster Officer on protected feature Preview at `374f4e5965087217c22520ef3add1f19267fd4d6`. Teacher created a five-mark attendance register for Synthetic Centre 01/Morning/24 December. Leadership and CO each corrected one mark and restored it, reopening the saved register to verify persistence. PostHog received five save confirmations (1/2/2) while daily active accounts stayed three across repeated browser contexts. These are browser-context tests, not a physical phone/laptop test. Their source audit contains five row INSERTs and four UPDATEs; two edits can refer to one row changed and restored. No additional programme write was needed to connect the export.

### Installed backend and boundaries

- Canonical migration `20261224111059_ids_audit_posthog_sync.sql` adds private forced-RLS config/outbox tables and internal, non-browser functions. The CLI generated this timestamp before the earlier ledger migration's future timestamp; the new source does not depend on the ledger objects. No applied history was reordered or replayed.
- Operator activation `supabase/activation/ids-audit-posthog-preview.sql` enables pg_net 0.20.4 and pg_cron 1.6.4, restricts their new schemas from browser/service roles, grants the private owner only the network helpers/queue privileges required by the installed invoker implementation, and schedules `mass-ids-audit-preview` every minute. Empty or disabled configuration returns without exporting. Activation is Preview only; it is not part of an automatic Production rollout.
- The first actual HTTP 200 reply was `{"status":"Ok"}`, whereas the initial acceptance check recognized only the older numeric status. The worker retained the rows pending, and collection was paused during an append-only compatibility fix. `20261224112020_ids_audit_posthog_acknowledgement.sql` accepts valid JSON with explicit numeric `1` or current string `Ok`; malformed or negative replies remain pending. The installed original migration was not edited. Both migrations were independently dry-run and rolled back before permanent sealed transactions with their canonical ledger entries. Ledger count advanced 32 to 33 to 34.
- The cron job reads committed actor-attributed INSERT/UPDATE audit records from 24 December 2026 IST onward, excluding batch-linked and actorless records. It enqueues up to 500 new metadata records and sends at most 100 in one tick. A transaction advisory lock serializes workers. A durable outbox survives pg_net's unlogged queue/response loss, and failed or uncertain delivery backs off with stable keys. No trigger or network request is added to staff Save transactions.
- Each `ids_audited_row_change` event contains the existing stable account UUID, recorded staff display name when available, section, operation, Preview/source labels and an opaque audit key. Its timestamp is the original audit time. Student IDs, record IDs, values, scores, marks, emails, raw audit JSON and request arguments are excluded. The existing public Preview ingestion token is held only in the private config; no token is in Git. No database credentials or new database reader were shared with PostHog.
- Counts cover profiles/enrolments, assessment results, attendance, visits, Morarji and centre records where the existing audit identifies a staff actor. A registration can change multiple database rows. Counts are audit row actions, not unique students or distinct edited rows. Batch-linked imports, actorless changes, deletions and staff/donor administration histories remain excluded. Unbatched actor-attributed history is not proof of manual entry. Supabase's immutable audit remains authoritative; PostHog is the reporting copy.

### Provenance and acceptance

Hosted stored statement strings contain one extra trailing LF from PowerShell output capture. Raw source MD5s are `af725bd3ea0967bcc21160d966a927a7` and `309e079d09219a36fd5416b609bdbd99`; raw seal MD5 is `c3d310227ca61b3aff9d1476aca328b2`. Normalizing only terminal LF characters to exactly one LF matches the reviewed local files: source `e60ca73c7d9b16dc53721dfae64151ac` / `59eb1efda048988f6e273565ab6aa055`, activation `b74c7272fec2eaab2b65b9ae35b69355`, seal `2ff60c7f708472e491585ad3a7e184e0`. No SQL-content discrepancy exists. Preserve the raw ledger provenance; do not rewrite it to remove formatting.

Private dashboard [MASS IDS Preview Activity](https://us.posthog.com/project/842027/dashboard/2553455), project 842027, now uses live insight `G7IXtq7n` / 15931348 at existing tile 18172098. The native SQL table groups IST day/account/view and deduplicates audit keys before counting. Known synthetic accounts have friendly role labels. Other accounts use recorded staff names, with the stable account column retained. The former snapshot note was replaced with source, cadence and coverage guidance. The query is preserved in `IDS-AUDIT-TABLE.hogql.sql`; keep its date filters and deduplication when editing.

PostHog reconciliation found 18 received events from two deliveries but exactly nine unique audit keys: Teacher Attendance +5/0, Leadership 0/+2 and CO 0/+2. The live table rendered these same three rows. All nine outbox entries are delivered after two attempts, pending is zero, and automatic cron runs succeeded at 25 December 2026 04:31, 04:32 and 04:33 UTC. Public sharing was verified off in the UI and the IDS viewer allowlist still contains zero entries. Browser auto-refresh was enabled at 15 minutes, the shortest offered interval; this is separate from minute-by-minute ingestion. Use Refresh when a fresh result is needed, and allow for ingestion/cache delay.

Before/after fingerprints are unchanged: children `15b9f23cdbb1f79ca77e683c4e49346b`, attendance `2f3b45354269a2dc72cb5faf632c5587`, assessments `aab459dabc42c71b409d1fd72280c3a5`, staff `a90bba1f73255666fde1ec06c1c8d282`, gates `95d2c631cc0b861086b5a3d3664d782b`. No hosted programme or held assessment row was changed by this sync rollout. Main remains `4c4c2ef606601391398cb5f7f501abbdc20b682b`, staging `761f5ed32093eb7c864f9467438dac4428ee4702`; no merge or Production change was made.

Validation passed: lint, static checks, 129 frontend tests and the complete portable PostgreSQL suite, including three-role export metadata, private access, source isolation, acknowledgement compatibility, retry/stable-key behavior, transactional migration rollback, forced RLS, disabled-sharing and preserved gates. No React/frontend behavior changed, so the earlier 324-test React result is not claimed as a fresh run. Actual pg_net permissions were exercised inside a rolled-back Preview transaction before activation. Security advisors still report 84 intentionally exposed authenticated SECURITY DEFINER API functions and the existing disabled leaked-password protection warning; the three new private helpers are not executable by anon/authenticated/service_role. Auth configuration was not changed.

Rollback pauses config and unschedules only `mass-ids-audit-preview` using either new rollback file, retaining audit/outbox evidence and the acknowledgement fix. Do not drop extensions, clear programme history, replay installed migrations, broaden ledger viewers or configure Production as part of rollback. A future Production rollout needs its own explicit approval and separate PostHog project/configuration.
