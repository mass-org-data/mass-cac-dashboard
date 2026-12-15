BEGIN;
SET LOCAL ROLE mass_core_owner;
UPDATE mass_activation.features SET enabled=true,approval_reference='Isolated all-centre student report test' WHERE feature='reviewed_reads';
RESET ROLE;
CREATE FUNCTION core_test.student_report(kind text,centres uuid[],query text DEFAULT '',sort text DEFAULT 'name',reverse boolean DEFAULT false,offset_rows integer DEFAULT 0,amount integer DEFAULT 100)
RETURNS jsonb LANGUAGE sql AS $$
 SELECT mass_api.student_learning_page_v2(kind,centres,'20000000-0000-4000-8000-000000000001',
  CASE WHEN kind='attendance' THEN '2026-04-01'::date END,CASE WHEN kind='assessment' THEN 1 END,
  NULL,NULL,NULL,query,sort,reverse,offset_rows,amount)
$$;
SELECT core_test.assert_true(
 has_function_privilege('authenticated','mass_api.student_learning_page_v2(text,uuid[],uuid,date,integer,text,text,text,text,text,boolean,integer,integer)','EXECUTE')
 AND NOT has_function_privilege('anon','mass_api.student_learning_page_v2(text,uuid[],uuid,date,integer,text,text,text,text,text,boolean,integer,integer)','EXECUTE')
 AND NOT has_function_privilege('service_role','mass_api.student_learning_page_v2(text,uuid[],uuid,date,integer,text,text,text,text,text,boolean,integer,integer)','EXECUTE'),
 'student reports grant only the authenticated API');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
DO $test$
DECLARE ids uuid[]:=ARRAY['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002']::uuid[];
 kind text; one jsonb; two jsonb; combined jsonb; page1 jsonb; page2 jsonb; old jsonb; filtered jsonb; n integer; item jsonb;
BEGIN
 IF mass_api.get_attendance_register_capabilities()->>'student_learning_all_centres'<>'true' THEN RAISE EXCEPTION 'capability missing';END IF;
 FOREACH kind IN ARRAY ARRAY['attendance','assessment'] LOOP
  one:=core_test.student_report(kind,ids[1:1]); two:=core_test.student_report(kind,ids[2:2]);
  combined:=core_test.student_report(kind,ids);
  IF (combined->>'total')::int<>(one->>'total')::int+(two->>'total')::int OR (two->>'total')::int=0 THEN
   RAISE EXCEPTION '% report did not combine both centre populations',kind;
  END IF;
  old:=mass_api.student_learning_page(kind,ids[1],'20000000-0000-4000-8000-000000000001',
   CASE WHEN kind='attendance' THEN '2026-04-01'::date END,CASE WHEN kind='assessment' THEN 1 END,NULL,NULL,NULL,'','name',false,0,100);
  IF (old->>'total')<>(one->>'total') OR EXISTS(
   SELECT 1 FROM jsonb_array_elements(one->'rows') r
   WHERE NOT (old->'rows') @> jsonb_build_array(r-ARRAY['centre_id','centre_label'])
  ) THEN RAISE EXCEPTION '% single-centre values changed',kind;END IF;
  page1:=core_test.student_report(kind,ids,'','centre',false,0,1);
  page2:=core_test.student_report(kind,ids,'','centre',false,1,1);
  IF jsonb_array_length(page1->'rows')<>1 OR page1#>>'{rows,0,id}'=page2#>>'{rows,0,id}'
   OR page1->>'total'<>combined->>'total' THEN RAISE EXCEPTION 'global paging overlaps or loses total';END IF;
  filtered:=core_test.student_report(kind,ids,one#>>'{rows,0,centre_label}');
  IF (filtered->>'total')::int<>(one->>'total')::int THEN RAISE EXCEPTION 'centre search is not scoped';END IF;
  FOREACH n IN ARRAY ARRAY[1,3,4] LOOP
   PERFORM set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-4000-8000-'||lpad(n::text,12,'0'),'role','authenticated')::text,true);
   combined:=core_test.student_report(kind,NULL);
   IF (combined->>'total')::int=0 THEN RAISE EXCEPTION 'role % has no readable roster',n;END IF;
   FOR item IN SELECT * FROM jsonb_array_elements(combined->'rows') LOOP
    IF NOT mass_core.can_read((item->>'centre_id')::uuid) THEN RAISE EXCEPTION 'role % leaked a foreign centre',n;END IF;
    IF n=1 AND item->>'centre_id'<>ids[1]::text THEN RAISE EXCEPTION 'Teacher scope expanded';END IF;
   END LOOP;
   IF n=1 AND combined->>'total'<>one->>'total' THEN RAISE EXCEPTION 'Teacher all selection differs from assigned centre';END IF;
  END LOOP;
  IF (core_test.student_report(kind,'{}'::uuid[])->>'total')::int<>0 THEN RAISE EXCEPTION 'empty selection expanded to all centres';END IF;
 END LOOP;
END;$test$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT core_test.expect_error($q$SELECT core_test.student_report('attendance',ARRAY['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002']::uuid[])$q$,'42501','mixed Teacher scope is rejected, not silently filtered');
SELECT core_test.expect_error($q$SELECT core_test.student_report('assessment',ARRAY['10000000-0000-4000-8000-000000000002']::uuid[])$q$,'42501','Teacher foreign assessment denied');
SELECT core_test.expect_error($q$SELECT core_test.student_report('attendance',ARRAY[NULL]::uuid[])$q$,'22023','null centre elements rejected');
SELECT core_test.expect_error($q$SELECT core_test.student_report('attendance',NULL,'','name',false,0,101)$q$,'22023','bounded page limit retained');
SELECT core_test.expect_error($q$SELECT core_test.student_report('attendance',NULL,repeat('x',161))$q$,'22023','bounded search retained');
SET LOCAL ROLE mass_core_owner;
UPDATE mass_activation.features SET enabled=false WHERE feature='reviewed_reads';
SET LOCAL ROLE authenticated;
SELECT core_test.expect_error($q$SELECT core_test.student_report('attendance',NULL)$q$,'42501','all-centre API retains the reviewed-read gate');
SET LOCAL ROLE anon;
SELECT core_test.expect_error($q$SELECT core_test.student_report('assessment',NULL)$q$,'42501','anonymous all-centre reads denied');
ROLLBACK;
