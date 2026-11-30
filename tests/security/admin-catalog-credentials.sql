-- Isolated fixture: the provider subject stands in for a successful Auth Admin call.
BEGIN;
INSERT INTO auth.users(id) VALUES ('00000000-0000-4000-8000-000000000098');
SELECT core_test.assert_true(
 (SELECT count(*) FROM mass_core.academic_years WHERE status='Active')=1
 AND NOT EXISTS (
  SELECT 1 FROM mass_core.centres c CROSS JOIN mass_core.academic_years y
  WHERE c.donor_id IS NOT NULL AND NOT EXISTS(
   SELECT 1 FROM mass_core.centre_year_donors a WHERE a.centre_id=c.id AND a.academic_year_id=y.id AND a.donor_id=c.donor_id)
 ), 'active year and historical donor backfill');
SELECT core_test.assert_true(
 to_regclass('mass_core.programme_cohorts') IS NULL
 AND NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='mass_core'
  AND ((table_name='morarji_outcomes' AND column_name='school_name') OR (table_name='cohort_memberships' AND column_name='cohort_id')))
 AND NOT has_table_privilege('authenticated','mass_core.centre_year_donors','INSERT')
 AND NOT has_function_privilege('authenticated','mass_core.administration_credential_prepare(uuid,uuid,text,jsonb)','EXECUTE')
 AND NOT has_function_privilege('mass_user_admin_bridge','mass_core.administration_prepare_legacy(uuid,uuid,text,jsonb)','EXECUTE'),
 'retired Morarji storage and narrow administration access');

SET LOCAL ROLE mass_user_admin_bridge;
SELECT core_test.expect_error($q$SELECT mass_core.administration_catalog('00000000-0000-4000-8000-000000000001')$q$,'42501','Teacher cannot access the Admin catalogue');
SELECT core_test.expect_error($q$SELECT mass_core.administration_prepare('00000000-0000-4000-8000-000000000004',gen_random_uuid(),'invite','{}')$q$,'22023','legacy provisioning closed');
SELECT core_test.expect_error($q$SELECT mass_core.administration_credential_prepare('00000000-0000-4000-8000-000000000004',gen_random_uuid(),'create',
 '{"email":"catalog-test@example.invalid","role":"Teacher","displayName":"Synthetic user","password":"test-placeholder"}')$q$,'22023','bridge never persists a password');
DO $fixture$
DECLARE actor constant uuid:='00000000-0000-4000-8000-000000000004'; account constant uuid:='00000000-0000-4000-8000-000000000098';
 create_request constant uuid:='82000000-0000-4000-8000-000000000001';
 centre_request constant uuid:='82000000-0000-4000-8000-000000000002';
 reset_request constant uuid:='82000000-0000-4000-8000-000000000003';
 create_input jsonb:='{"email":"catalog-test@example.invalid","role":"Teacher","displayName":"Synthetic user"}';
 centre_input jsonb:='{"kind":"centre","label":"Synthetic Admin centre","status":"Active","version":0}';
 centre_id uuid; donor uuid; year_id uuid; next_year uuid; updated jsonb; active_year jsonb;
