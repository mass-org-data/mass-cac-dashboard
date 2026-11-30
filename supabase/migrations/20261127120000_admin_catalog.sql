BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;

ALTER TABLE mass_core.centres ADD COLUMN status text NOT NULL DEFAULT 'Active' CHECK(status IN ('Active','Inactive'));
ALTER TABLE mass_core.donors ADD COLUMN status text NOT NULL DEFAULT 'Active' CHECK(status IN ('Active','Inactive')),
 ADD COLUMN row_version bigint NOT NULL DEFAULT 1,
 ALTER COLUMN source_label DROP NOT NULL, ALTER COLUMN source_row_id DROP NOT NULL, ALTER COLUMN source_slot DROP NOT NULL,
 ADD CONSTRAINT donor_provenance_complete CHECK(num_nonnulls(source_label,source_row_id,source_slot) IN (0,3));
ALTER TABLE mass_core.academic_years ADD COLUMN status text NOT NULL DEFAULT 'Inactive' CHECK(status IN ('Active','Inactive'));

CREATE OR REPLACE FUNCTION mass_core.guard_centre_directory() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP IN ('DELETE','TRUNCATE') THEN RAISE EXCEPTION USING ERRCODE='55000', MESSAGE='centre removal unsupported'; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.row_version<>1 THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='initial revision required'; END IF;
  RETURN NEW;
 END IF;
 IF NEW IS NOT DISTINCT FROM OLD THEN RETURN NULL; END IF;
 IF current_user<>'mass_core_owner' OR NEW.row_version<>OLD.row_version OR NOT (
   (to_jsonb(NEW)-ARRAY['label','status'])=(to_jsonb(OLD)-ARRAY['label','status']) OR
   (OLD.donor_id IS NULL AND NEW.donor_id IS NOT NULL AND NEW.donor_source_row_id IS NOT NULL AND
    (to_jsonb(NEW)-ARRAY['donor_id','donor_source_row_id'])=(to_jsonb(OLD)-ARRAY['donor_id','donor_source_row_id']))
 ) THEN RAISE EXCEPTION USING ERRCODE='55000', MESSAGE='immutable centre provenance'; END IF;
 NEW.row_version:=OLD.row_version+1;
 RETURN NEW;
END;
$$;

CREATE FUNCTION mass_core.guard_admin_catalog_revision() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP IN ('DELETE','TRUNCATE') THEN RAISE EXCEPTION USING ERRCODE='55000', MESSAGE='catalog removal unsupported'; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.row_version<>1 THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='initial revision required'; END IF;
  RETURN NEW;
 END IF;
 IF current_user<>'mass_core_owner' OR NEW.row_version<>OLD.row_version OR
    (to_jsonb(NEW)-TG_ARGV::text[]) IS DISTINCT FROM (to_jsonb(OLD)-TG_ARGV::text[]) THEN
  RAISE EXCEPTION USING ERRCODE='55000', MESSAGE='immutable catalog identity or provenance';
 END IF;
 NEW.row_version:=OLD.row_version+1;
 RETURN NEW;
END;
$$;
DROP TRIGGER directory_immutable ON mass_core.donors;
CREATE TRIGGER catalog_revision BEFORE INSERT OR UPDATE OR DELETE ON mass_core.donors
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_admin_catalog_revision('label','status');
DROP TRIGGER guard_write ON mass_core.academic_years;
-- Scheduled dates are generated; their stored value is not populated in BEFORE UPDATE.
CREATE TRIGGER guard_write BEFORE INSERT OR UPDATE OR DELETE ON mass_core.academic_years
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_admin_catalog_revision('status','ends_before');
GRANT EXECUTE ON FUNCTION mass_core.guard_admin_catalog_revision() TO mass_core_admin;

