BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;

-- A child is represented once per year, using the saved membership's scoped
-- enrolment when eligible. Otherwise the most recent eligible episode wins.
CREATE FUNCTION mass_core.morarji_grade_five(p_enrolment mass_core.enrolments,p_year mass_core.academic_years)
RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
 SELECT p_enrolment.starts_on < p_year.ends_before
  AND coalesce(p_enrolment.ends_before,'infinity'::date) > p_year.starts_on
  AND coalesce(
   (SELECT a.grade_label FROM mass_core.student_academic_profiles a
    WHERE a.child_id=p_enrolment.child_id AND a.academic_year_id=p_year.id AND a.enrolment_id=p_enrolment.id),
   p_enrolment.grade_label
  )='5'
$$;

CREATE FUNCTION mass_api.morarji_roster_page(
 p_year uuid,p_centres uuid[],p_training_only boolean,
 p_query text,p_sort text,p_reverse boolean,p_offset integer,p_limit integer
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE y mass_core.academic_years; result jsonb;
BEGIN
 PERFORM mass_core.require_staff_session();
 IF p_centres IS NULL OR cardinality(p_centres) NOT BETWEEN 1 AND 100
  OR EXISTS(SELECT 1 FROM unnest(p_centres)c WHERE c IS NULL OR NOT mass_core.can_read(c)) THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centre read required';
 END IF;
 IF p_training_only IS NULL OR p_query IS NULL OR length(p_query)>100 OR p_reverse IS NULL
  OR p_sort IS NULL OR p_sort NOT IN ('student','centre','applied','appeared','passed')
  OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 1000000 OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 500 THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='invalid Morarji page';
 END IF;
 IF p_limit>10 AND mass_core.application_role() IS DISTINCT FROM 'Leadership' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Leadership export required';
 END IF;
 SELECT * INTO y FROM mass_core.academic_years WHERE id=p_year;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='select a configured academic year'; END IF;

 WITH episodes AS MATERIALIZED (
  SELECT DISTINCT ON (e.child_id) e.child_id,e.id AS enrolment,e.row_version AS enrolment_version,e.centre_id,m.id AS membership
  FROM mass_core.enrolments e
  LEFT JOIN mass_core.cohort_memberships m ON m.academic_year_id=y.id AND m.enrolment_id=e.id AND m.centre_id=e.centre_id
  WHERE e.centre_id=ANY(p_centres) AND mass_core.morarji_grade_five(e,y)
  ORDER BY e.child_id,(m.id IS NOT NULL) DESC,e.starts_on DESC,e.id
 ), roster AS MATERIALIZED (
  SELECT e.child_id AS id,e.enrolment,e.enrolment_version,e.centre_id AS centre,c.label AS centre_label,e.membership,
   CASE WHEN mass_core.can_read_child(e.child_id) THEN child.student_id END AS student_id,
   CASE WHEN mass_core.can_read_profile(e.child_id) THEN profile.full_name END AS name,
   o.applied, o.attended AS appeared, o.passed,coalesce(o.row_version,0) AS version,
   mass_core.can_write(e.centre_id) AND c.status='Active' AND (e.membership IS NOT NULL OR y.status='Active') AS editable
  FROM episodes e JOIN mass_core.children child ON child.id=e.child_id
  JOIN mass_core.centres c ON c.id=e.centre_id
  LEFT JOIN mass_core.private_child_profiles profile ON profile.child_id=e.child_id
  LEFT JOIN mass_core.morarji_outcomes o ON o.membership_id=e.membership AND o.centre_id=e.centre_id
  WHERE NOT p_training_only OR o.applied IS TRUE
 ), filtered AS MATERIALIZED (
  SELECT * FROM roster
  WHERE p_query='' OR strpos(lower(coalesce(name,'')),lower(p_query))>0
   OR strpos(lower(coalesce(student_id,'')),lower(p_query))>0
 ), numbered AS (
  SELECT r.*,row_number() OVER (ORDER BY
    CASE WHEN p_sort='student' AND NOT p_reverse THEN lower(name) END ASC NULLS LAST,
    CASE WHEN p_sort='student' AND p_reverse THEN lower(name) END DESC NULLS LAST,
    CASE WHEN p_sort='centre' AND NOT p_reverse THEN lower(centre_label) END ASC NULLS LAST,
    CASE WHEN p_sort='centre' AND p_reverse THEN lower(centre_label) END DESC NULLS LAST,
    CASE WHEN p_sort='applied' AND NOT p_reverse THEN applied END ASC NULLS LAST,
    CASE WHEN p_sort='applied' AND p_reverse THEN applied END DESC NULLS LAST,
    CASE WHEN p_sort='appeared' AND NOT p_reverse AND applied IS TRUE THEN appeared END ASC NULLS LAST,
    CASE WHEN p_sort='appeared' AND p_reverse AND applied IS TRUE THEN appeared END DESC NULLS LAST,
    CASE WHEN p_sort='passed' AND NOT p_reverse AND applied IS TRUE AND appeared IS TRUE THEN passed END ASC NULLS LAST,
    CASE WHEN p_sort='passed' AND p_reverse AND applied IS TRUE AND appeared IS TRUE THEN passed END DESC NULLS LAST,
    lower(name) NULLS LAST,student_id NULLS LAST,id) AS position
  FROM filtered r
 ), page AS (
  SELECT * FROM numbered WHERE position>p_offset AND position<=p_offset::bigint+p_limit
 )
 SELECT jsonb_build_object('total',(SELECT count(*) FROM filtered),'rows',
  coalesce((SELECT jsonb_agg(to_jsonb(page)-'position' ORDER BY position) FROM page),'[]'::jsonb)) INTO result;
 RETURN result;
END;
$$;

CREATE TABLE mass_core.morarji_save_receipts (
 actor_id uuid NOT NULL,
 request_id uuid NOT NULL,
 signature bytea NOT NULL,
 PRIMARY KEY(actor_id,request_id)
);
ALTER TABLE mass_core.morarji_save_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_core.morarji_save_receipts FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_access ON mass_core.morarji_save_receipts TO mass_core_owner USING(true) WITH CHECK(true);
REVOKE ALL ON mass_core.morarji_save_receipts FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION mass_api.save_morarji_outcome(
 p_request uuid,p_year uuid,p_child uuid,p_enrolment uuid,p_enrolment_version bigint,
 p_membership uuid,p_expected bigint,p_applied boolean,p_appeared boolean,p_passed boolean,p_confirm_clear boolean
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 e mass_core.enrolments; y mass_core.academic_years; m mass_core.cohort_memberships; o mass_core.morarji_outcomes;
 actor uuid:=mass_core.request_user_id(); signature bytea; seen bytea;
BEGIN
 -- MASS_ACTIVATION_GUARD_V1
 PERFORM mass_core.require_operation_enabled('morarji');
 PERFORM mass_core.require_staff_session();
 IF p_request IS NULL OR p_year IS NULL OR p_child IS NULL OR p_enrolment IS NULL OR p_enrolment_version IS NULL OR p_enrolment_version<1
  OR p_expected IS NULL OR p_expected<0 OR p_confirm_clear IS NULL
  OR (p_membership IS NULL AND (p_expected<>0 OR p_applied IS DISTINCT FROM true))
  OR (p_applied IS DISTINCT FROM true AND p_appeared IS NOT NULL)
  OR ((p_applied IS DISTINCT FROM true OR p_appeared IS DISTINCT FROM true) AND p_passed IS NOT NULL) THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='invalid Morarji outcome';
 END IF;
 e:=mass_core.writable_enrolment(p_enrolment);
 IF e.child_id IS DISTINCT FROM p_child THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centre write required';
 END IF;
 PERFORM 1 FROM mass_core.centres WHERE id=e.centre_id AND status='Active' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active centre required'; END IF;

 signature:=sha256(convert_to(jsonb_build_array(p_year,p_child,p_enrolment,p_enrolment_version,p_membership,p_expected,p_applied,p_appeared,p_passed,p_confirm_clear)::text,'UTF8'));
 PERFORM pg_advisory_xact_lock(hashtextextended('morarji-save:'||actor::text||':'||p_request::text,0));
 SELECT r.signature INTO seen FROM mass_core.morarji_save_receipts r WHERE r.actor_id=actor AND r.request_id=p_request;
 IF FOUND THEN
  IF seen IS DISTINCT FROM signature THEN
   RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='request identity conflict';
  END IF;
  RETURN;
 END IF;

 PERFORM mass_core.expected_version(e.row_version,p_enrolment_version);
 SELECT * INTO y FROM mass_core.academic_years WHERE id=p_year FOR SHARE;
 IF NOT FOUND OR NOT mass_core.morarji_grade_five(e,y) THEN
  RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='Grade 5 enrolment in the selected year required';
 END IF;
 IF p_membership IS NULL THEN
  PERFORM mass_core.require_active_record_location(e.centre_id,y.starts_on);
  INSERT INTO mass_core.cohort_memberships(academic_year_id,child_id,centre_id,shift_code,enrolment_id)
  VALUES(y.id,e.child_id,e.centre_id,e.shift_code,e.id)
  ON CONFLICT(child_id,academic_year_id) DO NOTHING RETURNING * INTO m;
 ELSE
  SELECT * INTO m FROM mass_core.cohort_memberships
   WHERE id=p_membership AND child_id=e.child_id AND enrolment_id=e.id AND centre_id=e.centre_id AND academic_year_id=y.id
   FOR UPDATE;
 END IF;
 IF m.id IS NULL THEN
  RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='Morarji membership changed; reload the roster';
 END IF;
 SELECT * INTO o FROM mass_core.morarji_outcomes WHERE membership_id=m.id AND centre_id=e.centre_id FOR UPDATE;
 PERFORM mass_core.expected_version(o.row_version,p_expected);
 IF NOT p_confirm_clear AND (
  (p_applied IS DISTINCT FROM true AND o.attended IS NOT NULL) OR
  ((p_applied IS DISTINCT FROM true OR p_appeared IS DISTINCT FROM true) AND o.passed IS NOT NULL)
 ) THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='confirm clearing hidden Morarji outcomes';
 END IF;
 PERFORM mass_api.record_morarji(m.id,p_applied,p_appeared,p_passed,p_expected);
 INSERT INTO mass_core.morarji_save_receipts(actor_id,request_id,signature) VALUES(actor,p_request,signature);
END;
$$;
REVOKE ALL ON FUNCTION mass_core.morarji_grade_five(mass_core.enrolments,mass_core.academic_years)
 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION mass_api.morarji_roster_page(uuid,uuid[],boolean,text,text,boolean,integer,integer),
 mass_api.save_morarji_outcome(uuid,uuid,uuid,uuid,bigint,uuid,bigint,boolean,boolean,boolean,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION mass_api.morarji_roster_page(uuid,uuid[],boolean,text,text,boolean,integer,integer),
 mass_api.save_morarji_outcome(uuid,uuid,uuid,uuid,bigint,uuid,bigint,boolean,boolean,boolean,boolean) TO authenticated;
-- Only the atomic, versioned endpoint is executable by browser callers.
REVOKE EXECUTE ON FUNCTION mass_api.add_morarji_member(uuid,uuid),
 mass_api.record_morarji(uuid,boolean,boolean,boolean,bigint) FROM authenticated;

-- The centre roll-up now takes an academic year UUID under the year key.
DO $summary$
DECLARE definition text; anchor text := $anchor$cohort_filter:=nullif(p_context->>'cohort','')::uuid;$anchor$;
BEGIN
 definition:=pg_get_functiondef('mass_api.dashboard_table_page(text,uuid[],jsonb,text,text,boolean,integer,integer)'::regprocedure);
 IF position(anchor IN definition)=0 THEN RAISE EXCEPTION 'Unexpected Morarji centre summary definition'; END IF;
 EXECUTE replace(definition,anchor,$year$cohort_filter:=nullif(p_context->>CASE WHEN p_source='morarji_centres' THEN 'year' ELSE 'cohort' END,'')::uuid;$year$);
END;
$summary$;

NOTIFY pgrst,'reload schema';
COMMIT;
