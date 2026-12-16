-- Important Day celebrations: CAC attendance facts, separate codes, immutable receipts.
-- Install with activation seal and canonical ledger entry in one transaction.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;
ALTER TABLE mass_core.attendance_codes DROP CONSTRAINT attendance_codes_code_check;
ALTER TABLE mass_core.attendance_codes ADD CONSTRAINT attendance_codes_code_check CHECK(code IN ('P','A','L','WO','MM','H','MMP','MMA','ADP','ADA','IDP','IDA'));
INSERT INTO mass_core.attendance_codes(code,meaning) VALUES ('IDP','Important Day present'),('IDA','Important Day absent');
ALTER TABLE mass_core.attendance_records DROP CONSTRAINT attendance_records_session_type_check;
ALTER TABLE mass_core.attendance_records ADD CONSTRAINT attendance_records_session_type_check CHECK(session_type IN ('Classroom','Monthly Meeting','Activity Day','Important Day'));
ALTER TABLE mass_core.attendance_records DROP CONSTRAINT attendance_session_shape;
ALTER TABLE mass_core.attendance_records ADD CONSTRAINT attendance_session_shape CHECK(
 (session_type='Classroom' AND session_subtype IS NULL AND code NOT IN ('MMP','MMA','ADP','ADA','IDP','IDA'))
 OR (session_type='Monthly Meeting' AND session_subtype IS NULL AND code IN ('MMP','MMA'))
 OR (session_type='Activity Day' AND session_subtype IS NOT NULL AND session_subtype IN ('Cultural Activity 1','Cultural Activity 2','Sports Activity 1','Sports Activity 2') AND code IN ('ADP','ADA'))
 OR (session_type='Important Day' AND session_subtype IS NULL AND code IN ('IDP','IDA')));
CREATE TABLE mass_core.important_day_actions(
 request_id uuid PRIMARY KEY,actor_user_id uuid NOT NULL,centre_id uuid NOT NULL REFERENCES mass_core.centres(id),
 event_date date NOT NULL,celebration_name text NOT NULL CHECK(length(btrim(celebration_name)) BETWEEN 1 AND 120),
 deleted boolean NOT NULL,reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 300),
 signature text NOT NULL,before_records jsonb NOT NULL,changed_count integer NOT NULL,
 changed_at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE INDEX important_day_latest ON mass_core.important_day_actions(centre_id,event_date,changed_at DESC,request_id DESC);
ALTER TABLE mass_core.important_day_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_core.important_day_actions FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_access ON mass_core.important_day_actions TO mass_core_owner USING(true) WITH CHECK(true);
CREATE TRIGGER immutable_important_day BEFORE UPDATE OR DELETE ON mass_core.important_day_actions FOR EACH ROW EXECUTE FUNCTION mass_core.guard_directory_immutable();
CREATE TRIGGER no_truncate_important_day BEFORE TRUNCATE ON mass_core.important_day_actions FOR EACH STATEMENT EXECUTE FUNCTION mass_core.guard_directory_immutable();
REVOKE ALL ON mass_core.important_day_actions FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION mass_api.read_important_day(p_centre uuid,p_date date) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE base jsonb;records jsonb;event mass_core.important_day_actions;
BEGIN
 PERFORM mass_core.require_staff_session();
 IF p_centre IS NULL OR NOT mass_core.can_write(p_centre) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centre write required';END IF;
 -- Reuse the date/centre authorization and authoritative CAC enrolment roster.
 base:=mass_api.read_combined_student_session(p_centre,p_date,'Monthly Meeting',NULL);
 records:=mass_core.student_session_snapshot(p_centre,'Morning',p_date,'Important Day',NULL)||mass_core.student_session_snapshot(p_centre,'Evening',p_date,'Important Day',NULL);
 SELECT * INTO event FROM mass_core.important_day_actions WHERE centre_id=p_centre AND event_date=p_date ORDER BY changed_at DESC,request_id DESC LIMIT 1;
 RETURN jsonb_build_object('roster',base->'roster','marks',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',x->'id','version',x->'row_version','enrolment',x->'enrolment_id','code',CASE WHEN x->>'code'='IDP' THEN 'P' ELSE 'A' END)),'[]'::jsonb) FROM jsonb_array_elements(records)x),
 'recorded',jsonb_array_length(records),'celebration_name',CASE WHEN event.deleted THEN '' ELSE coalesce(event.celebration_name,'') END,
 'token',md5(jsonb_build_array(records,base->'roster',event.request_id)::text));