INSERT INTO mass_core.academic_years(starts_on)
VALUES ((date_trunc('year',(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')-interval '3 months')+interval '3 months')::date)
ON CONFLICT (starts_on) DO NOTHING;
UPDATE mass_core.academic_years SET status='Active'
WHERE starts_on<=(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
  AND (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date<ends_before;
INSERT INTO mass_core.assessment_periods(academic_year_id,quarter)
SELECT y.id,q FROM mass_core.academic_years y CROSS JOIN generate_series(1,4) q WHERE y.status='Active'
ON CONFLICT (academic_year_id,quarter) DO NOTHING;
INSERT INTO mass_core.assessment_definitions(period_id)
SELECT p.id FROM mass_core.assessment_periods p JOIN mass_core.academic_years y ON y.id=p.academic_year_id WHERE y.status='Active'
ON CONFLICT (period_id) DO NOTHING;
CREATE UNIQUE INDEX academic_year_single_active ON mass_core.academic_years(status) WHERE status='Active';
CREATE FUNCTION mass_core.check_active_academic_year() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM mass_core.academic_years WHERE status='Active') THEN
  RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='one academic year must be active';
 END IF;
 RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER academic_year_must_have_active AFTER INSERT OR UPDATE ON mass_core.academic_years
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION mass_core.check_active_academic_year();

CREATE TABLE mass_core.centre_year_donors (
 centre_id uuid NOT NULL REFERENCES mass_core.centres(id) ON DELETE RESTRICT,
 academic_year_id uuid NOT NULL REFERENCES mass_core.academic_years(id) ON DELETE RESTRICT,
 donor_id uuid REFERENCES mass_core.donors(id) ON DELETE RESTRICT,
 row_version bigint NOT NULL DEFAULT 1 CHECK(row_version>0),
 PRIMARY KEY(centre_id,academic_year_id)
);
ALTER TABLE mass_core.centre_year_donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_core.centre_year_donors FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_access ON mass_core.centre_year_donors TO mass_core_owner USING(true) WITH CHECK(true);
REVOKE ALL ON mass_core.centre_year_donors FROM PUBLIC,anon,authenticated,service_role,mass_user_admin_bridge;
INSERT INTO mass_core.centre_year_donors(centre_id,academic_year_id,donor_id)
SELECT c.id,y.id,c.donor_id FROM mass_core.centres c CROSS JOIN mass_core.academic_years y WHERE c.donor_id IS NOT NULL;
CREATE TRIGGER catalog_revision BEFORE INSERT OR UPDATE OR DELETE ON mass_core.centre_year_donors
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_admin_catalog_revision('donor_id');
CREATE TRIGGER catalog_no_truncate BEFORE TRUNCATE ON mass_core.centre_year_donors
 FOR EACH STATEMENT EXECUTE FUNCTION mass_core.guard_directory_immutable();

-- Use the same lock as account administration before updating assignments.
CREATE FUNCTION mass_core.end_inactive_centre_assignments() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 UPDATE mass_core.user_centre_assignments SET status='Inactive',
  ends_at=greatest(clock_timestamp(),starts_at+interval '1 microsecond'),row_version=row_version+1
 WHERE centre_id=NEW.id AND status='Active';
 RETURN NULL;
END;
$$;
CREATE TRIGGER end_inactive_centre_assignments AFTER UPDATE OF status ON mass_core.centres
 FOR EACH ROW WHEN (OLD.status='Active' AND NEW.status='Inactive') EXECUTE FUNCTION mass_core.end_inactive_centre_assignments();
CREATE FUNCTION mass_core.require_active_assignment_centre() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.status='Active' THEN
  PERFORM 1 FROM mass_core.centres WHERE id=NEW.centre_id AND status='Active' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='assignment requires an active centre'; END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER active_assignment_centre BEFORE INSERT OR UPDATE ON mass_core.user_centre_assignments
 FOR EACH ROW EXECUTE FUNCTION mass_core.require_active_assignment_centre();

CREATE FUNCTION mass_core.require_active_record_location(p_centre uuid,p_date date) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM 1 FROM mass_core.centres WHERE id=p_centre AND status='Active' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='new records require an active centre'; END IF;
 PERFORM 1 FROM mass_core.academic_years WHERE starts_on<=p_date AND p_date<ends_before AND status='Active' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='new records require the active academic year'; END IF;
END;
$$;
CREATE FUNCTION mass_core.guard_new_record_location() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 -- The application write APIs carry an authenticated user. Preserve the
 -- separate, already-reviewed offline source import path.
 IF mass_core.request_user_id() IS NOT NULL THEN
  PERFORM mass_core.require_active_record_location(NEW.centre_id,(to_jsonb(NEW)->>TG_ARGV[0])::date);
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER active_record_location BEFORE INSERT ON mass_core.enrolments
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_new_record_location('starts_on');
CREATE TRIGGER active_record_location BEFORE INSERT ON mass_core.attendance_records
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_new_record_location('attendance_date');
CREATE TRIGGER active_record_location BEFORE INSERT ON mass_core.assessment_results
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_new_record_location('assessed_on');
CREATE TRIGGER active_record_location BEFORE INSERT ON mass_core.cluster_officer_visits
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_new_record_location('visit_date');
CREATE TRIGGER active_record_location BEFORE INSERT ON mass_core.cac_sessions
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_new_record_location('session_date');
CREATE TRIGGER active_record_location BEFORE INSERT ON mass_core.cac_delivery_records
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_new_record_location('session_date');
CREATE TRIGGER active_record_location BEFORE INSERT ON mass_core.activity_events
 FOR EACH ROW EXECUTE FUNCTION mass_core.guard_new_record_location('activity_date');

ALTER TABLE mass_core.user_administration_requests DROP CONSTRAINT user_administration_requests_action_check,
 ADD CONSTRAINT user_administration_requests_action_check CHECK(action IN ('invite','link','role','assign','unassign','deactivate','reactivate','catalog'));

CREATE FUNCTION mass_core.administration_catalog(p_actor uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM mass_core.require_administration_leader(p_actor);
 RETURN jsonb_build_object(
  'centres',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'label',c.label,'status',c.status,'version',c.row_version,
   'staff',coalesce((SELECT jsonb_agg(coalesce(
      nullif(btrim(to_jsonb(u)->>'display_name'),''),
      (SELECT min(s.display_name) FROM mass_core.staff_members s WHERE s.auth_user_id=u.user_id),
      'Staff account '||left(md5(u.user_id::text),8)) ORDER BY a.user_id)
    FROM mass_core.user_centre_assignments a JOIN mass_core.application_users u ON u.user_id=a.user_id
    WHERE a.centre_id=c.id AND a.status='Active'),'[]'::jsonb)) ORDER BY c.label,c.id),'[]'::jsonb) FROM mass_core.centres c),
  'donors',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',d.id,'label',d.label,'status',d.status,'version',d.row_version) ORDER BY d.label,d.id),'[]'::jsonb) FROM mass_core.donors d),
  'years',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',y.id,'startsOn',y.starts_on,'endsBefore',y.ends_before,'status',y.status,'version',y.row_version) ORDER BY y.starts_on DESC),'[]'::jsonb) FROM mass_core.academic_years y),
  'assignments',(SELECT coalesce(jsonb_agg(jsonb_build_object('centre',a.centre_id,'year',a.academic_year_id,'donor',a.donor_id,'version',a.row_version)),'[]'::jsonb) FROM mass_core.centre_year_donors a)
 );
END;
$$;

CREATE FUNCTION mass_core.administration_catalog_write(p_actor uuid,p_id uuid,p_input jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 req mass_core.user_administration_requests;
 kind text:=p_input->>'kind'; target uuid:=(p_input->>'target')::uuid;
 expected bigint:=(p_input->>'version')::bigint; actual bigint;
 label_value text:=btrim(p_input->>'label'); status_value text:=p_input->>'status';
 year_id uuid:=(p_input->>'year')::uuid; donor uuid:=(p_input->>'donor')::uuid;
 starts date:=(p_input->>'startsOn')::date;
 before_row jsonb; after_row jsonb; ended jsonb;
 result jsonb:='{"state":"complete"}';
BEGIN
 PERFORM pg_advisory_xact_lock(1935181321,7);
 PERFORM mass_core.require_administration_leader(p_actor);
 IF p_id IS NULL OR expected IS NULL OR expected<0 OR jsonb_typeof(p_input) IS DISTINCT FROM 'object'
    OR (p_input-ARRAY['kind','target','version','label','status','year','donor','startsOn','activeVersion','activeYear'])<>'{}'::jsonb THEN
  RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid catalog request';
 END IF;
 SELECT * INTO req FROM mass_core.user_administration_requests WHERE id=p_id;
 IF FOUND THEN
  IF req.actor_id<>p_actor OR req.action<>'catalog' OR req.input<>p_input THEN
   RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='request identity conflict';
  END IF;
  RETURN req.result;
 END IF;
 CASE kind
 WHEN 'centre' THEN
  IF label_value IS NULL OR coalesce(status_value,'') NOT IN ('Active','Inactive') THEN
   RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='centre name and status required';
  END IF;
  IF target IS NULL THEN
   PERFORM mass_core.expected_version(NULL,expected);
   INSERT INTO mass_core.centres(label,status) VALUES(label_value,status_value) RETURNING id INTO target;
  ELSE
   SELECT row_version,jsonb_build_object('label',label,'status',status) INTO actual,before_row FROM mass_core.centres WHERE id=target FOR UPDATE;
   PERFORM mass_core.expected_version(actual,expected);
   IF actual IS NULL THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='centre does not exist'; END IF;
   IF status_value='Inactive' AND before_row->>'status'='Active' THEN
    SELECT coalesce(jsonb_agg(id ORDER BY id),'[]'::jsonb) INTO ended FROM mass_core.user_centre_assignments WHERE centre_id=target AND status='Active';
   END IF;
   UPDATE mass_core.centres SET label=label_value,status=status_value WHERE id=target;
  END IF;
  after_row:=jsonb_build_object('label',label_value,'status',status_value,'endedAssignments',ended);
 WHEN 'donor' THEN
  IF label_value IS NULL OR coalesce(status_value,'') NOT IN ('Active','Inactive') THEN
   RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='donor name and status required';
  END IF;
  IF target IS NULL THEN
   PERFORM mass_core.expected_version(NULL,expected);
   INSERT INTO mass_core.donors(label,status) VALUES(label_value,status_value) RETURNING id INTO target;
  ELSE
   SELECT row_version,jsonb_build_object('label',label,'status',status) INTO actual,before_row FROM mass_core.donors WHERE id=target FOR UPDATE;
   PERFORM mass_core.expected_version(actual,expected);
   IF actual IS NULL THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='donor does not exist'; END IF;
   UPDATE mass_core.donors SET label=label_value,status=status_value WHERE id=target;
  END IF;
  after_row:=jsonb_build_object('label',label_value,'status',status_value);
 WHEN 'year' THEN
  PERFORM mass_core.expected_version(NULL,expected);
  IF starts IS NULL OR starts<=(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='choose a future April start'; END IF;
  INSERT INTO mass_core.academic_years(starts_on) VALUES(starts) RETURNING id INTO target;
  WITH periods AS (
   INSERT INTO mass_core.assessment_periods(academic_year_id,quarter) SELECT target,q FROM generate_series(1,4) q RETURNING id
  )
  INSERT INTO mass_core.assessment_definitions(period_id) SELECT id FROM periods;
  after_row:=jsonb_build_object('startsOn',starts,'status','Inactive');
 WHEN 'activateYear' THEN
  SELECT id,row_version INTO year_id,actual FROM mass_core.academic_years WHERE status='Active' FOR UPDATE;
  IF year_id IS DISTINCT FROM (p_input->>'activeYear')::uuid THEN RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='active year changed'; END IF;
  PERFORM mass_core.expected_version(actual,(p_input->>'activeVersion')::bigint);
  SELECT row_version INTO actual FROM mass_core.academic_years WHERE id=target FOR UPDATE;
  PERFORM mass_core.expected_version(actual,expected);
  IF actual IS NULL THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='year does not exist'; END IF;
  IF year_id<>target THEN
   UPDATE mass_core.academic_years SET status='Inactive' WHERE id=year_id;
   UPDATE mass_core.academic_years SET status='Active' WHERE id=target;
   INSERT INTO mass_core.assessment_periods(academic_year_id,quarter) SELECT target,q FROM generate_series(1,4) q
    ON CONFLICT (academic_year_id,quarter) DO NOTHING;
   INSERT INTO mass_core.assessment_definitions(period_id)
    SELECT id FROM mass_core.assessment_periods WHERE academic_year_id=target ON CONFLICT (period_id) DO NOTHING;
  END IF;
  before_row:=jsonb_build_object('activeYear',year_id);
  after_row:=jsonb_build_object('activeYear',target);
 WHEN 'donorAssignment' THEN
  SELECT row_version,jsonb_build_object('donor',donor_id) INTO actual,before_row FROM mass_core.centre_year_donors WHERE centre_id=target AND academic_year_id=year_id FOR UPDATE;
  PERFORM mass_core.expected_version(actual,expected);
  IF donor IS NOT NULL THEN
   PERFORM 1 FROM mass_core.donors WHERE id=donor AND status='Active' FOR SHARE;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='new assignments require an active donor'; END IF;
   PERFORM 1 FROM mass_core.centres WHERE id=target AND status='Active' FOR SHARE;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='new assignments require an active centre'; END IF;
  END IF;
  INSERT INTO mass_core.centre_year_donors(centre_id,academic_year_id,donor_id) VALUES(target,year_id,donor)
  ON CONFLICT(centre_id,academic_year_id) DO UPDATE SET donor_id=excluded.donor_id;
  after_row:=jsonb_build_object('year',year_id,'donor',donor);
 ELSE RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid catalog operation';
 END CASE;
 result:=result||jsonb_build_object('id',target);
 INSERT INTO mass_core.user_administration_requests(id,actor_id,action,input,state,result) VALUES(p_id,p_actor,'catalog',p_input,'complete',result);
 INSERT INTO mass_core.administration_events(request_id,actor_id,action,outcome,changes)
 VALUES(p_id,p_actor,'catalog','complete',jsonb_build_object('kind',kind,'id',target,'before',before_row,'after',after_row));
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION mass_core.administration_catalog(uuid),mass_core.administration_catalog_write(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION mass_core.administration_catalog(uuid),mass_core.administration_catalog_write(uuid,uuid,jsonb) TO mass_user_admin_bridge;

CREATE FUNCTION mass_api.annual_donor_assignments(p_year uuid) RETURNS TABLE(centre_id uuid,donor_id uuid,donor_label text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF mass_core.application_role() IS DISTINCT FROM 'Leadership' THEN
  RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='active Leadership required';
 END IF;
 RETURN QUERY SELECT a.centre_id,a.donor_id,d.label FROM mass_core.centre_year_donors a
 JOIN mass_core.donors d ON d.id=a.donor_id WHERE a.academic_year_id=p_year ORDER BY a.centre_id;
END;
$$;
REVOKE ALL ON FUNCTION mass_api.annual_donor_assignments(uuid) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION mass_api.annual_donor_assignments(uuid) TO authenticated;
GRANT SELECT(status) ON mass_core.centres TO authenticated;

DO $$
DECLARE definition text; legacy text:='LEFT JOIN mass_core.donors d ON d.id=c.donor_id JOIN monthly m';
BEGIN
 definition:=pg_get_functiondef('mass_api.dashboard_table_page(text,uuid[],jsonb,text,text,boolean,integer,integer)'::regprocedure);
 IF position(legacy IN definition)=0 THEN RAISE EXCEPTION 'Unexpected annual report definition'; END IF;
 EXECUTE replace(definition,legacy,'LEFT JOIN mass_core.centre_year_donors cyd ON cyd.centre_id=c.id AND cyd.academic_year_id=(p_context->>''year'')::uuid LEFT JOIN mass_core.donors d ON d.id=cyd.donor_id JOIN monthly m');
END;
$$;

DO $$
DECLARE definition text;
BEGIN
 definition:=pg_get_functiondef('mass_api.get_references()'::regprocedure);
 IF position('SELECT id,starts_on,ends_before FROM mass_core.academic_years' IN definition)=0 THEN
  RAISE EXCEPTION 'Unexpected references definition';
 END IF;
 EXECUTE replace(definition,'SELECT id,starts_on,ends_before FROM mass_core.academic_years','SELECT id,starts_on,ends_before,status FROM mass_core.academic_years');
 definition:=pg_get_functiondef('mass_api.get_context()'::regprocedure);
 IF position('''label'',c.label,''can_write''' IN definition)=0 THEN RAISE EXCEPTION 'Unexpected scope context definition'; END IF;
 EXECUTE replace(definition,'''label'',c.label,''can_write''','''label'',c.label,''status'',c.status,''can_write''');
END;
$$;

NOTIFY pgrst,'reload schema';
COMMIT;
