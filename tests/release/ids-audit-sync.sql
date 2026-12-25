-- pg_net is simulated locally; this test never makes an HTTP request.
BEGIN;
CREATE SCHEMA net;
CREATE TABLE net._http_response(id bigint,status_code integer,content text,timed_out boolean,error_msg text);
CREATE TABLE net.test_requests(id bigserial PRIMARY KEY,url text,body jsonb);
CREATE FUNCTION net.http_post(url text,body jsonb DEFAULT '{}'::jsonb,params jsonb DEFAULT '{}'::jsonb,headers jsonb DEFAULT '{}'::jsonb,timeout_milliseconds integer DEFAULT 2000) RETURNS bigint
LANGUAGE sql SECURITY INVOKER SET search_path=pg_catalog AS $$INSERT INTO net.test_requests(url,body) VALUES(url,body) RETURNING id$$;
REVOKE ALL ON SCHEMA net FROM PUBLIC;
GRANT USAGE ON SCHEMA net TO mass_core_owner;
GRANT SELECT ON net._http_response TO mass_core_owner;
GRANT EXECUTE ON FUNCTION net.http_post(text,jsonb,jsonb,jsonb,integer) TO mass_core_owner;
GRANT INSERT(url,body),SELECT(id) ON net.test_requests TO mass_core_owner;
GRANT USAGE ON SEQUENCE net.test_requests_id_seq TO mass_core_owner;
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=0,'unconfigured exporter fails closed');
SELECT core_test.assert_true(mass_core.ids_audit_posthog_accepted('{"status":1}') AND mass_core.ids_audit_posthog_accepted('{"status":"Ok"}') AND NOT mass_core.ids_audit_posthog_accepted('{"status":0}') AND NOT mass_core.ids_audit_posthog_accepted('invalid') AND NOT mass_core.ids_audit_posthog_accepted('[]'),'explicit numeric and current acknowledgements accepted; malformed replies rejected');
SET LOCAL ROLE authenticated;
SELECT core_test.expect_error($q$SELECT mass_core.sync_ids_audit_posthog()$q$,'42501','browser cannot run exporter');
SELECT core_test.expect_error($q$SELECT * FROM mass_core.ids_audit_export_config$q$,'42501','browser cannot read token');
SELECT core_test.expect_error($q$SELECT * FROM mass_core.ids_audit_export_outbox$q$,'42501','browser cannot read audit export');
RESET ROLE;
SET LOCAL ROLE mass_core_owner;
INSERT INTO mass_core.ids_audit_export_config(project_ref,enabled,project_token,starts_at)
VALUES('nilzfsahxoxibvrwsqkd',true,'phc_syntheticPublicTestToken',clock_timestamp());
SELECT core_test.expect_error($q$UPDATE mass_core.ids_audit_export_config SET project_ref='pbkwpfdpdtelmvbkzgvx'$q$,'23514','Production cannot be configured');
SET LOCAL ROLE mass_foundation_owner;
INSERT INTO mass_foundation.audit_events(id,actor_database_principal,actor_database_role,actor_user_id,entity_type,entity_id,operation,change_metadata) VALUES
('00000000-0000-4000-9000-00000000f001',current_user,current_user,'00000000-0000-4000-8000-000000000001','core.attendance_records',gen_random_uuid(),'INSERT','{"revision":1}'),
('00000000-0000-4000-9000-00000000f002',current_user,current_user,'00000000-0000-4000-8000-000000000003','core.assessment_results',gen_random_uuid(),'UPDATE','{"revision":2}'),
('00000000-0000-4000-9000-00000000f003',current_user,current_user,'00000000-0000-4000-8000-000000000004','core.children',gen_random_uuid(),'INSERT','{"revision":1}'),
('00000000-0000-4000-9000-00000000f004',current_user,current_user,NULL,'core.attendance_records',gen_random_uuid(),'INSERT','{"revision":1}'),
('00000000-0000-4000-9000-00000000f005',current_user,current_user,'00000000-0000-4000-8000-000000000001','core.academic_years',gen_random_uuid(),'INSERT','{"revision":1}');
SET LOCAL ROLE mass_core_owner;
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=3,'three roles export three actual audited rows');
SELECT core_test.assert_true((SELECT count(*)=3 AND bool_and(attempts=1 AND delivered_at IS NULL) FROM mass_core.ids_audit_export_outbox),'delivery awaits acknowledgement');
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=0,'pending delivery is not queued again');
SELECT core_test.assert_true((SELECT bool_and(payload->>'event'='ids_audited_row_change' AND payload->>'distinct_id' IN ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004') AND
 (payload->'properties')-ARRAY['$insert_id','$geoip_disable','$process_person_profile','audit_key','account_id','staff_name','section','operation','environment','source']='{}'::jsonb AND
 payload-ARRAY['event','distinct_id','timestamp','properties']='{}'::jsonb) FROM mass_core.ids_audit_export_outbox),'only allowlisted staff metadata; no student or form values');
