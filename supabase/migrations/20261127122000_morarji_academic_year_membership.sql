BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;

LOCK TABLE mass_core.programme_cohorts,mass_core.cohort_memberships IN ACCESS EXCLUSIVE MODE;
DO $validate$
BEGIN
 IF EXISTS(SELECT 1 FROM mass_core.programme_cohorts WHERE academic_year_id IS NULL) THEN
  RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='resolve Morarji cohorts without an academic year before conversion';
 END IF;
 IF EXISTS(
  SELECT 1 FROM mass_core.cohort_memberships m JOIN mass_core.programme_cohorts c ON c.id=m.cohort_id
  GROUP BY m.child_id,c.academic_year_id HAVING count(*)>1
 ) THEN
  RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='resolve duplicate child/year Morarji memberships before conversion';
 END IF;
END;
$validate$;

ALTER TABLE mass_core.cohort_memberships ADD COLUMN academic_year_id uuid REFERENCES mass_core.academic_years(id) ON DELETE RESTRICT;
-- This identity backfill preserves original membership IDs, versions, and audit rows.
ALTER TABLE mass_core.cohort_memberships NO FORCE ROW LEVEL SECURITY;
ALTER TABLE mass_core.cohort_memberships DISABLE TRIGGER guard_write;
ALTER TABLE mass_core.cohort_memberships DISABLE TRIGGER audit_write;
UPDATE mass_core.cohort_memberships m SET academic_year_id=c.academic_year_id FROM mass_core.programme_cohorts c WHERE c.id=m.cohort_id;
ALTER TABLE mass_core.cohort_memberships ENABLE TRIGGER audit_write;
ALTER TABLE mass_core.cohort_memberships ENABLE TRIGGER guard_write;
ALTER TABLE mass_core.cohort_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE mass_core.cohort_memberships ALTER COLUMN academic_year_id SET NOT NULL,
 ADD CONSTRAINT morarji_child_year_key UNIQUE(child_id,academic_year_id);
CREATE INDEX morarji_year_centre ON mass_core.cohort_memberships(academic_year_id,centre_id);

