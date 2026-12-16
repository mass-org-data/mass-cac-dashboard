BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;

-- Additive read API. Existing single-centre callers retain their original contract.
CREATE FUNCTION mass_api.student_learning_page_v2(
 p_kind text,p_centres uuid[],p_year uuid,p_month date,p_round integer,p_shift text,p_grade text,p_gender text,
 p_query text,p_sort text,p_reverse boolean,p_offset integer,p_limit integer
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE starts date; ends date; result jsonb; scope uuid[];
BEGIN
 PERFORM mass_core.require_staff_session();
 PERFORM mass_core.require_operation_enabled('reviewed_reads');
 IF p_centres IS NOT NULL AND (cardinality(p_centres)>1000 OR array_ndims(p_centres)>1
  OR array_position(p_centres,NULL) IS NOT NULL) THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='bounded centre selection required';
 END IF;
 IF p_centres IS NOT NULL AND EXISTS (
  SELECT 1 FROM unnest(p_centres) requested(id) WHERE NOT mass_core.can_read(requested.id)
 ) THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centres required';
 END IF;
 -- Resolve readable centres once. An empty array means no selection, not global access.
 SELECT coalesce(array_agg(c.id ORDER BY c.id),'{}'::uuid[]) INTO scope
 FROM mass_core.centres c
 WHERE (p_centres IS NULL OR c.id=ANY(p_centres)) AND mass_core.can_read(c.id);
 SELECT starts_on,ends_before INTO starts,ends FROM mass_core.academic_years WHERE id=p_year;
 IF starts IS NULL OR p_kind IS NULL OR p_kind NOT IN ('attendance','assessment')
  OR p_query IS NULL OR length(p_query)>160 OR p_sort IS NULL OR p_sort NOT IN ('centre','name','grade','shift','score','present','absent','leave')
  OR p_reverse IS NULL OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 1000000 OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100
  OR (p_shift IS NOT NULL AND p_shift NOT IN ('Morning','Evening'))
  OR (p_grade IS NOT NULL AND p_grade NOT IN ('1','2','3','4','5','6','7','8','9','10'))
  OR (p_gender IS NOT NULL AND p_gender NOT IN ('Girl','Boy','Unknown')) THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='bounded student report selection required';
 END IF;
 IF p_kind='attendance' THEN
  IF p_month IS NULL OR extract(day FROM p_month)<>1 OR p_month<starts OR p_month>=ends THEN
   RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='select a month in the academic year';
  END IF;
  starts:=p_month;
  ends:=least(ends,(p_month+interval '1 month')::date);
 ELSIF p_round IS NULL OR p_round NOT BETWEEN 1 AND 4 THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='select an exam round';
 END IF;
 WITH roster AS MATERIALIZED(
  SELECT e.id,e.child_id,e.centre_id,centre.label AS centre_label,c.student_id,p.full_name,e.grade_label,e.shift_code
  FROM mass_core.enrolments e JOIN mass_core.centres centre ON centre.id=e.centre_id
  JOIN mass_core.children c ON c.id=e.child_id
  LEFT JOIN mass_core.private_child_profiles p ON p.child_id=e.child_id
  WHERE e.centre_id=ANY(scope) AND e.starts_on<ends AND (e.ends_before IS NULL OR e.ends_before>starts)
   AND mass_core.can_read_profile(e.child_id)
   AND (p_shift IS NULL OR e.shift_code=p_shift) AND (p_grade IS NULL OR e.grade_label=p_grade)
   AND (p_gender IS NULL OR coalesce(p.gender_code,'Unknown')=p_gender)
   AND (p_query='' OR strpos(lower(coalesce(p.full_name,'')),lower(btrim(p_query)))>0
    OR strpos(lower(c.student_id),lower(btrim(p_query)))>0 OR strpos(lower(centre.label),lower(btrim(p_query)))>0)
 ), report AS MATERIALIZED(
  SELECT r.id::text AS id,r.centre_id,r.centre_label,r.student_id,r.full_name,r.grade_label,r.shift_code,
   NULL::integer AS quarter,NULL::numeric AS score,NULL::numeric AS max_score,
   CASE WHEN count(a.id)>0 THEN count(DISTINCT a.attendance_date) FILTER(WHERE a.code='P') END AS present,
   CASE WHEN count(a.id)>0 THEN count(DISTINCT a.attendance_date) FILTER(WHERE a.code='A') END AS absent,
   CASE WHEN count(a.id)>0 THEN count(DISTINCT a.attendance_date) FILTER(WHERE a.code='L') END AS leave
  FROM roster r LEFT JOIN mass_core.attendance_records a
   ON a.enrolment_id=r.id AND a.centre_id=r.centre_id AND a.attendance_date>=starts AND a.attendance_date<ends
   AND a.session_type='Classroom' AND a.code IN ('P','A','L')
   AND NOT EXISTS (SELECT 1 FROM mass_core.cac_sessions s WHERE s.centre_id=r.centre_id
    AND s.shift_code=a.shift_code AND s.session_date=a.attendance_date AND NOT s.is_scheduled)
  WHERE p_kind='attendance'
  GROUP BY r.id,r.centre_id,r.centre_label,r.student_id,r.full_name,r.grade_label,r.shift_code
  UNION ALL
  SELECT r.id::text||':'||d.id::text,r.centre_id,r.centre_label,r.student_id,r.full_name,r.grade_label,r.shift_code,
   p_round,a.score,d.max_score,NULL::bigint,NULL::bigint,NULL::bigint
  FROM roster r CROSS JOIN (
   SELECT d.id,d.max_score FROM mass_core.assessment_definitions d JOIN mass_core.assessment_periods q ON q.id=d.period_id
   WHERE q.academic_year_id=p_year AND q.quarter=p_round AND d.max_score=25
  ) d
  LEFT JOIN mass_core.assessment_results a ON a.definition_id=d.id AND a.enrolment_id=r.id AND a.centre_id=r.centre_id
  WHERE p_kind='assessment'
 ), sort_keys AS (
  SELECT report.*,
   CASE p_sort WHEN 'centre' THEN lower(centre_label) WHEN 'name' THEN lower(full_name) WHEN 'shift' THEN shift_code END AS sort_text,
   CASE p_sort WHEN 'grade' THEN CASE WHEN grade_label ~ '^[0-9]+$' THEN grade_label::numeric END
    WHEN 'score' THEN score WHEN 'present' THEN present WHEN 'absent' THEN absent WHEN 'leave' THEN leave END AS sort_number
  FROM report
 ), page AS (
  SELECT * FROM sort_keys ORDER BY
   CASE WHEN NOT p_reverse THEN sort_text END ASC NULLS LAST,CASE WHEN p_reverse THEN sort_text END DESC NULLS LAST,
   CASE WHEN NOT p_reverse THEN sort_number END ASC NULLS LAST,CASE WHEN p_reverse THEN sort_number END DESC NULLS LAST,
   student_id,id OFFSET p_offset LIMIT p_limit
 )
 SELECT jsonb_build_object('total',(SELECT count(*) FROM report),'rows',
  (SELECT coalesce(jsonb_agg(to_jsonb(page)-ARRAY['sort_text','sort_number']),'[]'::jsonb) FROM page)) INTO result;
 RETURN result;
END;$$;

DO $capability$
DECLARE definition text;
BEGIN
 definition:=pg_get_functiondef('mass_api.get_attendance_register_capabilities()'::regprocedure);
 IF strpos(definition,'''student_learning_reports'',true')=0 THEN RAISE EXCEPTION 'Expected student reporting capability';END IF;
 EXECUTE replace(definition,'''student_learning_reports'',true',
  '''student_learning_reports'',true,''student_learning_all_centres'',true');
END;$capability$;
REVOKE ALL ON FUNCTION mass_api.student_learning_page_v2(text,uuid[],uuid,date,integer,text,text,text,text,text,boolean,integer,integer) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION mass_api.student_learning_page_v2(text,uuid[],uuid,date,integer,text,text,text,text,text,boolean,integer,integer) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
