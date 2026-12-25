BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_foundation_owner;
GRANT REFERENCES(id) ON mass_foundation.audit_events TO mass_core_owner;
SET LOCAL ROLE mass_core_owner;

-- No browser API, audit trigger or schedule is installed here. Preview activation
-- is separate, fail-closed and never a prerequisite for a programme save.
CREATE TABLE mass_core.ids_audit_export_config(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 project_ref text NOT NULL CHECK(project_ref='nilzfsahxoxibvrwsqkd'),
 enabled boolean NOT NULL DEFAULT false,
 project_token text NOT NULL CHECK(project_token ~ '^phc_[A-Za-z0-9]+$'),
 starts_at timestamptz NOT NULL CHECK(starts_at >= timestamptz '2026-12-24 00:00:00+05:30'),
 last_run_at timestamptz
);
CREATE TABLE mass_core.ids_audit_export_outbox(
 audit_id uuid PRIMARY KEY REFERENCES mass_foundation.audit_events(id),
 payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object'),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0),
 request_id bigint,
 queued_at timestamptz,
 retry_after timestamptz NOT NULL DEFAULT clock_timestamp(),
 delivered_at timestamptz,
 last_status integer
);
CREATE INDEX ids_audit_export_pending ON mass_core.ids_audit_export_outbox(retry_after,audit_id) WHERE delivered_at IS NULL;
ALTER TABLE mass_core.ids_audit_export_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_core.ids_audit_export_config FORCE ROW LEVEL SECURITY;
ALTER TABLE mass_core.ids_audit_export_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_core.ids_audit_export_outbox FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_access ON mass_core.ids_audit_export_config TO mass_core_owner USING(true) WITH CHECK(true);
CREATE POLICY owner_access ON mass_core.ids_audit_export_outbox TO mass_core_owner USING(true) WITH CHECK(true);
REVOKE ALL ON mass_core.ids_audit_export_config,mass_core.ids_audit_export_outbox FROM PUBLIC,anon,authenticated,service_role;
RESET ROLE;
SET LOCAL ROLE mass_foundation_owner;
GRANT SELECT(id) ON mass_foundation.audit_events TO mass_core_owner;
-- The previous ledger migration also installs an equivalent metadata policy.
CREATE POLICY ids_export_metadata ON mass_foundation.audit_events FOR SELECT TO mass_core_owner USING(true);
GRANT SELECT(actor_user_id,changed_at,entity_type,operation,batch_id) ON mass_foundation.audit_events TO mass_core_owner;
SET LOCAL ROLE mass_core_owner;

