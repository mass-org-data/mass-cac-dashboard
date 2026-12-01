-- Reporting only: retain immutable source evidence, unknown dates/statuses, and existing write APIs.
BEGIN;
SET LOCAL ROLE mass_core_owner;

CREATE FUNCTION mass_api.annual_learning_metrics_v2(p_centres uuid[],p_year uuid,p_shift text DEFAULT NULL,p_grade text DEFAULT NULL,p_gender text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE starts date;ends date;result jsonb;c uuid;
BEGIN
 PERFORM mass_core.require_staff_session();
 IF p_centres IS NULL OR cardinality(p_centres) NOT BETWEEN 1 AND 100 OR p_year IS NULL THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='bounded annual metric scope required';END IF;
 FOREACH c IN ARRAY p_centres LOOP IF c IS NULL OR NOT mass_core.can_read(c) THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centre scope required';END IF;END LOOP;
 IF (p_shift IS NOT NULL AND p_shift NOT IN ('Morning','Evening')) OR (p_grade IS NOT NULL AND p_grade !~ '^(10|[1-9])$')
  OR (p_gender IS NOT NULL AND p_gender NOT IN ('Girl','Boy','Unknown')) THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='invalid annual metric filter';END IF;
 SELECT starts_on,ends_before INTO starts,ends FROM mass_core.academic_years WHERE id=p_year;
 IF starts IS NULL THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='configured academic year required';END IF;
 WITH sc AS MATERIALIZED(SELECT DISTINCT unnest(p_centres) id),
 dated AS MATERIALIZED(
  SELECT a.child_id,a.centre_id,a.shift_code,date_trunc('month',a.attendance_date)::date month_key,a.session_subtype,
   a.code='ADP' present,false historical
  FROM mass_core.attendance_records a JOIN mass_core.enrolments e ON e.id=a.enrolment_id
  LEFT JOIN mass_core.private_child_profiles p ON p.child_id=a.child_id
  WHERE a.centre_id=ANY(p_centres) AND a.attendance_date>=starts AND a.attendance_date<ends
   AND a.session_type='Activity Day' AND a.code IN ('ADP','ADA')
   AND (p_shift IS NULL OR a.shift_code=p_shift) AND (p_grade IS NULL OR e.grade_label=p_grade)
   AND (p_gender IS NULL OR coalesce(p.gender_code,'Unknown')=p_gender)),
 history AS MATERIALIZED(
  SELECT h.child_id,h.centre_id,h.shift_code,h.reporting_month month_key,s.subtype,s.present,true historical
  FROM mass_import.monthly_activity_history h
  LEFT JOIN mass_core.private_child_profiles p ON p.child_id=h.child_id
  CROSS JOIN LATERAL(VALUES ('Cultural Activity 1',h.cultural_1),('Cultural Activity 2',h.cultural_2),
   ('Sports Activity 1',h.sports_1),('Sports Activity 2',h.sports_2))s(subtype,present)
  WHERE h.centre_id=ANY(p_centres) AND h.reporting_month>=starts AND h.reporting_month<ends
   AND (p_shift IS NULL OR h.shift_code=p_shift) AND (p_grade IS NULL OR h.grade_label=p_grade)
   AND (p_gender IS NULL OR coalesce(p.gender_code,'Unknown')=p_gender)
   -- A dated register is authoritative for this child's monthly activity slot, even after a grade change.
   AND NOT EXISTS(SELECT 1 FROM mass_core.attendance_records a WHERE a.child_id=h.child_id AND a.centre_id=h.centre_id
    AND a.shift_code=h.shift_code AND a.session_type='Activity Day' AND a.code IN ('ADP','ADA')
    AND a.attendance_date>=h.reporting_month AND a.attendance_date<(h.reporting_month+interval '1 month')::date
    AND a.session_subtype=s.subtype)),
 activity AS MATERIALIZED(SELECT centre_id,month_key,present,historical FROM dated UNION ALL SELECT centre_id,month_key,present,historical FROM history),
 scores AS MATERIALIZED(
  SELECT a.centre_id,a.score FROM mass_core.assessment_results a
  JOIN mass_core.assessment_definitions d ON d.id=a.definition_id JOIN mass_core.assessment_periods q ON q.id=d.period_id
  JOIN mass_core.enrolments e ON e.id=a.enrolment_id LEFT JOIN mass_core.private_child_profiles p ON p.child_id=a.child_id
  WHERE a.centre_id=ANY(p_centres) AND q.academic_year_id=p_year AND a.score IS NOT NULL
   AND (p_shift IS NULL OR a.shift_code=p_shift) AND (p_grade IS NULL OR e.grade_label=p_grade)
   AND (p_gender IS NULL OR coalesce(p.gender_code,'Unknown')=p_gender)),
 centre_metrics AS MATERIALIZED(
  SELECT sc.id,
   (SELECT count(*) FROM activity a WHERE a.centre_id=sc.id AND present IS TRUE) engagement_present,
   (SELECT count(present) FROM activity a WHERE a.centre_id=sc.id) engagement_expected,
   (SELECT count(present) FROM activity a WHERE a.centre_id=sc.id AND historical) historical_expected,
   (SELECT count(*) FROM activity a WHERE a.centre_id=sc.id AND historical AND present IS NULL) historical_missing,
   (SELECT count(*) FROM scores a WHERE a.centre_id=sc.id) score_n,
   (SELECT avg(score) FROM scores a WHERE a.centre_id=sc.id) score_mean FROM sc),
 totals AS(SELECT sum(engagement_present) ep,sum(engagement_expected) ee,sum(historical_expected) he,
   sum(historical_missing) hm,sum(score_n) sn,(SELECT avg(score) FROM scores) sm FROM centre_metrics)
 SELECT jsonb_build_object('engagement_present',coalesce(ep,0),'engagement_expected',coalesce(ee,0),
  'engagement_rate',CASE WHEN ee>0 THEN 100.0*ep/ee END,'historical_expected',coalesce(he,0),'historical_missing',coalesce(hm,0),
  'activity_months',(SELECT coalesce(jsonb_agg(m ORDER BY m),'[]'::jsonb) FROM(SELECT DISTINCT to_char(month_key,'YYYY-MM')m FROM activity WHERE present IS NOT NULL)x),
  'score_n',coalesce(sn,0),'score_mean',sm,'centres',
  (SELECT coalesce(jsonb_agg(jsonb_build_object('centre_id',id,'engagement_present',engagement_present,
   'engagement_expected',engagement_expected,'historical_expected',historical_expected,'historical_missing',historical_missing,
   'engagement_rate',CASE WHEN engagement_expected>0 THEN 100.0*engagement_present/engagement_expected END,
   'score_n',score_n,'score_mean',score_mean) ORDER BY id),'[]'::jsonb) FROM centre_metrics)) INTO result FROM totals;
 RETURN result;
END;$$;
REVOKE ALL ON FUNCTION mass_api.annual_learning_metrics_v2(uuid[],uuid,text,text,text) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION mass_api.annual_learning_metrics_v2(uuid[],uuid,text,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION mass_api.annual_learning_metrics(p_centres uuid[],p_year uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN RETURN mass_api.annual_learning_metrics_v2(p_centres,p_year);END;$$;

CREATE OR REPLACE FUNCTION mass_api.visit_coverage(p_centres uuid[],p_from date,p_until date,p_officer uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result jsonb;
BEGIN
 PERFORM mass_core.require_staff_session();
 IF NOT mass_core.role_at_least('Cluster Officer') THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='officer visit scope required';END IF;
 IF p_centres IS NULL OR cardinality(p_centres) NOT BETWEEN 1 AND 100
  OR EXISTS(SELECT 1 FROM unnest(p_centres)c WHERE c IS NULL OR NOT mass_core.can_read(c)) THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centre read required';END IF;
 IF p_from IS NULL OR p_until IS NULL OR NOT isfinite(p_from) OR NOT isfinite(p_until)
  OR extract(day FROM p_from)<>1 OR p_until<>(p_from+interval '1 month')::date THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='one calendar month required';END IF;
 WITH sc AS MATERIALIZED(SELECT DISTINCT unnest(p_centres) id),
 operational AS MATERIALIZED(SELECT v.* FROM mass_core.cluster_officer_visits v
  WHERE v.centre_id=ANY(p_centres) AND v.visit_date>=p_from AND v.visit_date<p_until),
 facts AS MATERIALIZED(
  SELECT centre_id,officer_id,shift_code,status='Completed' counted,false historical FROM operational
  UNION ALL
  SELECT h.centre_id,h.officer_id,h.shift_code,true,true FROM mass_import.historical_officer_visits h
  WHERE h.centre_id=ANY(p_centres) AND h.visit_date>=p_from AND h.visit_date<p_until
   AND NOT EXISTS(SELECT 1 FROM operational v WHERE v.centre_id=h.centre_id AND v.officer_id=h.officer_id
    AND v.shift_code=h.shift_code AND v.visit_date=h.visit_date)),
 assignment_keys AS MATERIALIZED(
  SELECT d.centre_id,d.staff_member_id officer_id FROM mass_core.officer_assignments a
   JOIN mass_core.centre_staff_assignments d ON d.id=a.directory_assignment_id
   WHERE d.centre_id=ANY(p_centres) AND a.starts_on<p_until AND (a.ends_before IS NULL OR a.ends_before>p_from)
  UNION SELECT h.centre_id,h.officer_id FROM mass_import.historical_officer_assignments h
   WHERE h.centre_id=ANY(p_centres) AND h.reporting_month=p_from
  UNION SELECT centre_id,officer_id FROM facts),
 counts AS MATERIALIZED(SELECT centre_id,officer_id,
  count(*) FILTER(WHERE counted AND shift_code='Morning') morning,count(*) FILTER(WHERE counted AND shift_code='Evening') evening,
  count(*) recorded_count,count(*) FILTER(WHERE historical) historical_count,
  count(*) FILTER(WHERE historical AND shift_code='Morning') historical_morning,
  count(*) FILTER(WHERE historical AND shift_code='Evening') historical_evening,
  count(*) FILTER(WHERE counted AND NOT historical) completed_count FROM facts GROUP BY centre_id,officer_id),
 eligible AS MATERIALIZED(SELECT sc.id FROM sc WHERE p_officer IS NULL
  OR EXISTS(SELECT 1 FROM assignment_keys a WHERE a.centre_id=sc.id AND a.officer_id=p_officer)),
 centre_counts AS(SELECT c.centre_id,sum(c.morning) morning,sum(c.evening) evening,sum(c.recorded_count) recorded_count,
  sum(c.historical_count) historical_count,sum(c.completed_count) completed_count,
  sum(c.historical_morning) historical_morning,sum(c.historical_evening) historical_evening FROM counts c
  WHERE p_officer IS NULL OR c.officer_id=p_officer GROUP BY c.centre_id),
 summary AS(SELECT e.id centre_id,coalesce(c.morning,0) morning,coalesce(c.evening,0) evening,2 target_morning,2 target_evening,
  coalesce(c.morning,0)>=2 AND coalesce(c.evening,0)>=2 achieved,coalesce(c.recorded_count,0) recorded_count,
  coalesce(c.historical_count,0) historical_count,coalesce(c.completed_count,0) completed_count,
  coalesce(c.historical_morning,0) historical_morning,coalesce(c.historical_evening,0) historical_evening
  FROM eligible e LEFT JOIN centre_counts c ON c.centre_id=e.id),
 officers AS(SELECT a.centre_id,a.officer_id,s.display_name label,coalesce(c.morning,0) morning,coalesce(c.evening,0) evening,
  2 target_morning,2 target_evening,coalesce(c.recorded_count,0) recorded_count,coalesce(c.historical_count,0) historical_count,
  coalesce(c.completed_count,0) completed_count FROM assignment_keys a JOIN mass_core.staff_members s ON s.id=a.officer_id
  LEFT JOIN counts c ON c.centre_id=a.centre_id AND c.officer_id=a.officer_id)
 SELECT jsonb_build_object('summary',(SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.centre_id),'[]'::jsonb) FROM summary s),
  'officers',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.centre_id,o.officer_id),'[]'::jsonb) FROM officers o)) INTO result;
 RETURN result;
