# Morarji Grade 5 roster

Feature branch `feature/admin-morarji-ui`, pull request base `staging`. The deployed prerequisite is `67e5c1e` with the Admin catalogue, credentials and direct Morarji year membership migrations installed on Preview.

The academic year picker controls the Grade 5 roster. The default lists students marked Applied. The expanded roster includes eligible students with unknown outcomes and uses server-side search, ordering and pagination. One student appears once per year in the selected centres. The saved membership's enrolment takes precedence when eligible. Otherwise the most recent eligible Grade 5 enrolment is used. The displayed student ID is for search and display. Relational joins use the stable child UUID.

Applied, Appeared and Passed use the same three-state cycle. Saving a change that would hide recorded downstream values requires confirmation. A first Applied save writes membership and outcome in one transaction. School stays absent from the roster, exports and live schema. Non-CAC intake and Morarji training attendance are deferred pending client confirmation.

## Migration and permissions

Apply `20261130110000_morarji_grade_five_roster.sql` after `20261127122000_morarji_academic_year_membership.sql`, with the activation seal and its ledger entry in the same transaction. Rehearse and install only on Preview `nilzfsahxoxibvrwsqkd` with explicit approval. The new roster reuses governed centre scope and masks identifiers according to existing student and profile permissions. Leadership alone can request export-sized pages. The versioned write uses the existing Morarji gate, checks the selected enrolment, centre and academic year, and keeps the application audit triggers. Saved rows can be corrected in inactive years. Request receipts are private. Browser execution of the two older standalone writes is revoked when the atomic endpoint takes over.

A failed migration transaction rolls back the schema changes. A rollback after installation requires coordinating the previous frontend and centre summary with the reviewed grants, and retaining the save receipts while writes can still be retried. Completed outcomes and existing audit records remain valid under the year-based model. A rollback of this migration does not reconstruct the cohort table or deleted school values.

## Verification

The portable PostgreSQL replay covers an injected rollback, the migration and its grants, three governed roles, year and centre scope, display-ID search, atomic saves, invalid and stale submissions, idempotent retries, explicit clearing of downstream values, and corrections in inactive years. React checks cover keyboard-accessible controls and filter behavior.

A local Chromium fixture rendered the roster as Leadership and Cluster Officer on desktop and as Teacher at 390 pixels. It exercised the Applied-only default, expanded roster, centre visibility, Leadership export, pagination, keyboard controls and an atomic save payload. Screenshots were captured using synthetic data.

Lint, static checks, frontend tests, React type checking, build, staff access, portable SQL, attendance and activation passed on Node 24. The npm audit passed the high-severity threshold with three moderate findings. Docker was unavailable for the directory, imports, students, API and release browser suites. The separate multi-role attendance browser fixture failed during setup with PostgreSQL `42501` on `user_scope_grants`. The same error reproduced on the pre-Phase 3 commit `7ac7880`.

## Preview installation and acceptance

On 30 November, the owner approved installation on Preview Supabase `nilzfsahxoxibvrwsqkd`. The rehearsal rolled back, leaving 21 migration ledger entries. The installation committed the reviewed migration, activation seal and canonical ledger entry together. A separate read-back verified 22 entries, an exact match for both stored SQL files, the roster and atomic save endpoints, and unchanged activation gates. The transaction also checked the authenticated endpoint grants, revocation of the older standalone writes and forced row-level security on save receipts.

Signed-in API checks exercised the Applied-only filter, expanded roster, centre scope and export permission as Leadership, Cluster Officer and Teacher. Pagination passed for both roles with populated rosters. The Teacher fixture has no Grade 5 students in its assigned centre across the configured years. Its empty roster and foreign-centre denial passed.

Chromium checked all three roles with a local build connected to live Preview Supabase, then repeated the checks on the protected [PR #35 Vercel Preview](https://mass-cac-dashboard-atjoz2b2j-mass-data-dashboard.vercel.app/) after the owner signed in to Vercel. Served release metadata confirmed commit `83b44afd99eb115a641251ee8ddb2115e247509b`, the Preview environment and Supabase project `nilzfsahxoxibvrwsqkd`. All three roles passed app sign-in and sign-out, the Applied-only default and the expanded roster. Leadership and Cluster Officer passed keyboard draft and cancellation checks. Only Leadership saw roster CSV export. Teacher saw the expected empty state at 390 pixels. The signed-in checks made no roster changes.

## Administration follow-up on 30 November

The session check compared the full authorization context and signed Leadership out after a centre status change. Commit `178135c` refreshes centre status in the active Leadership session. Changes to verified identity, role, capabilities or centre scope still require a new sign-in, and the server continues to enforce centre status and permissions. All 240 React tests, TypeScript checks, the build and [PR CI](https://github.com/mass-org-data/mass-cac-dashboard/actions/runs/46386081575) passed.

With owner approval, a Leadership user deactivated and reactivated one synthetic centre with no active staff assignments on the [protected Vercel Preview for `178135c`](https://mass-cac-dashboard-29y9cs52h-mass-data-dashboard.vercel.app/). The Centres tab displayed both saved statuses. Session re-verification passed after each save in the same signed-in session. The Preview audit confirmed both transitions for the same centre, its final Active status and zero active staff assignments.

## Staging merge and acceptance

With owner approval on 30 November, GitHub merged PR #35 into `staging` at `438e5d1724b8e9aa25a38565c404612d8b44d544`. Both CI jobs and the Vercel deployment check passed on PR head `ccd1b7d`. The staging merge tree matched that tested head, and `main` remained at `c0ec88b`. Production was unchanged. [PR #35](https://github.com/mass-org-data/mass-cac-dashboard/pull/35)

Vercel reported the staging deployment Ready, and served release metadata confirmed the merge commit and Preview Supabase project `nilzfsahxoxibvrwsqkd`. Signed-in Chromium checks passed for Leadership, Cluster Officer and Teacher. The checks covered sign-in and sign-out, the Applied-only default, roster expansion, Leadership-only CSV export visibility, and draft cancellation on populated rosters. The Teacher fixture showed the expected empty roster at 390 pixels. Leadership also opened the Administration catalogue and Centre Management. The staging checks made no centre or roster changes. [Protected staging Preview](https://preview-mass-cac-dashboard.vercel.app/)
