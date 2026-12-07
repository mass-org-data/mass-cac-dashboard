BEGIN;
SET LOCAL ROLE mass_core_owner;
UPDATE mass_activation.features SET enabled=true,approval_reference='Synthetic combined event and student reports'
WHERE feature IN ('attendance_entry','reviewed_reads');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);

DO $test$
DECLARE
 centre uuid:='10000000-0000-4000-8000-000000000001';
 year_id uuid:='20000000-0000-4000-8000-000000000001';
 event_day date:='2026-04-22';
 request_id uuid:='a4000000-0000-4000-8000-000000000001';
 register jsonb; marks jsonb; summary jsonb; report jsonb; changed integer;
BEGIN
 register:=mass_api.read_combined_student_session(centre,event_day,'Monthly Meeting',NULL);
 SELECT jsonb_object_agg(shift,rows) INTO marks FROM (
  SELECT shift,coalesce((SELECT jsonb_agg(jsonb_build_object('enrolment',r->'id','code',CASE WHEN shift='Morning' THEN 'P' ELSE 'A' END))
   FROM jsonb_array_elements(register->'roster') r WHERE r->>'shift'=shift),'[]'::jsonb) AS rows
  FROM (VALUES ('Morning'),('Evening')) shifts(shift)
 ) data;
 IF jsonb_array_length(marks->'Morning')=0 OR jsonb_array_length(marks->'Evening')=0 THEN
  RAISE EXCEPTION 'Synthetic fixture must contain students from both shifts';
 END IF;
 BEGIN
  PERFORM mass_api.save_combined_student_session(request_id,centre,event_day,'Monthly Meeting',NULL,
   jsonb_set((register->>'token')::jsonb,'{Evening}','"stale"')::text,marks,'Synthetic meeting');
  RAISE EXCEPTION 'Expected stale Evening token';
 EXCEPTION WHEN SQLSTATE 'PT409' THEN NULL;
 END;
 IF (mass_api.read_combined_student_session(centre,event_day,'Monthly Meeting',NULL)->>'recorded')::integer<>0 THEN
  RAISE EXCEPTION 'Morning write survived rollback after the Evening conflict';
 END IF;
 changed:=mass_api.save_combined_student_session(request_id,centre,event_day,'Monthly Meeting',NULL,register->>'token',marks,'Synthetic meeting');
 IF changed<>jsonb_array_length(register->'roster') OR
  mass_api.save_combined_student_session(request_id,centre,event_day,'Monthly Meeting',NULL,register->>'token',marks,'Synthetic meeting')<>changed THEN
  RAISE EXCEPTION 'Combined save or retry did not preserve the full roster';
 END IF;
 summary:=mass_api.attendance_register_page_v3(ARRAY[centre],'2026-04-01','2026-05-01',NULL,NULL,NULL,0,100,'date',true,'');
 IF (SELECT count(*) FROM jsonb_array_elements(summary->'rows') r WHERE r->>'session_type'='Monthly Meeting' AND r->>'attendance_date'=event_day::text)<>1
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(summary->'rows') r WHERE r->>'session_type'='Monthly Meeting'
   AND r->>'attendance_date'=event_day::text AND r->>'shift_code'='Both shifts' AND (r->>'recorded')::integer=changed) THEN
  RAISE EXCEPTION 'Combined meeting should be a single centre event with both rosters counted';
 END IF;
 report:=mass_api.student_learning_page('attendance',centre,year_id,'2026-04-01',NULL,NULL,NULL,NULL,'','present',true,0,1);
 IF jsonb_array_length(report->'rows')<>1 OR (report->>'total')::int<=1 THEN RAISE EXCEPTION 'Attendance report must page its roster'; END IF;
 report:=mass_api.student_learning_page('assessment',centre,year_id,NULL,1,NULL,NULL,NULL,'','score',false,0,100);
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(report->'rows') r WHERE r->>'score' IS NULL)
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(report->'rows') r WHERE r->>'score' IS NOT NULL AND (r->>'max_score')::int=25) THEN
  RAISE EXCEPTION 'Assessment report must retain both recorded and missing marks';
 END IF;
END;$test$;

SET LOCAL ROLE anon;
SELECT core_test.expect_error($q$SELECT mass_api.student_learning_page('assessment','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',NULL,1,NULL,NULL,NULL,'','name',false,0,10)$q$,'42501','student reports reject anonymous access');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT core_test.expect_error($q$SELECT mass_api.student_learning_page('attendance','10000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','2026-04-01',NULL,NULL,NULL,NULL,'','name',false,0,10)$q$,'42501','student reports reject a Teacher foreign centre');
ROLLBACK;
