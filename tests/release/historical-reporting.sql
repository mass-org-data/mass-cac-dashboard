-- Isolated synthetic fixtures only. All fixture changes roll back.
BEGIN;
RESET ROLE;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004"}',true);
SET LOCAL ROLE authenticated;
CREATE TEMP TABLE history_metric_before AS SELECT mass_api.annual_learning_metrics_v2(
 ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],(SELECT id FROM mass_core.academic_years WHERE starts_on='2026-04-01')) value;
RESET ROLE;
CREATE TEMP TABLE history_learner AS
 SELECT e.* FROM mass_core.enrolments e WHERE e.centre_id='10000000-0000-4000-8000-000000000001'
 AND e.starts_on<='2026-10-01' AND coalesce(e.ends_before,'infinity')>'2026-11-01'
 AND NOT EXISTS(SELECT FROM mass_core.attendance_records a WHERE a.child_id=e.child_id AND a.session_type='Activity Day') LIMIT 1;
GRANT SELECT ON history_learner TO authenticated;
SELECT core_test.assert_true((SELECT count(*)=1 FROM history_learner),'activity fixture has a verified enrolment');
ALTER TABLE mass_import.monthly_activity_history DISABLE TRIGGER USER;
INSERT INTO mass_import.monthly_activity_history(source_row_id,source_sha256,payload_hmac,reporting_month,child_id,enrolment_id,centre_id,shift_code,grade_label,cultural_1,cultural_2,sports_1,sports_2)
 SELECT (SELECT id FROM mass_foundation.source_rows LIMIT 1),repeat('a',64),repeat('a',64),'2026-10-01',child_id,id,centre_id,shift_code,grade_label,true,false,NULL,false FROM history_learner;
ALTER TABLE mass_import.monthly_activity_history ENABLE TRIGGER USER;
SET LOCAL ROLE authenticated;
SELECT core_test.assert_true((SELECT (r->>'historical_expected')::int=3 AND (r->>'historical_missing')::int=1
 AND (r->>'engagement_present')::int=(b.value->>'engagement_present')::int+1
 AND (r->>'engagement_expected')::int=(b.value->>'engagement_expected')::int+3
 FROM history_metric_before b,LATERAL(SELECT mass_api.annual_learning_metrics_v2(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],
 (SELECT id FROM mass_core.academic_years WHERE starts_on='2026-04-01'))r)x),'activity includes Yes and No, excludes unknown blanks');
RESET ROLE;
ALTER TABLE mass_core.attendance_records DISABLE TRIGGER USER;
INSERT INTO mass_core.attendance_records(child_id,centre_id,shift_code,enrolment_id,attendance_date,code,session_type,session_subtype)
 SELECT child_id,centre_id,shift_code,id,'2026-10-15','ADA','Activity Day','Cultural Activity 1' FROM history_learner;
ALTER TABLE mass_core.attendance_records ENABLE TRIGGER USER;
SET LOCAL ROLE authenticated;
SELECT core_test.assert_true((SELECT (r->>'historical_expected')::int=2
 AND (r->>'engagement_present')::int=(b.value->>'engagement_present')::int
 AND (r->>'engagement_expected')::int=(b.value->>'engagement_expected')::int+3
 FROM history_metric_before b,LATERAL(SELECT mass_api.annual_learning_metrics_v2(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],
 (SELECT id FROM mass_core.academic_years WHERE starts_on='2026-04-01'))r)x),'dated activity takes precedence without double counting the monthly slot');
SELECT core_test.assert_true((SELECT (mass_api.annual_learning_metrics_v2(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],
 (SELECT id FROM mass_core.academic_years WHERE starts_on='2026-04-01'),NULL,CASE WHEN grade_label='10' THEN '9' ELSE '10' END,NULL)->>'historical_expected')::int=0 FROM history_learner),'activity grade filter applies to historical evidence');

CREATE TEMP TABLE history_visit_before AS SELECT mass_api.visit_coverage(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],'2026-10-01','2026-11-01')->'summary'->0 value;
RESET ROLE;
CREATE TEMP TABLE history_visit AS SELECT * FROM mass_core.cluster_officer_visits
 WHERE centre_id='10000000-0000-4000-8000-000000000001' AND visit_date>='2026-10-01' AND visit_date<'2026-11-01' AND status='Completed' LIMIT 1;