BEGIN
 PERFORM core_test.assert_true(mass_core.administration_credential_prepare(actor,create_request,'create',create_input)->>'state'='pending','creation reserved before provider call');
 PERFORM core_test.assert_true(mass_core.administration_credential_finish(actor,create_request,account,NULL)->>'state'='complete','create after provider confirmation');
 PERFORM core_test.assert_true((mass_core.administration_credential_prepare(actor,create_request,'create',create_input)->>'replayed')::boolean,'creation retry is idempotent');
 centre_id:=(mass_core.administration_catalog_write(actor,centre_request,centre_input)->>'id')::uuid;
 PERFORM core_test.assert_true(centre_id=(mass_core.administration_catalog_write(actor,centre_request,centre_input)->>'id')::uuid,'catalog replay preserves centre identity');
 PERFORM core_test.expect_error(format('SELECT mass_core.administration_catalog_write(%L,%L,%L)',actor,centre_request,centre_input||'{"label":"Different"}'::jsonb),'PT409','reject reused request with different input');
 donor:=(mass_core.administration_catalog_write(actor,gen_random_uuid(),'{"kind":"donor","label":"Synthetic Admin donor","status":"Active","version":0}')->>'id')::uuid;
 SELECT entry FROM jsonb_array_elements(mass_core.administration_catalog(actor)->'years') entry WHERE entry->>'status'='Active' INTO active_year;
 year_id:=(active_year->>'id')::uuid;
 next_year:=(mass_core.administration_catalog_write(actor,gen_random_uuid(),jsonb_build_object('kind','year','version',0,'startsOn',make_date(extract(year FROM current_date)::integer+10,4,1)))->>'id')::uuid;
 updated:=mass_core.administration_catalog_write(actor,gen_random_uuid(),jsonb_build_object('kind','donorAssignment','version',0,'target',centre_id,'year',next_year,'donor',donor));
 PERFORM core_test.assert_true(updated->>'state'='complete','assign a donor for the selected historical or future year');
 PERFORM core_test.expect_error(format('SELECT mass_core.administration_catalog_write(%L,%L,%L)',actor,gen_random_uuid(),
  jsonb_build_object('kind','donorAssignment','version',0,'target',centre_id,'year',next_year,'donor',donor)),'PT409','stale donor assignment version denied');
 PERFORM mass_core.administration_catalog_write(actor,gen_random_uuid(),jsonb_build_object('kind','activateYear','version',1,'target',next_year,'activeYear',year_id,'activeVersion',(active_year->>'version')::int));
 PERFORM core_test.assert_true((SELECT count(*) FROM jsonb_array_elements(mass_core.administration_catalog(actor)->'years') e WHERE e->>'status'='Active' AND (e->>'id')::uuid=next_year)=1,'atomic active year swap');
 PERFORM mass_core.administration_prepare(actor,gen_random_uuid(),'assign',jsonb_build_object('subject',account,'version',1,'centre',centre_id));
 PERFORM mass_core.administration_catalog_write(actor,gen_random_uuid(),centre_input||jsonb_build_object('target',centre_id,'status','Inactive','version',1));
 updated:=mass_core.administration_directory(actor,jsonb_build_array(jsonb_build_object('id',account,'confirmed',true,'email','catalog-test@example.invalid')));
 PERFORM core_test.assert_true(updated#>>'{users,0,displayName}'='Synthetic user'
  AND updated#>>'{users,0,assignments,0,status}'='Inactive'
  AND updated#>>'{users,0,assignments,0,endsAt}' IS NOT NULL,'centre deactivation atomically ends staff assignments');
 PERFORM core_test.expect_error(format('SELECT mass_core.administration_prepare(%L,%L,%L,%L)',actor,gen_random_uuid(),'assign',
  jsonb_build_object('subject',account,'version',(updated#>>'{users,0,version}')::int,'centre',centre_id)),'23514','cannot assign staff to inactive centre');
 PERFORM mass_core.administration_credential_prepare(actor,reset_request,'resetPassword',
  jsonb_build_object('subject',account,'version',(updated#>>'{users,0,version}')::int));
END;
$fixture$;

SET LOCAL ROLE supabase_auth_admin;
SELECT core_test.expect_error($q$SELECT mass_core.administration_access_token_hook(
 '{"user_id":"00000000-0000-4000-8000-000000000098","authentication_method":"password","claims":{"session_id":"82000000-0000-4000-8000-000000000099"}}')$q$,
 '42501','pending reset blocks new session admission');
SET LOCAL ROLE mass_user_admin_bridge;
SELECT core_test.assert_true(mass_core.administration_credential_finish('00000000-0000-4000-8000-000000000004',
 '82000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000098',NULL)->>'state'='complete','reset finalized');
SET LOCAL ROLE supabase_auth_admin;
SELECT core_test.expect_error($q$SELECT mass_core.administration_access_token_hook(
 '{"user_id":"00000000-0000-4000-8000-000000000098","authentication_method":"token_refresh","claims":{"session_id":"82000000-0000-4000-8000-000000000098"}}')$q$,
 '42501','previous refresh cannot recover application access');
SELECT mass_core.administration_access_token_hook(
 '{"user_id":"00000000-0000-4000-8000-000000000098","authentication_method":"password","claims":{"session_id":"82000000-0000-4000-8000-000000000099"}}');
SET LOCAL ROLE mass_user_admin_bridge;
SELECT set_config('mass.administration_session','82000000-0000-4000-8000-000000000099',true);
SELECT mass_core.authorize_self_password_change('00000000-0000-4000-8000-000000000098');

RESET ROLE;
SET LOCAL ROLE mass_core_owner;
UPDATE mass_activation.features SET enabled=true,approval_reference='isolated Admin checks' WHERE feature IN ('attendance_entry','morarji');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","session_id":"82000000-0000-4000-8000-000000000101"}',true);
DO $test$
DECLARE fact record; membership record; new_date date; existing_version bigint;
BEGIN
 SELECT a.* INTO fact FROM mass_core.attendance_records a JOIN mass_core.academic_years y
  ON a.attendance_date>=y.starts_on AND a.attendance_date<y.ends_before WHERE y.status='Inactive' AND a.code IN ('P','A') LIMIT 1;
 IF fact.id IS NULL THEN RAISE EXCEPTION 'Missing inactive-year attendance fixture'; END IF;
 SELECT d::date INTO new_date FROM mass_core.enrolments e
 JOIN mass_core.academic_years y ON fact.attendance_date>=y.starts_on AND fact.attendance_date<y.ends_before
 CROSS JOIN LATERAL generate_series(greatest(e.starts_on,y.starts_on),least(coalesce(e.ends_before,y.ends_before),y.ends_before)-1,'1 day'::interval)d
 WHERE e.id=fact.enrolment_id AND NOT EXISTS(SELECT 1 FROM mass_core.attendance_records a WHERE a.enrolment_id=e.id AND a.attendance_date=d::date)
 LIMIT 1;
 PERFORM core_test.assert_true(new_date IS NOT NULL,'fixture has a date without attendance');
 PERFORM core_test.expect_error(format('SELECT mass_api.record_attendance(%L,%L,%L,0)',fact.enrolment_id,new_date,'P'),
  '23514','inactive year cannot take a new record');
 PERFORM mass_api.record_attendance(fact.enrolment_id,fact.attendance_date,CASE WHEN fact.code='P' THEN 'A' ELSE 'P' END,fact.row_version);
 PERFORM core_test.assert_true((SELECT row_version=fact.row_version+1 FROM mass_core.attendance_records WHERE id=fact.id),
  'authorized inactive-year attendance correction keeps its record');
 SELECT m.id,m.centre_id,m.academic_year_id INTO membership FROM mass_core.cohort_memberships m ORDER BY m.id LIMIT 1;
 SELECT coalesce(o.row_version,0) INTO existing_version FROM mass_core.cohort_memberships m LEFT JOIN mass_core.morarji_outcomes o ON o.membership_id=m.id WHERE m.id=membership.id;
 PERFORM mass_api.record_morarji(membership.id,true,false,NULL,existing_version);
 PERFORM core_test.assert_true((SELECT applied AND NOT attended AND passed IS NULL FROM mass_core.morarji_outcomes WHERE membership_id=membership.id),
  'historical Morarji outcomes remain correctable after conversion');
END;
$test$;
SET LOCAL ROLE authenticated;
SELECT core_test.assert_true((
 SELECT (mass_api.dashboard_table_page('morarji_followup',ARRAY[m.centre_id],jsonb_build_object('cohort',m.academic_year_id),'','student',false,0,10)->'rows'->0) ? 'version'
 FROM mass_core.cohort_memberships m ORDER BY m.id LIMIT 1
), 'Morarji paging returns a version with the displayed row');
RESET ROLE;
SET CONSTRAINTS ALL IMMEDIATE;
SELECT core_test.assert_true(
 (SELECT count(*) FROM mass_core.academic_years WHERE status='Active')=1
 AND (SELECT count(*) FROM mass_core.assessment_periods p JOIN mass_core.academic_years y ON y.id=p.academic_year_id WHERE y.status='Active')=4,
 'new academic year contains all four quarters');
ROLLBACK;
