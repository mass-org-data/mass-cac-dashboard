BEGIN;
SET LOCAL ROLE mass_core_owner;
UPDATE mass_activation.features SET enabled=true,approval_reference='Synthetic Morarji roster test'
 WHERE feature IN ('registration','morarji');
RESET ROLE;

SELECT core_test.assert_true(
 NOT has_function_privilege('anon','mass_api.morarji_roster_page(uuid,uuid[],boolean,text,text,boolean,integer,integer)','EXECUTE')
 AND NOT has_function_privilege('service_role','mass_api.save_morarji_outcome(uuid,uuid,uuid,uuid,bigint,uuid,bigint,boolean,boolean,boolean,boolean)','EXECUTE')
 AND NOT has_function_privilege('authenticated','mass_api.add_morarji_member(uuid,uuid)','EXECUTE')
 AND NOT has_function_privilege('authenticated','mass_api.record_morarji(uuid,boolean,boolean,boolean,bigint)','EXECUTE')
 AND NOT has_table_privilege('authenticated','mass_core.morarji_save_receipts','SELECT,INSERT,UPDATE,DELETE')
 AND to_regclass('mass_core.programme_cohorts') IS NULL
 AND NOT EXISTS(SELECT FROM information_schema.columns WHERE table_schema='mass_core' AND table_name='morarji_outcomes' AND column_name='school_name'),
 'Morarji roster and receipts retain their scope and retired schema stays absent');

CREATE FUNCTION core_test.morarji_page(centres uuid[], training boolean, query text, amount integer DEFAULT 10, year uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql AS $$
 SELECT mass_api.morarji_roster_page(coalesce(year,(SELECT id FROM mass_core.academic_years WHERE status='Active')),centres,training,query,'student',false,0,amount)
$$;
CREATE FUNCTION core_test.morarji_edit(request uuid, learner text, applied boolean, appeared boolean, passed boolean, expected bigint,
 confirm boolean DEFAULT false, existing uuid DEFAULT NULL, year uuid DEFAULT NULL)
RETURNS void LANGUAGE sql AS $$
 SELECT mass_api.save_morarji_outcome(request,coalesce(year,(SELECT id FROM mass_core.academic_years WHERE status='Active')),
  i.child_id,i.enrolment_id,1,existing,expected,applied,appeared,passed,confirm)
 FROM core_test.ids i WHERE i.label=learner
$$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004"}',true);
INSERT INTO core_test.ids(label,child_id,enrolment_id)
SELECT 'morarji-a',child_id,enrolment_id
FROM mass_api.register_student('10000000-0000-4000-8000-000000000001','5','Morning',
 (SELECT starts_on FROM mass_core.academic_years WHERE status='Active'),'Synthetic Roster Alpha','Girl');
INSERT INTO core_test.ids(label,child_id,enrolment_id)
SELECT 'morarji-b',child_id,enrolment_id
FROM mass_api.register_student('10000000-0000-4000-8000-000000000002','5','Evening',
 (SELECT starts_on FROM mass_core.academic_years WHERE status='Active'),'Synthetic Roster Bravo','Boy');
INSERT INTO core_test.ids(label,child_id,enrolment_id)
SELECT 'morarji-grade4',child_id,enrolment_id
FROM mass_api.register_student('10000000-0000-4000-8000-000000000001','4','Morning',
 (SELECT starts_on FROM mass_core.academic_years WHERE status='Active'),'Synthetic Roster Grade Four','Girl');

SELECT core_test.assert_true(
 (core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002']::uuid[],false,'Synthetic Roster',1)->>'total')::integer=2
 AND jsonb_array_length(core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002']::uuid[],false,'Synthetic Roster',1)->'rows')=1,
 'Leadership can page across centres and sees Grade 5 only');

SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
SELECT core_test.expect_error($q$SELECT core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000002']::uuid[],false,'Synthetic Roster')$q$,'42501','Teacher cannot load foreign-centre students');
SELECT core_test.expect_error($q$SELECT core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],false,'Synthetic Roster',500)$q$,'42501','Teacher cannot request a Leadership export');
SELECT core_test.expect_error($q$SELECT core_test.morarji_edit(gen_random_uuid(),'morarji-b',true,NULL,NULL,0)$q$,'42501','Teacher cannot create in an unassigned centre');
SELECT core_test.expect_error($q$SELECT core_test.morarji_edit(gen_random_uuid(),'morarji-grade4',true,NULL,NULL,0)$q$,'PT409','Grade 4 cannot be added');
SELECT core_test.expect_error($q$SELECT core_test.morarji_edit(gen_random_uuid(),'morarji-a',true,false,true,0)$q$,'22023','invalid child stages reject the entire submission');
SELECT core_test.assert_true(
 (core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],false,'Synthetic Roster Alpha')#>>'{rows,0,membership}') IS NULL
 AND (core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],true,'Synthetic Roster Alpha')->>'total')::int=0,
 'invalid outcome leaves no membership and Applied-only roster omits this student');

