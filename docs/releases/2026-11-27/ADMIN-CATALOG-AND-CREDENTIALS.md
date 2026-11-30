# Admin catalogue, credentials and Morarji membership

Branch `feature/admin-morarji-ui`. Intended pull request base `staging`. Implementation commit `7ac7880`. The database migrations, Edge Function and React frontend are deployed on the branch Preview.

## Migration order

1. `20261127120000_admin_catalog.sql` adds centre, donor and academic-year status, initializes one active April–March year, and backfills year-specific donor assignments from imported centre associations. It records versioned catalogue operations in the Leadership administration journal. Centre deactivation ends governed staff assignments in the same transaction.
2. `20261127121000_admin_credentials.sql` adds display names and reserves, completes and records direct provisioning and credential changes through the existing trusted bridge. The Edge Function uses confirmed Auth Admin creation without email delivery. A password reset revokes application sessions before calling Auth, blocks new admissions while pending, and permits fresh sessions after completion. Pending changes can be resumed without storing passwords. Existing invite-link activation remains available.
3. `20261127122000_morarji_academic_year_membership.sql` validates the cohort-to-year mapping and child/year uniqueness before conversion. It retains membership IDs, outcomes, version tokens and audit evidence. It removes the cohort table and the school column and rewrites the live outcomes table without the deleted values.

Apply each migration in its own reviewed transaction and run the activation seal before its commit. Use the branch's Edge Function and React frontend with the new schema. The Admin UI includes localized user, centre, donor and year tabs with version-checked changes. Annual donor reports use the selected year's assignment. Inactive years remain reportable, and existing records can still be corrected under the existing authorization and activation gates.

## Verification and rollback

The read-only Preview check on 27 November found one configured current academic year, zero cohorts without a year, and zero duplicate Morarji memberships by child and year. It used the Preview project `nilzfsahxoxibvrwsqkd`. The approved transaction rehearsal passed and rolled back. A read-only postflight matched the preflight ledger, schema, feature gates and retained record counts.

The owner subsequently approved installation on Preview Supabase `nilzfsahxoxibvrwsqkd`. All three migrations committed in order, each with the activation seal and its canonical ledger entry in the same transaction. Postflight verified one active academic year, complete donor backfill, all 150 Morarji memberships and 150 outcomes with matching retained values, and the existing governed staff accounts, assignments and feature gates. The cohort table and live school-name column are absent. The ledger has 21 entries and stores the exact reviewed migration and seal text for all three versions.

The owner separately approved deployment of `leadership-admin` from `7ac7880` on Preview. Version 4 is active. The allowed Preview origin received HTTP 204, the unsigned catalogue request received HTTP 401, and an unrelated origin received HTTP 403. Managed Auth lifecycle and signed-in three-role Preview checks are pending.

On 30 November, the owner approved publishing the reviewed source through the GitHub app. Remote commit `67e5c1e` has the exact tree of local commit `7ac7880` and the same parent. Vercel reported Ready and the protected [branch Preview](https://mass-cac-dashboard-fsc8r0kmi-mass-data-dashboard.vercel.app/) returned HTTP 200 for the app and release metadata. The metadata identifies the exact remote commit and Preview Supabase. The deployed origin passed the Edge Function preflight. Build metadata flagged `vercel.json` as modified during the build. The served Content Security Policy matched the reviewed Preview policy.

The portable suite rehearses collision rejection, data conversion, inactive-year write and correction behavior, role and assignment boundaries, credential request replay and reset session admission. Local code checks cover the React UI, caller payloads and the Edge Function's TypeScript. Docker-backed suites require a local Docker runtime. The multi-role attendance browser fixture currently stops at its existing legacy `user_scope_grants` permission failure.

A failed migration transaction rolls back its schema and data changes. After commit, recovery of the removed school values or original cohort identity requires a pre-migration backup. Restoring the previous Morarji APIs requires schema recovery. Completed Auth password changes and session revocations require separate account recovery.
