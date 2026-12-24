BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT core_test.assert_true((mass_api.get_ids_activity_capabilities()->>'can_view')::boolean=false,'sharing disabled by default');
SELECT core_test.expect_error($q$SELECT mass_api.read_ids_activity(current_date,current_date+1,0)$q$,'42501','valid staff cannot read ledger without explicit access');
SELECT core_test.expect_error($q$SELECT mass_api.record_ids_usage('student name')$q$,'22023','arbitrary metadata rejected');
SELECT core_test.expect_error($q$SELECT mass_api.record_ids_usage(NULL)$q$,'22023','null section rejected');
SELECT mass_api.record_ids_usage('overview');
SELECT mass_api.record_ids_usage('overview');
SELECT mass_api.record_ids_usage('attendance');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
SELECT mass_api.record_ids_usage('overview');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
SELECT mass_api.record_ids_usage('about');
SET LOCAL ROLE mass_core_owner;
SELECT core_test.assert_true((SELECT count(*)=4 FROM mass_core.ids_daily_usage),'all three roles record usage; retries and devices deduplicated at server');
SELECT core_test.assert_true((SELECT count(*)=2 AND bool_and(relrowsecurity AND relforcerowsecurity) FROM pg_class WHERE oid IN ('mass_core.ids_daily_usage'::regclass,'mass_core.ids_ledger_viewers'::regclass)),'both new relations enforce RLS');
INSERT INTO mass_core.ids_ledger_viewers(user_id) VALUES('00000000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT core_test.assert_true((mass_api.get_ids_activity_capabilities()->>'can_view')::boolean,'allowlisted viewer capability');
SELECT core_test.assert_true((mass_api.read_ids_activity((statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date,(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+1,0)#>>'{daily,0,active_users}')::int=3,'three accounts across four sections count as three users');
SELECT core_test.expect_error($q$SELECT mass_api.read_ids_activity(current_date,current_date+32,0)$q$,'22023','bounded date range');
SELECT core_test.expect_error($q$SELECT mass_api.read_ids_activity(current_date,current_date+1,-1)$q$,'22023','bounded paging');
SELECT core_test.expect_error($q$SELECT * FROM mass_core.ids_daily_usage$q$,'42501','no direct browser table reads');
SELECT core_test.assert_true(NOT has_function_privilege('anon','mass_api.record_ids_usage(text)','EXECUTE') AND NOT has_function_privilege('anon','mass_api.read_ids_activity(date,date,integer)','EXECUTE'),'anonymous access denied');
SET LOCAL ROLE mass_foundation_owner;
INSERT INTO mass_foundation.audit_events(actor_database_principal,actor_database_role,actor_user_id,entity_type,entity_id,operation,change_metadata)
VALUES(current_user,current_user,'00000000-0000-4000-8000-000000000001','core.assessment_results',gen_random_uuid(),'INSERT','{"revision":1}'),
 (current_user,current_user,'00000000-0000-4000-8000-000000000001','core.assessment_results',gen_random_uuid(),'UPDATE','{"revision":2}');
SET LOCAL ROLE authenticated;
DO $test$
DECLARE report jsonb; fact jsonb;
BEGIN
 report:=mass_api.read_ids_activity((statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date,(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+1,0);
 SELECT value INTO fact FROM jsonb_array_elements(report->'rows') WHERE value->>'section'='assessments' AND value->>'user_id'='00000000-0000-4000-8000-000000000001';
 IF (fact->>'added')::int<1 OR (fact->>'edited')::int<1 THEN RAISE EXCEPTION 'committed additions and edits missing';END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(report->'rows') r WHERE r-ARRAY['day','user_id','section','used','added','edited']<>'{}'::jsonb) THEN RAISE EXCEPTION 'raw audit metadata exposed';END IF;
END;$test$;
SET LOCAL ROLE mass_core_owner;
UPDATE mass_core.user_centre_assignments SET status='Inactive' WHERE user_id='00000000-0000-4000-8000-000000000004' AND status='Active';
UPDATE mass_core.application_users SET status='Inactive' WHERE user_id='00000000-0000-4000-8000-000000000004';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
SELECT core_test.expect_error($q$SELECT mass_api.record_ids_usage('overview')$q$,'42501','inactive account cannot add usage');
ROLLBACK;