SELECT core_test.morarji_edit('ad000000-0000-4000-8000-000000000001','morarji-a',true,true,false,0);
SELECT core_test.morarji_edit('ad000000-0000-4000-8000-000000000001','morarji-a',true,true,false,0);
SELECT core_test.expect_error($q$SELECT core_test.morarji_edit('ad000000-0000-4000-8000-000000000001','morarji-a',true,NULL,NULL,0)$q$,'PT409','request replay with different contents is rejected');
SELECT core_test.assert_true(
 (core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],true,'Synthetic Roster Alpha')#>>'{rows,0,version}')::int=1
 AND (core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],true,'Synthetic Roster Alpha')#>>'{rows,0,passed}')::boolean=false,
 'Teacher can create membership and outcome with one write; retry changes nothing');

DO $verify$
DECLARE page jsonb; membership uuid; ident text;
BEGIN
 page:=core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],true,'Synthetic Roster Alpha');
 membership:=(page#>>'{rows,0,membership}')::uuid;
 ident:=page#>>'{rows,0,student_id}';
 PERFORM core_test.assert_true(
  core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],true,ident)->>'total'='1'
  AND (page#>>'{rows,0,id}')::uuid=(SELECT child_id FROM core_test.ids WHERE label='morarji-a'),
  'searchable display ID is separate from relational identity');
 PERFORM core_test.expect_error(format('SELECT core_test.morarji_edit(gen_random_uuid(),%L,false,NULL,NULL,1,false,%L)','morarji-a',membership),
  '23514','clearing recorded Appeared and Passed requires confirmation');
 PERFORM core_test.morarji_edit(gen_random_uuid(),'morarji-a',false,NULL,NULL,1,true,membership);
 PERFORM core_test.expect_error(format('SELECT core_test.morarji_edit(gen_random_uuid(),%L,true,NULL,NULL,1,true,%L)','morarji-a',membership),
  'PT409','stale correction rejected');
 PERFORM core_test.assert_true(
  core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],true,ident)->>'total'='0'
  AND core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],false,ident)#>>'{rows,0,passed}' IS NULL,
  'confirmed clear removes both downstream values and filters the row out of training');
END;
$verify$;

SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003"}',true);
SELECT core_test.assert_true(
 core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],false,'Synthetic Roster')->>'total'='1',
 'Cluster Officer can read their assigned roster including a student marked No');
SELECT core_test.expect_error($q$SELECT core_test.morarji_edit(gen_random_uuid(),'morarji-b',true,NULL,NULL,0)$q$,'42501','Cluster Officer cannot write in a foreign centre');

SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004"}',true);
DO $verify$
DECLARE other_year uuid;
BEGIN
 SELECT id INTO other_year FROM mass_core.academic_years WHERE status='Inactive' AND starts_on>(SELECT starts_on FROM mass_core.academic_years WHERE status='Active') ORDER BY starts_on LIMIT 1;
 IF other_year IS NULL THEN RAISE EXCEPTION 'Future academic year fixture missing'; END IF;
 PERFORM core_test.assert_true(
  core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],false,'Synthetic Roster Alpha',10,other_year)#>>'{rows,0,membership}' IS NULL,
  'outcomes are isolated by academic year');
 PERFORM core_test.expect_error(format('SELECT core_test.morarji_edit(gen_random_uuid(),%L,true,NULL,NULL,0,false,NULL,%L)','morarji-a',other_year),
  '23514','inactive year blocks a new membership');
END;
$verify$;

SELECT set_config('core_test.original_morarji_year',(SELECT id::text FROM mass_core.academic_years WHERE status='Active'),true);
SET LOCAL ROLE mass_core_owner;
UPDATE mass_core.academic_years SET status='Inactive' WHERE status='Active';
UPDATE mass_core.academic_years SET status='Active' WHERE id=(
 SELECT id FROM mass_core.academic_years WHERE starts_on>(SELECT starts_on FROM mass_core.academic_years WHERE id=current_setting('core_test.original_morarji_year')::uuid)
 ORDER BY starts_on LIMIT 1);
SET CONSTRAINTS ALL IMMEDIATE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
DO $history$
DECLARE y uuid:=current_setting('core_test.original_morarji_year')::uuid; membership uuid;
BEGIN
 membership:=(core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],false,'Synthetic Roster Alpha',10,y)#>>'{rows,0,membership}')::uuid;
 PERFORM core_test.morarji_edit(gen_random_uuid(),'morarji-a',true,NULL,NULL,2,false,membership,y);
 PERFORM core_test.assert_true(
  core_test.morarji_page(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],true,'Synthetic Roster Alpha',10,y)#>>'{rows,0,version}'='3',
  'Teacher can correct an existing record in an inactive academic year');
END;
$history$;
ROLLBACK;