END;$$;

CREATE FUNCTION mass_api.save_important_day(p_request uuid,p_centre uuid,p_date date,p_name text,p_token text,p_rows jsonb,p_reason text,p_delete boolean DEFAULT false)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE previous mass_core.important_day_actions;signature text;current jsonb;before_rows jsonb;r jsonb;e mass_core.enrolments;old mass_core.attendance_records;stored_code text;n integer:=0;
BEGIN
 -- MASS_ACTIVATION_GUARD_V1
 PERFORM mass_core.require_operation_enabled('attendance_entry');
 PERFORM mass_core.require_staff_session();
 IF p_request IS NULL OR p_centre IS NULL OR NOT mass_core.can_write(p_centre) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='assigned centre write required';END IF;
 IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 120 OR p_token IS NULL OR p_reason IS NULL OR length(btrim(p_reason)) NOT BETWEEN 1 AND 300 OR p_delete IS NULL
 OR jsonb_typeof(p_rows) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rows) NOT BETWEEN 1 AND 1000
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_rows)x WHERE jsonb_typeof(x) IS DISTINCT FROM 'object' OR NOT (x ? 'enrolment') OR NOT (x ? 'code') OR x->>'enrolment' IS NULL OR (x->>'code' IS NOT NULL AND x->>'code' NOT IN ('P','A')))
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_rows)x GROUP BY x->>'enrolment' HAVING count(*)>1)
 OR (p_delete AND EXISTS(SELECT 1 FROM jsonb_array_elements(p_rows)x WHERE x->>'code' IS NOT NULL)) THEN
 RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='named celebration and bounded explicit marks required';END IF;
 signature:=md5(jsonb_build_array(p_centre,p_date,p_name,p_token,p_rows,p_reason,p_delete)::text);
 PERFORM pg_advisory_xact_lock(hashtextextended('important-day-request.'||p_request::text,0));
 SELECT * INTO previous FROM mass_core.important_day_actions WHERE request_id=p_request;
 IF FOUND THEN
  IF previous.actor_user_id IS DISTINCT FROM mass_core.request_user_id() OR previous.signature<>signature THEN RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='request identity conflict';END IF;
  RETURN previous.changed_count;
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('important-day.'||p_centre||'.'||p_date,0));
 -- Serialize with versioned single-record corrections/deletions before reading the token.
 PERFORM a.id FROM mass_core.attendance_records a WHERE a.centre_id=p_centre AND a.attendance_date=p_date AND a.session_type='Important Day' ORDER BY a.id FOR UPDATE;
 current:=mass_api.read_important_day(p_centre,p_date);
 IF current->>'token' IS DISTINCT FROM p_token THEN RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='celebration or roster changed; reload the register';END IF;
 IF jsonb_array_length(p_rows)<>jsonb_array_length(current->'roster') OR EXISTS(SELECT 1 FROM jsonb_array_elements(current->'roster')x WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_rows)y WHERE y->>'enrolment'=x->>'id')) THEN
 RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='student roster changed; reload the register';END IF;
 IF NOT p_delete AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_rows)x WHERE x->>'code' IN ('P','A')) THEN
 RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='mark at least one student';END IF;
 IF NOT EXISTS(SELECT 1 FROM mass_core.centres WHERE id=p_centre AND status='Active') THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active centre required';END IF;
 IF (current->>'recorded')::integer=0 AND NOT EXISTS(SELECT 1 FROM mass_core.academic_years y WHERE y.status='Active' AND p_date>=y.starts_on AND p_date<y.ends_before) THEN RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='new celebration requires active academic year';END IF;
 before_rows:=mass_core.student_session_snapshot(p_centre,'Morning',p_date,'Important Day',NULL)||mass_core.student_session_snapshot(p_centre,'Evening',p_date,'Important Day',NULL);
 FOR r IN SELECT x FROM jsonb_array_elements(p_rows)x ORDER BY x->>'enrolment' LOOP
  e:=mass_core.writable_enrolment((r->>'enrolment')::uuid);
  IF e.centre_id<>p_centre OR p_date<e.starts_on OR (e.ends_before IS NOT NULL AND p_date>=e.ends_before) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='mark outside celebration roster';END IF;
  SELECT * INTO old FROM mass_core.attendance_records WHERE child_id=e.child_id AND centre_id=p_centre AND shift_code=e.shift_code AND attendance_date=p_date AND session_type='Important Day' AND session_subtype IS NULL FOR UPDATE;
  IF old.id IS NOT NULL AND old.enrolment_id<>e.id THEN RAISE EXCEPTION USING ERRCODE='PT409',MESSAGE='student enrolment changed';END IF;
  IF r->>'code' IS NULL THEN
   IF old.id IS NOT NULL THEN PERFORM mass_api.delete_attendance_record(md5(p_request::text||'.'||old.id::text)::uuid,old.id,old.row_version,p_reason);n:=n+1;END IF;
  ELSE
   stored_code:=CASE WHEN r->>'code'='P' THEN 'IDP' ELSE 'IDA' END;
   IF old.id IS NULL THEN
    INSERT INTO mass_core.attendance_records(child_id,centre_id,shift_code,enrolment_id,attendance_date,code,session_type,session_subtype) VALUES(e.child_id,p_centre,e.shift_code,e.id,p_date,stored_code,'Important Day',NULL);n:=n+1;
   ELSIF old.code IS DISTINCT FROM stored_code THEN UPDATE mass_core.attendance_records SET code=stored_code WHERE id=old.id;n:=n+1;
   END IF;
  END IF;
 END LOOP;
 INSERT INTO mass_core.important_day_actions(request_id,actor_user_id,centre_id,event_date,celebration_name,deleted,reason,signature,before_records,changed_count)
 VALUES(p_request,mass_core.request_user_id(),p_centre,p_date,btrim(p_name),p_delete,btrim(p_reason),signature,before_rows,n);
 RETURN n;
