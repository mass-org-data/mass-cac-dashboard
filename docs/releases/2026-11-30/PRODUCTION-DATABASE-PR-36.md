# PR #36 Production database release

The owner authorized applying the six reviewed migrations to Production Supabase `pbkwpfdpdtelmvbkzgvx` on 30 November 2026 and confirmed a Production backup was already taken. The approved source was staging commit `16a3cc98747b45c2dc6bc4f91b4b1b8c940542ac`. The owner waived backup restoration rehearsal and requested the database be released before merging the frontend. [PR #36](https://github.com/mass-org-data/mass-cac-dashboard/pull/36)

## Changes applied

1. `20261124144856_vercel_feedback_sessions_profiles_reporting.sql`
2. `20261125120000_attendance_session_register_reconciliation.sql`
3. `20261127120000_admin_catalog.sql`
4. `20261127121000_admin_credentials.sql`
5. `20261127122000_morarji_academic_year_membership.sql`
6. `20261130110000_morarji_grade_five_roster.sql`

The full chain and activation seals passed a rollback-only transaction. A separate baseline read confirmed the rollback. Each migration then committed in order in its own transaction with the activation seal and its canonical ledger entry. The ledger increased from 64 to 70 entries. The six new rows matched the exact reviewed migration and seal text from staging.

## Database postflight

- The attendance conversion audit, annual learning metrics, year-specific donor assignments, Admin catalogue and credential functions, and Morarji roster and atomic save contracts are installed. The roster grants, revocation of old browser writes, and forced row-level security on save receipts passed verification.
- The Morarji conversion preserved the existing membership identities, their year mappings, and retained outcome values. Checked attendance, staff, assignment and administrative audit counts matched the baseline. The cohort table and stored school-name column were removed as reviewed. Recovery of those removed values requires the pre-migration backup.
- All activation gates matched the baseline. Student deletion remained disabled. Email sign-in is enabled, public signup is disabled, and the Custom Access Token Hook points to the approved function. The Auth runtime has permission to execute the hook and browser roles do not.
- At database postflight, Production `leadership-admin` was still version 1. It lacked the catalogue and credential actions used by PR #36, so the frontend merge was held.

## Edge Function and frontend release

The owner separately approved the Production Edge Function deployment and the PR merge. The reviewed `leadership-admin` source from staging commit `16a3cc9` passed Supabase bundle-only validation and eight handler tests. Production version 2 became Active. The Production origin passed CORS preflight, an unrelated origin was denied, and an anonymous catalogue request was denied. Before merging, a signed-in Leadership account received successful catalogue and directory responses with the expected shapes.

GitHub merged PR #36 into `main` at `f4d0e9dc391d31c4f3af22476b0dc2ad35fd2689`. Vercel reported Ready, and the served release metadata matched that commit and the Production Supabase project. A fresh Leadership browser session loaded Administration and Centre Management and signed out successfully. The signed-in checks exercised reads only. The post-merge database check confirmed all six release migrations remain recorded and student deletion remains disabled.
