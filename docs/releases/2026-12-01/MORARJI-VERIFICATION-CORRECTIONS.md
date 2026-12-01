# Morarji verification corrections

The verification review found that the summary discarded explicit Morarji memberships when the linked CAC enrolment was no longer Grade 5. Year-specific membership facts must remain visible after progression. The reporting patch removes that extra eligibility filter while retaining authenticated centre scope, optional population filters, and the membership's recorded academic year. Grade 5 eligibility for new entries and all write validation remain unchanged.

The roster also retains explicit memberships after grade progression. Those rows remain read-only when the linked enrolment no longer meets Grade 5 entry eligibility. New-entry eligibility, saves, private-field masking and centre authorization remain unchanged.

The pending-results card now subtracts the count of known outcomes from recorded members even when no outcomes are known yet. An explicit zero pending count remains zero; missing membership evidence and unknown pass results remain unknown.

Validation: 252 web tests, 127 frontend tests, web typecheck, lint, syntax checks, build and the high-severity dependency audit gate passed. The portable PostgreSQL suite covers rollback-only migration installation, an explicit membership linked to a Grade 6 enrolment, read-only roster visibility, unchanged grade facts, source-count agreement and the existing scoped security suite. The migrations change two read functions; no source facts, table structures, access grants, feature gates or entry eligibility change.

Rollback: revert the frontend commit, then reverse the narrowly matched reporting predicate in a new reviewed migration. Preserve the original migration ledger entry. The previous predicate is recorded in the forward migration.