-- Keep the existing report shapes during the cutover. Their former cohort
-- identifiers are now academic year IDs, and labels are derived from dates.
DO $rewrite$
DECLARE entry record; definition text; previous text; unsupported text;
BEGIN
 FOR entry IN SELECT p.oid,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname IN ('mass_api','mass_core') AND p.proname IN
   ('get_references','dashboard_table_page','reviewed_chart_metrics','student_deletion_snapshot','guard_record','guard_attendance_register')
 LOOP
  previous:=pg_get_functiondef(entry.oid);
  definition:=previous;
  CASE entry.proname
  WHEN 'get_references' THEN
   definition:=regexp_replace(definition,$p$ 'programme_cohorts',.*FROM mass_core\.programme_cohorts\)x\),\n$p$,'');
  WHEN 'dashboard_table_page' THEN
   definition:=replace(definition,'pc.id cohort_id,pc.label cohort,pc.academic_year_id',
    'pc.id cohort_id,to_char(pc.starts_on,''YYYY'')||''–''||to_char(pc.ends_before,''YYYY'') cohort,pc.id academic_year_id');
   definition:=replace(definition,'mass_core.programme_cohorts pc ON pc.id=m.cohort_id','mass_core.academic_years pc ON pc.id=m.academic_year_id');
   definition:=replace(definition,'GROUP BY pc.id,pc.label,pc.academic_year_id','GROUP BY pc.id');
   definition:=replace(definition,'m.cohort_id','m.academic_year_id');
   definition:=replace(definition,$p$,'result','school')$p$,$p$,'result')$p$);
   definition:=replace(definition,',o.school_name school','');
   definition:=replace(definition,$p$ OR coalesce(school,'') ILIKE '%'||p_query||'%'$p$,'');
   definition:=replace(definition,$p$    CASE WHEN p_sort='school' AND NOT p_reverse THEN lower(school) END ASC NULLS LAST,CASE WHEN p_sort='school' AND p_reverse THEN lower(school) END DESC NULLS LAST,$p$,'    ');
   definition:=replace(definition,$p$,'school',school$p$,$p$,'version',row_version$p$);
   definition:=replace(definition,$p$'Pending' END result FROM mass_core.cohort_memberships m JOIN mass_core.children$p$,
    $p$'Pending' END result,coalesce(o.row_version,0) row_version FROM mass_core.cohort_memberships m JOIN mass_core.children$p$);
  WHEN 'reviewed_chart_metrics' THEN
   definition:=replace(definition,'c.id cohort_id,c.academic_year_id,c.label cohort',
    'c.id cohort_id,c.id academic_year_id,to_char(c.starts_on,''YYYY'')||''–''||to_char(c.ends_before,''YYYY'') cohort');
   definition:=replace(definition,'mass_core.programme_cohorts c ON c.id=m.cohort_id','mass_core.academic_years c ON c.id=m.academic_year_id');
   definition:=replace(definition,'c.academic_year_id=p_year','c.id=p_year');
  WHEN 'student_deletion_snapshot' THEN
   definition:=replace(definition,$p$'shared_cohorts_retained',(SELECT count(DISTINCT cohort_id)$p$,$p$'shared_academic_years_retained',(SELECT count(DISTINCT academic_year_id)$p$);
  WHEN 'guard_record','guard_attendance_register' THEN
   definition:=replace(definition,$p$,'school_name'$p$,'');
  END CASE;
  IF definition IS DISTINCT FROM previous THEN EXECUTE definition; END IF;
 END LOOP;
 SELECT string_agg(n.nspname||'.'||p.proname,', ' ORDER BY p.proname) INTO unsupported
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname IN ('mass_api','mass_core')
    AND p.proname NOT IN ('add_morarji_member','record_morarji','read_morarji','morarji_followup','record_audit')
    AND (p.prosrc LIKE '%mass_core.programme_cohorts%' OR p.prosrc LIKE '%school_name%' OR p.prosrc LIKE '%DISTINCT cohort_id%');
 IF unsupported IS NOT NULL THEN
  RAISE EXCEPTION 'Unconverted runtime Morarji function(s): %',unsupported;
 END IF;
END;
$rewrite$;

DROP FUNCTION mass_api.add_morarji_member(uuid,uuid);
DROP FUNCTION mass_api.record_morarji(uuid,boolean,boolean,boolean,text,bigint);
DROP FUNCTION mass_api.read_morarji(uuid,uuid,integer,integer);
DROP FUNCTION mass_api.morarji_followup(uuid[],uuid,integer,integer);

ALTER TABLE mass_core.cohort_memberships DROP COLUMN cohort_id;
DROP TABLE mass_core.programme_cohorts;
-- Rewrite the live heap as well as dropping the attribute. The expression
-- preserves every applied value, including null, without preserving the old field.
ALTER TABLE mass_core.morarji_outcomes DROP COLUMN school_name,
 ALTER COLUMN applied TYPE boolean USING (CASE WHEN applied IS NULL THEN NULL ELSE applied END);

CREATE FUNCTION mass_api.add_morarji_member(p_enrolment uuid,p_year uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE e mass_core.enrolments; y mass_core.academic_years; result uuid; previous_enrolment uuid;
BEGIN
 -- MASS_ACTIVATION_GUARD_V1
 PERFORM mass_core.require_operation_enabled('morarji');
 e:=mass_core.writable_enrolment(p_enrolment);
 SELECT id,enrolment_id INTO result,previous_enrolment FROM mass_core.cohort_memberships WHERE child_id=e.child_id AND academic_year_id=p_year;
 IF FOUND THEN
  IF previous_enrolment IS DISTINCT FROM e.id THEN RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='Morarji membership already exists for this year'; END IF;
  RETURN result;
 END IF;
 SELECT * INTO y FROM mass_core.academic_years WHERE id=p_year FOR SHARE;
 IF y.id IS NULL OR e.grade_label<>'5' OR e.starts_on>=y.ends_before OR coalesce(e.ends_before,'infinity'::date)<=y.starts_on THEN
  RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='Grade 5 enrolment in the selected year required';
 END IF;
 PERFORM mass_core.require_active_record_location(e.centre_id,y.starts_on);
 INSERT INTO mass_core.cohort_memberships(academic_year_id,child_id,centre_id,shift_code,enrolment_id)
 VALUES(y.id,e.child_id,e.centre_id,e.shift_code,e.id) ON CONFLICT(child_id,academic_year_id) DO NOTHING RETURNING id INTO result;
 IF result IS NULL THEN
  SELECT id INTO result FROM mass_core.cohort_memberships WHERE child_id=e.child_id AND academic_year_id=p_year AND enrolment_id=e.id;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='Morarji membership already exists for this year'; END IF;
 END IF;
 RETURN result;
END;
$$;

CREATE FUNCTION mass_api.record_morarji(p_member uuid,p_applied boolean,p_attended boolean,p_passed boolean,p_expected bigint)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE m mass_core.cohort_memberships; result uuid; version bigint;
BEGIN
 -- MASS_ACTIVATION_GUARD_V1
 PERFORM mass_core.require_operation_enabled('morarji');
 SELECT * INTO m FROM mass_core.cohort_memberships WHERE id=p_member FOR UPDATE;
 IF m.id IS NULL OR NOT mass_core.can_write(m.centre_id) THEN RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='assigned centre write required'; END IF;
 SELECT id,row_version INTO result,version FROM mass_core.morarji_outcomes WHERE membership_id=p_member FOR UPDATE;
 PERFORM mass_core.expected_version(version,p_expected);
 IF result IS NULL THEN
  INSERT INTO mass_core.morarji_outcomes(membership_id,centre_id,applied,attended,passed)
  VALUES(p_member,m.centre_id,p_applied,p_attended,p_passed) RETURNING id INTO result;
 ELSE
  UPDATE mass_core.morarji_outcomes SET applied=p_applied,attended=p_attended,passed=p_passed WHERE id=result;
 END IF;
 RETURN result;
END;
$$;

CREATE FUNCTION mass_api.read_morarji(p_centre uuid,p_year uuid DEFAULT NULL,p_limit integer DEFAULT 100,p_offset integer DEFAULT 0)
RETURNS TABLE(membership_id uuid,academic_year_id uuid,child_id uuid,enrolment_id uuid,shift_code text,outcome_id uuid,applied boolean,attended boolean,passed boolean,row_version bigint)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM mass_core.require_read_scope(p_centre,p_limit,p_offset);
 RETURN QUERY SELECT m.id,m.academic_year_id,m.child_id,m.enrolment_id,m.shift_code,o.id,o.applied,o.attended,o.passed,o.row_version
 FROM mass_core.cohort_memberships m LEFT JOIN mass_core.morarji_outcomes o ON o.membership_id=m.id AND o.centre_id=m.centre_id
 WHERE m.centre_id=p_centre AND (p_year IS NULL OR m.academic_year_id=p_year)
 ORDER BY m.academic_year_id,m.child_id,m.id LIMIT p_limit OFFSET p_offset;
END;
$$;

CREATE FUNCTION mass_api.morarji_followup(p_centres uuid[],p_year uuid DEFAULT NULL,p_limit integer DEFAULT 500,p_offset integer DEFAULT 0)
RETURNS TABLE(membership_id uuid,academic_year_id uuid,child_id uuid,enrolment_id uuid,centre_id uuid,shift_code text,outcome_id uuid,applied boolean,attended boolean,passed boolean,row_version bigint,student_id text,full_name text)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $$
BEGIN
 IF current_user<>'authenticated' OR mass_core.request_user_id() IS NULL OR p_centres IS NULL OR cardinality(p_centres) NOT BETWEEN 1 AND 100
  OR EXISTS(SELECT 1 FROM unnest(p_centres)c WHERE c IS NULL OR NOT mass_core.can_read(c)) THEN
  RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='assigned centre read required';
 END IF;
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 500 OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 100000 THEN
  RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid pagination';
 END IF;
 RETURN QUERY SELECT m.id,m.academic_year_id,m.child_id,m.enrolment_id,m.centre_id,m.shift_code,o.id,o.applied,o.attended,o.passed,o.row_version,c.student_id,p.full_name
 FROM mass_core.cohort_memberships m LEFT JOIN mass_core.morarji_outcomes o ON o.membership_id=m.id AND o.centre_id=m.centre_id
 JOIN mass_core.children c ON c.id=m.child_id JOIN mass_core.private_child_profiles p ON p.child_id=m.child_id
 WHERE m.centre_id=ANY(p_centres) AND mass_core.can_read_profile(m.child_id) AND (p_year IS NULL OR m.academic_year_id=p_year)
 ORDER BY m.centre_id,m.academic_year_id,m.child_id,m.id LIMIT p_limit OFFSET p_offset;
END;
$$;

REVOKE ALL ON FUNCTION mass_api.add_morarji_member(uuid,uuid),mass_api.record_morarji(uuid,boolean,boolean,boolean,bigint),
 mass_api.read_morarji(uuid,uuid,integer,integer),mass_api.morarji_followup(uuid[],uuid,integer,integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION mass_api.add_morarji_member(uuid,uuid),mass_api.record_morarji(uuid,boolean,boolean,boolean,bigint),
 mass_api.read_morarji(uuid,uuid,integer,integer),mass_api.morarji_followup(uuid[],uuid,integer,integer) TO authenticated;

NOTIFY pgrst,'reload schema';
COMMIT;
