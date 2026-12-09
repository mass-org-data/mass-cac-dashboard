BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;

CREATE FUNCTION mass_api.student_learning_page(
 p_kind text,p_centre uuid,p_year uuid,p_month date,p_round integer,p_shift text,p_grade text,p_gender text,
 p_query text,p_sort text,p_reverse boolean,p_offset integer,p_limit integer
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE starts date; ends date; result jsonb;
BEGIN
 PERFORM mass_core.require_staff_session();
 PERFORM mass_core.require_operation_enabled('reviewed_reads');
 IF p_centre IS NULL OR NOT mass_core.can_read(p_centre) THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centre required';
 END IF;
 SELECT starts_on,ends_before INTO starts,ends FROM mass_core.academic_years WHERE id=p_year;
 IF starts IS NULL OR p_kind IS NULL OR p_kind NOT IN ('attendance','assessment')
  OR p_query IS NULL OR length(p_query)>160 OR p_sort IS NULL OR p_sort NOT IN ('name','grade','shift','score','present','absent','leave')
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
  SELECT e.id,e.child_id,c.student_id,p.full_name,e.grade_label,e.shift_code
  FROM mass_core.enrolments e JOIN mass_core.children c ON c.id=e.child_id
  LEFT JOIN mass_core.private_child_profiles p ON p.child_id=e.child_id
  WHERE e.centre_id=p_centre AND e.starts_on<ends AND (e.ends_before IS NULL OR e.ends_before>starts)
   AND mass_core.can_read_profile(e.child_id)
   AND (p_shift IS NULL OR e.shift_code=p_shift) AND (p_grade IS NULL OR e.grade_label=p_grade)
   AND (p_gender IS NULL OR coalesce(p.gender_code,'Unknown')=p_gender)
   AND (p_query='' OR strpos(lower(coalesce(p.full_name,'')),lower(btrim(p_query)))>0 OR strpos(lower(c.student_id),lower(btrim(p_query)))>0)
 ), report AS MATERIALIZED(
  SELECT r.id::text AS id,r.student_id,r.full_name,r.grade_label,r.shift_code,
   NULL::integer AS quarter,NULL::numeric AS score,NULL::numeric AS max_score,
   CASE WHEN count(a.id)>0 THEN count(DISTINCT a.attendance_date) FILTER(WHERE a.code='P') END AS present,
   CASE WHEN count(a.id)>0 THEN count(DISTINCT a.attendance_date) FILTER(WHERE a.code='A') END AS absent,
   CASE WHEN count(a.id)>0 THEN count(DISTINCT a.attendance_date) FILTER(WHERE a.code='L') END AS leave
  FROM roster r LEFT JOIN mass_core.attendance_records a
   ON a.enrolment_id=r.id AND a.centre_id=p_centre AND a.attendance_date>=starts AND a.attendance_date<ends
   AND a.session_type='Classroom' AND a.code IN ('P','A','L')
   AND NOT EXISTS (SELECT 1 FROM mass_core.cac_sessions s WHERE s.centre_id=p_centre
    AND s.shift_code=a.shift_code AND s.session_date=a.attendance_date AND NOT s.is_scheduled)
  WHERE p_kind='attendance'
  GROUP BY r.id,r.student_id,r.full_name,r.grade_label,r.shift_code
  UNION ALL
  SELECT r.id::text||':'||d.id::text,r.student_id,r.full_name,r.grade_label,r.shift_code,
   p_round,a.score,d.max_score,NULL::bigint,NULL::bigint,NULL::bigint
  FROM roster r CROSS JOIN (
   SELECT d.id,d.max_score FROM mass_core.assessment_definitions d JOIN mass_core.assessment_periods q ON q.id=d.period_id
   WHERE q.academic_year_id=p_year AND q.quarter=p_round AND d.max_score=25
  ) d
  LEFT JOIN mass_core.assessment_results a ON a.definition_id=d.id AND a.enrolment_id=r.id AND a.centre_id=p_centre
  WHERE p_kind='assessment'
 ), sort_keys AS (
  SELECT report.*,
   CASE p_sort WHEN 'name' THEN lower(full_name) WHEN 'shift' THEN shift_code END AS sort_text,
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

CREATE FUNCTION mass_api.read_combined_student_session(p_centre uuid,p_date date,p_type text,p_subtype text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE morning jsonb; evening jsonb;
BEGIN
 morning:=mass_api.read_student_session_register(p_centre,'Morning',p_date,p_type,p_subtype);
 evening:=mass_api.read_student_session_register(p_centre,'Evening',p_date,p_type,p_subtype);
 RETURN jsonb_build_object(
  'roster',(SELECT coalesce(jsonb_agg(student||jsonb_build_object('shift',shift) ORDER BY shift DESC,student->>'student_id',student->>'id'),'[]'::jsonb)
   FROM (VALUES ('Morning',morning),('Evening',evening)) registers(shift,register)
   CROSS JOIN LATERAL jsonb_array_elements(register->'roster') student),
  'marks',(morning->'marks')||(evening->'marks'),'recorded',(morning->>'recorded')::int+(evening->>'recorded')::int,
  'token',jsonb_build_object('Morning',morning->>'token','Evening',evening->>'token')::text);
END;$$;

CREATE FUNCTION mass_api.save_combined_student_session(
 p_request uuid,p_centre uuid,p_date date,p_type text,p_subtype text,p_token text,p_rows jsonb,p_reason text
) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE shift text; rows_for_shift jsonb; revision text; changed integer:=0;
BEGIN
 PERFORM mass_core.require_staff_session();
 PERFORM mass_core.require_operation_enabled('attendance_entry');
 IF p_request IS NULL OR jsonb_typeof(p_rows) IS DISTINCT FROM 'object'
  OR jsonb_typeof(p_rows->'Morning') IS DISTINCT FROM 'array'
  OR jsonb_typeof(p_rows->'Evening') IS DISTINCT FROM 'array'
  OR jsonb_array_length(p_rows->'Morning')+jsonb_array_length(p_rows->'Evening')=0 THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='both shift rosters are required';
 END IF;
 -- The underlying register functions authorize, version-check and audit each shift.
 -- Both writes share this RPC transaction, so failure of either reverts the other.
 FOREACH shift IN ARRAY ARRAY['Morning','Evening'] LOOP
  rows_for_shift:=p_rows->shift;
  revision:=p_token::jsonb->>shift;
  IF jsonb_array_length(rows_for_shift)=0 THEN
   IF NOT EXISTS(SELECT 1 FROM mass_api.read_student_session_register(p_centre,shift,p_date,p_type,p_subtype) r
    WHERE r->>'token'=revision AND jsonb_array_length(r->'roster')=0) THEN
    RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='student roster changed; reload the register';
   END IF;
  ELSE
   changed:=changed+mass_api.save_student_session_register(md5(p_request::text||'.'||shift)::uuid,
    p_centre,shift,p_date,p_type,p_subtype,revision,rows_for_shift,p_reason);
  END IF;
 END LOOP;
 RETURN changed;
END;$$;

DO $update_register$
DECLARE definition text;
 old_filter text:= $sql$ ),filtered AS MATERIALIZED(SELECT * FROM all_rows WHERE $sql$;
 new_filter text:= $sql$ ),events AS MATERIALIZED(
  SELECT * FROM all_rows WHERE session_type IN ('Classroom','Holiday')
  UNION ALL
  SELECT centre_id,CASE WHEN count(DISTINCT shift_code)>1 THEN 'Both shifts' ELSE min(shift_code) END,
   attendance_date,sum(present)::bigint,sum(eligible)::bigint,sum(recorded)::bigint,
   round(100.0*sum(present)/nullif(sum(recorded),0),1),sum(total)::bigint,
   (array_agg(created_by ORDER BY last_edited_at ASC NULLS LAST,shift_code))[1],
   (array_agg(last_edited_by ORDER BY last_edited_at DESC NULLS LAST,shift_code))[1],
   max(last_edited_at),centre_label,session_type,session_subtype
  FROM all_rows WHERE session_type IN ('Monthly Meeting','Activity Day')
  GROUP BY centre_id,attendance_date,centre_label,session_type,session_subtype
 ),filtered AS MATERIALIZED(SELECT * FROM events WHERE $sql$;
BEGIN
 definition:=pg_get_functiondef('mass_api.attendance_register_page_v3(uuid[],date,date,text,text,text,integer,integer,text,boolean,text)'::regprocedure);
 IF strpos(definition,old_filter)=0 THEN RAISE EXCEPTION 'Unexpected saved attendance register query'; END IF;
 EXECUTE replace(definition,old_filter,new_filter);

 definition:=pg_get_functiondef('mass_api.get_attendance_register_capabilities()'::regprocedure);
 IF strpos(definition,'''student_sessions'',true')=0 THEN RAISE EXCEPTION 'Unexpected attendance register capabilities'; END IF;
 EXECUTE replace(definition,'''student_sessions'',true','''student_sessions'',true,''combined_student_sessions'',true,''student_learning_reports'',true');
END;
$update_register$;

REVOKE ALL ON FUNCTION mass_api.student_learning_page(text,uuid,uuid,date,integer,text,text,text,text,text,boolean,integer,integer),
 mass_api.read_combined_student_session(uuid,date,text,text),
 mass_api.save_combined_student_session(uuid,uuid,date,text,text,text,jsonb,text) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION mass_api.student_learning_page(text,uuid,uuid,date,integer,text,text,text,text,text,boolean,integer,integer),
 mass_api.read_combined_student_session(uuid,date,text,text),
 mass_api.save_combined_student_session(uuid,uuid,date,text,text,text,jsonb,text) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