END;$$;

-- The existing paged tables already read visit_coverage. Respect the officer and shift filters there too.
DO $patch$
DECLARE d text;updated text;
BEGIN
 d:=pg_get_functiondef('mass_api.dashboard_table_page(text,uuid[],jsonb,text,text,boolean,integer,integer)'::regprocedure);
 updated:=replace(d,$old$(x->>'achieved')::boolean achieved FROM jsonb_array_elements(coverage->'summary')$old$,
  $new$CASE shift_filter WHEN 'Morning' THEN (x->>'morning')::integer>=2 WHEN 'Evening' THEN (x->>'evening')::integer>=2 ELSE (x->>'achieved')::boolean END achieved FROM jsonb_array_elements(coverage->'summary')$new$);
 IF updated=d THEN RAISE EXCEPTION 'visit centre filter patch did not match';END IF;
 d:=updated;
 updated:=replace(d,$old$FROM jsonb_array_elements(coverage->'officers')x GROUP BY (x->>'officer_id')::uuid$old$,
  $new$FROM jsonb_array_elements(coverage->'officers')x WHERE officer IS NULL OR (x->>'officer_id')::uuid=officer GROUP BY (x->>'officer_id')::uuid$new$);
 IF updated=d THEN RAISE EXCEPTION 'visit officer filter patch did not match';END IF;
 EXECUTE updated;
END;$patch$;
NOTIFY pgrst,'reload schema';
COMMIT;
