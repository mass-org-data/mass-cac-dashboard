BEGIN;
SET LOCAL ROLE mass_core_owner;
UPDATE mass_activation.features SET enabled=true,approval_reference='Synthetic grade shift validation' WHERE feature='registration';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
SELECT core_test.expect_error($q$SELECT mass_api.register_student('10000000-0000-4000-8000-000000000001','4','Evening','2026-04-10','Synthetic mismatch grade four',NULL)$q$,'22023','grade four rejects Evening');
SELECT core_test.expect_error($q$SELECT mass_api.register_student_once('a5000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','5','Morning','2026-04-10','Synthetic mismatch grade five',NULL)$q$,'22023','grade five rejects Morning through idempotent registration');
SELECT core_test.expect_error($q$SELECT mass_api.register_student('10000000-0000-4000-8000-000000000001','5',NULL,'2026-04-10','Synthetic missing shift',NULL)$q$,'22023','missing shift is rejected');
ROLLBACK;
