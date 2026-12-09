BEGIN;
SET LOCAL ROLE mass_core_owner;
UPDATE mass_activation.features SET enabled=true,approval_reference='Isolated Important Day tests' WHERE feature IN ('attendance_entry','reviewed_reads');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
DO $test$
DECLARE centre uuid:='10000000-0000-4000-8000-000000000001';y uuid:='20000000-0000-4000-8000-000000000001';day date:='2026-04-24';r jsonb;after_save jsonb;marks jsonb;summary jsonb;before_report jsonb;before_attendance jsonb;request uuid:='a5000000-0000-4000-8000-000000000001';n integer;
BEGIN
 r:=mass_api.read_important_day(centre,day);
 before_attendance:=(SELECT jsonb_agg(to_jsonb(x)) FROM mass_api.attendance_register_summary(ARRAY[centre],'2026-04-01','2026-05-01',NULL,NULL,NULL)x);
 before_report:=mass_api.annual_learning_metrics(ARRAY[centre],y);
 SELECT jsonb_agg(jsonb_build_object('enrolment',x->'id','code',CASE WHEN ord<=2 THEN 'P' ELSE NULL END) ORDER BY ord) INTO marks FROM jsonb_array_elements(r->'roster') WITH ORDINALITY q(x,ord);
 IF jsonb_array_length(marks)<3 THEN RAISE EXCEPTION 'fixture requires three students';END IF;
 BEGIN PERFORM mass_api.save_important_day(request,centre,day,'Festival','stale',marks,'Synthetic celebration');RAISE EXCEPTION 'expected conflict';EXCEPTION WHEN SQLSTATE 'PT409' THEN NULL;END;
 n:=mass_api.save_important_day(request,centre,day,'Festival',r->>'token',marks,'Synthetic celebration');
 IF n<>2 OR mass_api.save_important_day(request,centre,day,'Festival',r->>'token',marks,'Synthetic celebration')<>2 THEN RAISE EXCEPTION 'partial save or idempotent retry failed';END IF;
 after_save:=mass_api.read_important_day(centre,day);
 IF (after_save->>'recorded')::int<>2 OR after_save->>'celebration_name'<>'Festival' THEN RAISE EXCEPTION 'save/reopen lost celebration';END IF;
 IF (SELECT jsonb_agg(to_jsonb(x)) FROM mass_api.attendance_register_summary(ARRAY[centre],'2026-04-01','2026-05-01',NULL,NULL,NULL)x) IS DISTINCT FROM before_attendance THEN RAISE EXCEPTION 'Important Day changed classroom attendance';END IF;
 IF mass_api.annual_learning_metrics(ARRAY[centre],y) IS DISTINCT FROM before_report THEN RAISE EXCEPTION 'Important Day contaminated existing learning metrics';END IF;
 summary:=mass_api.attendance_register_page_v3(ARRAY[centre],'2026-04-01','2026-05-01',NULL,NULL,NULL,0,100,'date',true,'');
 IF (SELECT count(*) FROM jsonb_array_elements(summary->'rows')x WHERE x->>'session_type'='Important Day')<>1 OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(summary->'rows')x WHERE x->>'celebration_name'='Festival' AND (x->>'present')::int=2) THEN RAISE EXCEPTION 'event register grouping or name lost';END IF;
 BEGIN PERFORM mass_api.save_important_day(gen_random_uuid(),centre,day,'Renamed',r->>'token',marks,'Stale correction');RAISE EXCEPTION 'expected stale correction';EXCEPTION WHEN SQLSTATE 'PT409' THEN NULL;END;
 -- Change one mark and explicitly clear another; no absent marks are invented.
 marks:=jsonb_set(marks,'{0,code}','"A"');marks:=jsonb_set(marks,'{1,code}','null');
 PERFORM mass_api.save_important_day(gen_random_uuid(),centre,day,'Festival corrected',after_save->>'token',marks,'Corrected marks');
 after_save:=mass_api.read_important_day(centre,day);
 IF (after_save->>'recorded')::int<>1 OR after_save->'marks'->0->>'code'<>'A' THEN RAISE EXCEPTION 'correction or audited clear failed';END IF;
 SELECT jsonb_agg(jsonb_build_object('enrolment',x->'id','code',NULL)) INTO marks FROM jsonb_array_elements(after_save->'roster')x;
 PERFORM mass_api.save_important_day(gen_random_uuid(),centre,day,'Festival corrected',after_save->>'token',marks,'Delete synthetic celebration',true);
 IF (mass_api.read_important_day(centre,day)->>'recorded')::int<>0 THEN RAISE EXCEPTION 'whole event deletion failed';END IF;
 -- The same roster read/save path works for scoped Teacher, Cluster Officer and Leadership.
 FOR n IN SELECT unnest(ARRAY[1,3,4]) LOOP
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-'||lpad(n::text,12,'0'),'role','authenticated')::text,true);
  r:=mass_api.read_important_day(centre,'2026-04-25');
  SELECT jsonb_agg(jsonb_build_object('enrolment',x->'id','code',CASE WHEN ord=1 THEN 'P' ELSE NULL END)) INTO marks FROM jsonb_array_elements(r->'roster') WITH ORDINALITY q(x,ord);
  PERFORM mass_api.save_important_day(gen_random_uuid(),centre,'2026-04-25','Role acceptance',r->>'token',marks,'Synthetic role acceptance');
 END LOOP;
END;$test$;
SET LOCAL ROLE anon;
SELECT core_test.expect_error($q$SELECT mass_api.read_important_day('10000000-0000-4000-8000-000000000001','2026-04-24')$q$,'42501','Important Day denies anonymous reads');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT core_test.expect_error($q$SELECT mass_api.read_important_day('10000000-0000-4000-8000-000000000002','2026-04-24')$q$,'42501','Important Day denies Teacher foreign-centre reads');
SET LOCAL ROLE mass_core_owner;
SELECT core_test.assert_true((SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='mass_core.important_day_actions'::regclass),'Important Day receipts force RLS');
SELECT core_test.expect_error($q$UPDATE mass_core.important_day_actions SET celebration_name='tampered'$q$,'55000','Important Day receipts are immutable');
ROLLBACK;