SELECT core_test.assert_true((SELECT count(*)=1 FROM history_visit),'visit overlap fixture exists');
ALTER TABLE mass_import.historical_officer_assignments DISABLE TRIGGER USER;
ALTER TABLE mass_import.historical_officer_visits DISABLE TRIGGER USER;
INSERT INTO mass_import.historical_officer_assignments(id,reporting_month,officer_id,centre_id,confirmed_officer_name,confirmed_centre_name,source_row_id,review_file_id,source_sha256,review_sha256,payload_hmac)
 SELECT 'ab000000-0000-4000-8000-000000000001'::uuid,'2026-10-01'::date,officer_id,centre_id,'Synthetic officer','Synthetic centre',
 (SELECT id FROM mass_foundation.source_rows LIMIT 1),(SELECT id FROM mass_foundation.source_files LIMIT 1),repeat('a',64),repeat('a',64),repeat('a',64) FROM history_visit;
INSERT INTO mass_import.historical_officer_visits(id,assignment_id,reporting_month,officer_id,centre_id,source_row_id,source_sha256,review_sha256,payload_hmac,visit_date,shift_code)
 SELECT 'ab000000-0000-4000-8000-000000000002'::uuid,'ab000000-0000-4000-8000-000000000001'::uuid,'2026-10-01'::date,officer_id,centre_id,
 (SELECT id FROM mass_foundation.source_rows LIMIT 1),repeat('a',64),repeat('a',64),repeat('a',64),visit_date,shift_code FROM history_visit
 UNION ALL SELECT 'ab000000-0000-4000-8000-000000000003'::uuid,'ab000000-0000-4000-8000-000000000001'::uuid,'2026-10-01'::date,officer_id,centre_id,
 (SELECT id FROM mass_foundation.source_rows OFFSET 1 LIMIT 1),repeat('a',64),repeat('a',64),repeat('a',64),'2026-10-29'::date,'Evening' FROM history_visit;
ALTER TABLE mass_import.historical_officer_assignments ENABLE TRIGGER USER;
ALTER TABLE mass_import.historical_officer_visits ENABLE TRIGGER USER;
SET LOCAL ROLE authenticated;
SELECT core_test.assert_true((SELECT (r->>'historical_count')::int=1 AND (r->>'evening')::int=(b.value->>'evening')::int+1
 AND (r->>'recorded_count')::int=(b.value->>'recorded_count')::int+1
 FROM history_visit_before b,LATERAL(SELECT mass_api.visit_coverage(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],'2026-10-01','2026-11-01')->'summary'->0 r)x),'historical visits feed the cards exactly once and preserve source counts');
SELECT core_test.assert_true((SELECT (mass_api.dashboard_table_page('visit_centres',ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],
 '{"from":"2026-10-01","until":"2026-11-01"}')->'rows'->0->>'evening')::int=(value->>'evening')::int+1 FROM history_visit_before),'paged centre table uses the same combined coverage');
SET LOCAL ROLE anon;
SELECT core_test.expect_error($q$SELECT mass_api.annual_learning_metrics_v2(ARRAY['10000000-0000-4000-8000-000000000001']::uuid[],NULL)$q$,'42501','anonymous aggregate denied');
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT core_test.expect_error($q$SELECT * FROM mass_import.monthly_activity_history$q$,'42501','raw historical activity remains private');
SELECT core_test.expect_error($q$SELECT * FROM mass_import.historical_officer_visits$q$,'42501','raw historical visits remain private');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001"}',true);
SELECT core_test.expect_error($q$SELECT mass_api.annual_learning_metrics_v2(ARRAY['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002']::uuid[],NULL)$q$,'22023','bounded metric arguments checked before reads');
SELECT core_test.expect_error($q$SELECT mass_api.annual_learning_metrics_v2(ARRAY['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002']::uuid[],(SELECT id FROM mass_core.academic_years WHERE starts_on='2026-04-01'))$q$,'42501','foreign centre activity aggregate denied');
ROLLBACK;