END;$$;

DO $patch_register$
DECLARE d text;
BEGIN
 d:=pg_get_functiondef('mass_api.attendance_register_page_v3(uuid[],date,date,text,text,text,integer,integer,text,boolean,text)'::regprocedure);
 IF strpos(d,'FROM all_rows WHERE session_type IN (''Monthly Meeting'',''Activity Day'')')=0 THEN RAISE EXCEPTION 'Expected combined event register';END IF;
 d:=replace(d,'''Monthly Meeting'',''Activity Day''','''Monthly Meeting'',''Activity Day'',''Important Day''');
 d:=replace(d,'''MMP'',''ADP''','''MMP'',''ADP'',''IDP''');
 d:=replace(d,'SELECT s.request_id,s.actor_user_id,s.changed_at FROM mass_core.student_session_actions s',
 'SELECT i.request_id,i.actor_user_id,i.changed_at FROM mass_core.important_day_actions i WHERE i.centre_id=a.centre_id AND i.event_date=a.attendance_date AND a.session_type=''Important Day'' UNION ALL SELECT s.request_id,s.actor_user_id,s.changed_at FROM mass_core.student_session_actions s');
 d:=replace(d,'jsonb_agg(to_jsonb(x)-''centre_label'')','jsonb_agg((to_jsonb(x)-''centre_label'')||CASE WHEN x.session_type=''Important Day'' THEN jsonb_build_object(''celebration_name'',(SELECT i.celebration_name FROM mass_core.important_day_actions i WHERE i.centre_id=x.centre_id AND i.event_date=x.attendance_date ORDER BY i.changed_at DESC,i.request_id DESC LIMIT 1)) ELSE ''{}''::jsonb END)');
 EXECUTE d;
 d:=pg_get_functiondef('mass_api.get_attendance_register_capabilities()'::regprocedure);
 IF strpos(d,'''combined_student_sessions'',true')=0 THEN RAISE EXCEPTION 'Expected combined capability';END IF;
 EXECUTE replace(d,'''combined_student_sessions'',true','''combined_student_sessions'',true,''important_day'',true');
END;$patch_register$;
REVOKE ALL ON FUNCTION mass_api.read_important_day(uuid,date),mass_api.save_important_day(uuid,uuid,date,text,text,jsonb,text,boolean) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION mass_api.read_important_day(uuid,date),mass_api.save_important_day(uuid,uuid,date,text,text,jsonb,text,boolean) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