SELECT core_test.assert_true((SELECT count(DISTINCT payload#>>'{properties,section}')=3 FROM mass_core.ids_audit_export_outbox),'view classification retained');
RESET ROLE;
SELECT core_test.assert_true((SELECT bool_and(url='https://us.i.posthog.com/batch/' AND jsonb_array_length(body->'batch')=3) FROM net.test_requests),'exact US ingestion host and bounded batch');
INSERT INTO net._http_response VALUES(1,200,'{"status":"Ok"}',false,NULL);
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=0,'successful response advances delivery without replay');
SELECT core_test.assert_true((SELECT count(*)=3 FROM mass_core.ids_audit_export_outbox WHERE delivered_at IS NOT NULL),'all acknowledged rows delivered');
SET LOCAL ROLE mass_foundation_owner;
INSERT INTO mass_foundation.audit_events(id,actor_database_principal,actor_database_role,actor_user_id,entity_type,entity_id,operation,change_metadata)
VALUES('00000000-0000-4000-9000-00000000f006',current_user,current_user,'00000000-0000-4000-8000-000000000004','core.attendance_records',gen_random_uuid(),'UPDATE','{"revision":2}');
RESET ROLE;
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=1,'later committed audit is discovered');
INSERT INTO net._http_response VALUES(2,503,'{"status":0}',false,NULL);
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=0,'failed request is delayed before retry');
SELECT core_test.assert_true((SELECT delivered_at IS NULL AND request_id IS NULL AND last_status=503 FROM mass_core.ids_audit_export_outbox WHERE audit_id='00000000-0000-4000-9000-00000000f006'),'failure retained without false acknowledgement');
UPDATE mass_core.ids_audit_export_outbox SET retry_after=clock_timestamp()-interval '1 second' WHERE audit_id='00000000-0000-4000-9000-00000000f006';
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=1,'failed delivery retried');
SELECT core_test.assert_true((SELECT count(DISTINCT body#>>'{batch,0,properties,audit_key}')=1 FROM net.test_requests WHERE id IN (2,3)),'retry preserves stable deduplication key');
INSERT INTO net._http_response VALUES(3,200,'{"status":0}',false,NULL);
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=0,'HTTP 200 without accepted payload is not delivered');
SELECT core_test.assert_true((SELECT delivered_at IS NULL FROM mass_core.ids_audit_export_outbox WHERE audit_id='00000000-0000-4000-9000-00000000f006'),'invalid acknowledgement stays pending');
SELECT core_test.assert_true((SELECT count(*)=2 AND bool_and(relrowsecurity AND relforcerowsecurity) FROM pg_class WHERE oid IN ('mass_core.ids_audit_export_config'::regclass,'mass_core.ids_audit_export_outbox'::regclass)),'export tables enforce RLS');
UPDATE mass_core.ids_audit_export_config SET enabled=false;
SELECT core_test.assert_true(mass_core.sync_ids_audit_posthog()=0,'export can be paused without touching data');
SELECT core_test.assert_true((SELECT count(*)=0 FROM mass_core.ids_ledger_viewers),'sharing stays disabled');
ROLLBACK;
