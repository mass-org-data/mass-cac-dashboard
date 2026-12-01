BEGIN;
RESET ROLE;
CREATE TEMP TABLE old_morarji AS SELECT m.*,e.grade_label,(SELECT count(DISTINCT z.child_id) FROM mass_core.cohort_memberships z WHERE z.centre_id=m.centre_id AND z.academic_year_id=m.academic_year_id) expected_count FROM mass_core.cohort_memberships m
 JOIN mass_core.enrolments e ON e.id=m.enrolment_id LIMIT 1;
SELECT core_test.assert_true((SELECT count(*)=1 FROM old_morarji),'explicit membership fixture exists');
-- Synthetic-only grade change; no hosted records or schema guards are modified.
ALTER TABLE mass_core.enrolments DISABLE TRIGGER USER;
UPDATE mass_core.enrolments SET grade_label='6' WHERE id=(SELECT enrolment_id FROM old_morarji);
ALTER TABLE mass_core.enrolments ENABLE TRIGGER USER;
GRANT SELECT ON old_morarji TO authenticated;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004"}',true);
SELECT core_test.assert_true((SELECT (x->>'members')::int=f.expected_count
 FROM old_morarji f JOIN mass_core.academic_years y ON y.id=f.academic_year_id,
 LATERAL jsonb_array_elements(mass_api.reviewed_chart_metrics(ARRAY[f.centre_id],y.ends_before-1,(y.ends_before-interval '1 month')::date,y.ends_before,y.id)->'morarji') x
 WHERE x->>'academicYear'=f.academic_year_id::text),'historical membership contributes independently of current grade');
SELECT core_test.assert_true((SELECT EXISTS(
 SELECT 1 FROM jsonb_array_elements(mass_api.morarji_roster_page(f.academic_year_id,ARRAY[f.centre_id],false,'','student',false,0,500)->'rows') r
 WHERE r->>'membership'=f.id::text AND r->>'editable'='false') FROM old_morarji f),
 'historical membership remains visible and read-only after a grade change');
RESET ROLE;
SELECT core_test.assert_true((SELECT grade_label='6' FROM mass_core.enrolments WHERE id=(SELECT enrolment_id FROM old_morarji)),'reporting did not rewrite the linked grade');
ROLLBACK;
