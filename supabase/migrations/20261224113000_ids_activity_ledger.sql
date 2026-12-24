BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;

-- A bounded usage signal, not proof of a database edit. Identity/time are server derived.
CREATE TABLE mass_core.ids_daily_usage(
 user_id uuid NOT NULL REFERENCES mass_core.application_users(user_id),
 usage_day date NOT NULL,
 section text NOT NULL CHECK(section IN ('overview','profiles','attendance','assessments','visits','morarji','donors','admin','about')),
 first_used_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(usage_day,user_id,section)
);
-- Sharing is undecided: deliberately empty, with no browser administration API.
CREATE TABLE mass_core.ids_ledger_viewers(
 user_id uuid PRIMARY KEY REFERENCES mass_core.application_users(user_id)
);
ALTER TABLE mass_core.ids_daily_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_core.ids_daily_usage FORCE ROW LEVEL SECURITY;
ALTER TABLE mass_core.ids_ledger_viewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_core.ids_ledger_viewers FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_access ON mass_core.ids_daily_usage TO mass_core_owner USING(true) WITH CHECK(true);
CREATE POLICY owner_access ON mass_core.ids_ledger_viewers TO mass_core_owner USING(true) WITH CHECK(true);
REVOKE ALL ON mass_core.ids_daily_usage,mass_core.ids_ledger_viewers FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION mass_api.record_ids_usage(p_section text) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM mass_core.require_staff_session();
 IF mass_core.application_role() IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active staff required';END IF;
 IF p_section IS NULL OR p_section NOT IN ('overview','profiles','attendance','assessments','visits','morarji','donors','admin','about') THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='known IDS section required';
 END IF;
 INSERT INTO mass_core.ids_daily_usage(user_id,usage_day,section)
 VALUES(mass_core.request_user_id(),(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date,p_section)
 ON CONFLICT DO NOTHING;
END;$$;

CREATE FUNCTION mass_api.get_ids_activity_capabilities() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM mass_core.require_staff_session();
 IF mass_core.application_role() IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active staff required';END IF;
 RETURN jsonb_build_object('version',1,'can_view',EXISTS(SELECT 1 FROM mass_core.ids_ledger_viewers WHERE user_id=mass_core.request_user_id()));
END;$$;

RESET ROLE;
SET LOCAL ROLE mass_foundation_owner;
-- Only audit metadata is available to the ledger function; raw values never leave audit storage.
GRANT SELECT(actor_user_id,changed_at,entity_type,operation,batch_id) ON mass_foundation.audit_events TO mass_core_owner;
CREATE POLICY ids_ledger_metadata ON mass_foundation.audit_events FOR SELECT TO mass_core_owner USING(true);
CREATE INDEX ids_activity_audit_time ON mass_foundation.audit_events(changed_at,actor_user_id)
 WHERE actor_user_id IS NOT NULL AND batch_id IS NULL;
SET LOCAL ROLE mass_core_owner;

CREATE FUNCTION mass_api.read_ids_activity(p_from date,p_until date,p_offset integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET statement_timeout='5s' AS $$
DECLARE result jsonb;
BEGIN
 PERFORM mass_core.require_staff_session();
 IF mass_core.application_role() IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active staff required';END IF;
 IF NOT EXISTS(SELECT 1 FROM mass_core.ids_ledger_viewers WHERE user_id=mass_core.request_user_id()) THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='ledger access has not been approved';
 END IF;
 IF p_from IS NULL OR p_until IS NULL OR p_until<=p_from OR p_until>p_from+31 OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 100000 THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='select up to 31 days and a bounded page';
 END IF;
 WITH changes AS MATERIALIZED(
  SELECT (a.changed_at AT TIME ZONE 'Asia/Kolkata')::date AS day,a.actor_user_id AS user_id,
   CASE a.entity_type WHEN 'core.children' THEN 'profiles' WHEN 'core.private_child_profiles' THEN 'profiles'
    WHEN 'core.enrolments' THEN 'profiles' WHEN 'core.assessment_results' THEN 'assessments'
    WHEN 'core.attendance_records' THEN 'attendance' WHEN 'core.cluster_officer_visits' THEN 'visits'
    WHEN 'core.morarji_outcomes' THEN 'morarji' WHEN 'core.cohort_memberships' THEN 'morarji'
    WHEN 'core.centres' THEN 'admin' END section,a.operation
  FROM mass_foundation.audit_events a
  WHERE a.changed_at>=p_from::timestamp AT TIME ZONE 'Asia/Kolkata'
   AND a.changed_at<p_until::timestamp AT TIME ZONE 'Asia/Kolkata'
   AND a.actor_user_id IS NOT NULL AND a.batch_id IS NULL
 ), facts AS(
  SELECT u.usage_day AS day,u.user_id,u.section,true AS used,0::bigint AS added,0::bigint AS edited
  FROM mass_core.ids_daily_usage u WHERE u.usage_day>=p_from AND u.usage_day<p_until
  UNION ALL
  SELECT c.day,c.user_id,c.section,false,count(*) FILTER(WHERE c.operation='INSERT'),count(*) FILTER(WHERE c.operation='UPDATE')
  FROM changes c WHERE c.section IS NOT NULL GROUP BY c.day,c.user_id,c.section
 ), grouped AS MATERIALIZED(
  SELECT day,user_id,section,bool_or(used) used,sum(added) added,sum(edited) edited
  FROM facts GROUP BY day,user_id,section
 ), paged AS(SELECT * FROM grouped ORDER BY day DESC,user_id,section LIMIT 50 OFFSET p_offset)
 SELECT jsonb_build_object('timezone','Asia/Kolkata','total',(SELECT count(*) FROM grouped),
  'daily',(SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY d.day DESC),'[]'::jsonb) FROM
    (SELECT day,count(DISTINCT user_id) FILTER(WHERE used) active_users FROM grouped GROUP BY day) d),
  'rows',coalesce(jsonb_agg(to_jsonb(paged) ORDER BY day DESC,user_id,section),'[]'::jsonb)) INTO result FROM paged;
 RETURN result;
END;$$;
REVOKE ALL ON FUNCTION mass_api.record_ids_usage(text),mass_api.get_ids_activity_capabilities(),mass_api.read_ids_activity(date,date,integer) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION mass_api.record_ids_usage(text),mass_api.get_ids_activity_capabilities(),mass_api.read_ids_activity(date,date,integer) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
