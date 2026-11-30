# Morarji Grade 5 roster

Feature branch `feature/admin-morarji-ui`, pull request base `staging`. The deployed prerequisite is `67e5c1e` with the Admin catalogue, credentials and direct Morarji year membership migrations installed on Preview.

The academic year picker controls the Grade 5 roster. The default lists students marked Applied. The expanded roster includes eligible students with unknown outcomes and uses server-side search, ordering and pagination. One student appears once per year in the selected centres. The saved membership's enrolment takes precedence when eligible. Otherwise the most recent eligible Grade 5 enrolment is used. The displayed student ID is for search and display. Relational joins use the stable child UUID.

Applied, Appeared and Passed use the same three-state cycle. Saving a change that would hide recorded downstream values requires confirmation. A first Applied save writes membership and outcome in one transaction. School stays absent from the roster, exports and live schema. Non-CAC intake and Morarji training attendance are deferred pending client confirmation.

## Migration and permissions

Apply `20261130110000_morarji_grade_five_roster.sql` after `20261127122000_morarji_academic_year_membership.sql`, with the activation seal and its ledger entry in the same transaction. Rehearse and install only on Preview `nilzfsahxoxibvrwsqkd` with explicit approval. The new roster reuses governed centre scope and masks identifiers according to existing student and profile permissions. Leadership alone can request export-sized pages. The versioned write uses the existing Morarji gate, checks the selected enrolment, centre and academic year, and keeps the application audit triggers. Saved rows can be corrected in inactive years. Request receipts are private. Browser execution of the two older standalone writes is revoked when the atomic endpoint takes over.

A failed migration transaction rolls back the schema changes. A rollback after installation requires coordinating the previous frontend and centre summary with the reviewed grants, and retaining the save receipts while writes can still be retried. Completed outcomes and existing audit records remain valid under the year-based model. A rollback of this migration does not reconstruct the cohort table or deleted school values.

## Verification

The portable PostgreSQL replay covers an injected rollback, the migration and its grants, three governed roles, year and centre scope, display-ID search, atomic saves, invalid and stale submissions, idempotent retries, explicit clearing of downstream values, and corrections in inactive years. React checks cover keyboard-accessible controls and filter behavior.

A local Chromium fixture rendered the roster as Leadership and Cluster Officer on desktop and as Teacher at 390 pixels. It exercised the Applied-only default, expanded roster, centre visibility, Leadership export, pagination, keyboard controls and an atomic save payload. Screenshots were captured using synthetic data. Hosted Preview and signed-in role checks are pending migration approval.

Lint, static checks, frontend tests, React type checking, build, staff access, portable SQL, attendance and activation passed on Node 24. The npm audit passed the high-severity threshold with three moderate findings. Docker was unavailable for the directory, imports, students, API and release browser suites. The separate multi-role attendance browser fixture failed during setup with PostgreSQL `42501` on `user_scope_grants`. The same error reproduced on the pre-Phase 3 commit `7ac7880`.