CREATE FUNCTION mass_core.ids_audit_export_event(p_audit uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object(
  'event','ids_audited_row_change','distinct_id',a.actor_user_id::text,
  'timestamp',to_char(a.changed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'properties',jsonb_build_object(
   '$insert_id',md5('mass-preview-audit-v1:'||a.id::text),
   '$geoip_disable',true,'$process_person_profile',false,
   'audit_key',md5('mass-preview-audit-v1:'||a.id::text),
   'account_id',a.actor_user_id::text,
   'staff_name',coalesce(nullif(u.display_name,''),a.actor_user_id::text),
   'section',CASE a.entity_type
    WHEN 'core.children' THEN 'profiles' WHEN 'core.private_child_profiles' THEN 'profiles'
    WHEN 'core.enrolments' THEN 'profiles' WHEN 'core.assessment_results' THEN 'assessments'
    WHEN 'core.attendance_records' THEN 'attendance' WHEN 'core.cluster_officer_visits' THEN 'visits'
    WHEN 'core.cohort_memberships' THEN 'morarji' WHEN 'core.morarji_outcomes' THEN 'morarji'
    WHEN 'core.centres' THEN 'admin' END,
   'operation',a.operation,'environment','preview','source','supabase_audit'))
 FROM mass_foundation.audit_events a LEFT JOIN mass_core.application_users u ON u.user_id=a.actor_user_id
 WHERE a.id=p_audit AND a.actor_user_id IS NOT NULL AND a.batch_id IS NULL
  AND a.operation IN ('INSERT','UPDATE') AND a.entity_type IN
   ('core.children','core.private_child_profiles','core.enrolments','core.assessment_results',
    'core.attendance_records','core.cluster_officer_visits','core.cohort_memberships','core.morarji_outcomes','core.centres');
$$;

CREATE FUNCTION mass_core.sync_ids_audit_posthog() RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET statement_timeout='15s' AS $$
DECLARE cfg mass_core.ids_audit_export_config; batch jsonb; ids uuid[]; request bigint; queued integer;
BEGIN
 IF NOT pg_try_advisory_xact_lock(hashtextextended('MASS.ids.audit.export.preview',0)) THEN RETURN 0; END IF;
 SELECT * INTO cfg FROM mass_core.ids_audit_export_config WHERE singleton FOR UPDATE;
 IF NOT FOUND OR NOT cfg.enabled OR cfg.project_ref<>'nilzfsahxoxibvrwsqkd' THEN RETURN 0; END IF;
 UPDATE mass_core.ids_audit_export_config SET last_run_at=clock_timestamp() WHERE singleton;

 -- A lost/expired unlogged pg_net response is retried from the durable outbox.
 -- Only an acknowledged HTTP response advances delivery; retries keep the key.
 UPDATE mass_core.ids_audit_export_outbox o SET delivered_at=clock_timestamp(),last_status=r.status_code
 FROM net._http_response r WHERE o.request_id=r.id AND o.delivered_at IS NULL
  AND r.status_code=200 AND coalesce(r.timed_out,false)=false AND r.error_msg IS NULL
  AND r.content ~ '"status"\s*:\s*1([^0-9]|$)';
 UPDATE mass_core.ids_audit_export_outbox o SET request_id=NULL,
  last_status=(SELECT r.status_code FROM net._http_response r WHERE r.id=o.request_id LIMIT 1),
  retry_after=clock_timestamp()+make_interval(secs=>least(3600,(60*power(2,least(o.attempts,6)))::integer))
 WHERE o.delivered_at IS NULL AND o.request_id IS NOT NULL AND
  (o.queued_at<clock_timestamp()-interval '10 minutes' OR EXISTS
   (SELECT 1 FROM net._http_response r WHERE r.id=o.request_id));

 -- Scan committed audit records, not a time cursor: transactions that commit late
 -- remain eligible. No event is enqueued for rolled-back or failed writes.
 INSERT INTO mass_core.ids_audit_export_outbox(audit_id,payload)
 SELECT a.id,mass_core.ids_audit_export_event(a.id) FROM mass_foundation.audit_events a
 WHERE a.changed_at>=cfg.starts_at AND a.actor_user_id IS NOT NULL AND a.batch_id IS NULL
  AND a.operation IN ('INSERT','UPDATE') AND a.entity_type IN
   ('core.children','core.private_child_profiles','core.enrolments','core.assessment_results',
    'core.attendance_records','core.cluster_officer_visits','core.cohort_memberships','core.morarji_outcomes','core.centres')
  AND NOT EXISTS(SELECT 1 FROM mass_core.ids_audit_export_outbox o WHERE o.audit_id=a.id)
 ORDER BY a.changed_at,a.id LIMIT 500 ON CONFLICT DO NOTHING;
 SELECT array_agg(audit_id ORDER BY audit_id),jsonb_agg(payload ORDER BY audit_id) INTO ids,batch
 FROM (SELECT audit_id,payload FROM mass_core.ids_audit_export_outbox
  WHERE delivered_at IS NULL AND request_id IS NULL AND retry_after<=clock_timestamp()
  ORDER BY retry_after,audit_id LIMIT 100 FOR UPDATE) pending;
 IF ids IS NULL THEN RETURN 0; END IF;
 SELECT net.http_post(url:='https://us.i.posthog.com/batch/',
  body:=jsonb_build_object('api_key',cfg.project_token,'batch',batch),
  headers:='{"Content-Type":"application/json"}'::jsonb,timeout_milliseconds:=10000) INTO request;
 IF request IS NULL THEN RAISE EXCEPTION 'audit export did not queue'; END IF;
 UPDATE mass_core.ids_audit_export_outbox SET request_id=request,queued_at=clock_timestamp(),attempts=attempts+1
 WHERE audit_id=ANY(ids);
 GET DIAGNOSTICS queued=ROW_COUNT;
 RETURN queued;
END;$$;
REVOKE ALL ON FUNCTION mass_core.ids_audit_export_event(uuid),mass_core.sync_ids_audit_posthog() FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
