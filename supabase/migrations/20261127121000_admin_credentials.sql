BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;

ALTER TABLE mass_core.application_users ADD COLUMN display_name text CHECK(length(btrim(display_name)) BETWEEN 1 AND 160);
ALTER TABLE mass_core.user_administration_requests DROP CONSTRAINT user_administration_requests_action_check,
 ADD CONSTRAINT user_administration_requests_action_check CHECK(action IN ('invite','link','role','assign','unassign','deactivate','reactivate','catalog','create','resetPassword','editName','editLogin'));

ALTER TABLE mass_core.user_administration_requests DROP CONSTRAINT user_administration_requests_failure_check,
 ADD CONSTRAINT user_administration_requests_failure_check CHECK(failure IN ('auth_unavailable','invite_needs_review','auth_sync_failed','login_in_use'));
ALTER TABLE mass_core.administration_events DROP CONSTRAINT administration_events_failure_check,
 ADD CONSTRAINT administration_events_failure_check CHECK(failure IN ('auth_unavailable','invite_needs_review','auth_sync_failed','login_in_use'));

-- Existing invite/link evidence and already-provisioned Auth users are retained.
-- Close admission of new requests at the bridge as well as at the Edge Function.
ALTER FUNCTION mass_core.administration_prepare(uuid,uuid,text,jsonb) RENAME TO administration_prepare_legacy;
REVOKE EXECUTE ON FUNCTION mass_core.administration_prepare_legacy(uuid,uuid,text,jsonb) FROM mass_user_admin_bridge;
CREATE FUNCTION mass_core.administration_prepare(p_actor uuid,p_id uuid,p_action text,p_input jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF p_action IN ('invite','link') THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='provisioning action retired'; END IF;
 RETURN mass_core.administration_prepare_legacy(p_actor,p_id,p_action,p_input);
END;
$$;

ALTER FUNCTION mass_core.administration_directory(uuid,jsonb) RENAME TO administration_directory_legacy;
REVOKE EXECUTE ON FUNCTION mass_core.administration_directory_legacy(uuid,jsonb) FROM mass_user_admin_bridge;
CREATE FUNCTION mass_core.administration_directory(p_actor uuid,p_candidates jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE page jsonb:=mass_core.administration_directory_legacy(p_actor,p_candidates);
BEGIN
 RETURN jsonb_build_object('users',(
  SELECT coalesce(jsonb_agg(u.value||jsonb_build_object('displayName',a.display_name,'pending',
   CASE WHEN r.action='editLogin' THEN (u.value->'pending')||jsonb_build_object('email',r.input->>'email') ELSE u.value->'pending' END
  ) ORDER BY u.ordinality),'[]'::jsonb)
  FROM jsonb_array_elements(page->'users') WITH ORDINALITY u
  JOIN mass_core.application_users a ON a.user_id=(u.value->>'id')::uuid
  LEFT JOIN mass_core.user_administration_requests r ON r.id=(u.value#>>'{pending,id}')::uuid),
 'pendingCreates',(
  SELECT coalesce(jsonb_agg(q.input||jsonb_build_object('id',q.id) ORDER BY q.created_at),'[]'::jsonb)
  FROM (SELECT id,input,created_at FROM mass_core.user_administration_requests
   WHERE action='create' AND state IN ('pending','retry') ORDER BY created_at LIMIT 20) q));
END;
$$;

CREATE UNIQUE INDEX one_pending_account_creation_per_login
 ON mass_core.user_administration_requests((input->>'email')) WHERE action='create' AND state IN ('pending','retry');

CREATE FUNCTION mass_core.administration_credential_prepare(p_actor uuid,p_id uuid,p_action text,p_input jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE req mass_core.user_administration_requests; account mass_core.application_users;
 subject uuid; name_value text:=p_input->>'displayName'; login_id text:=p_input->>'email';
 result jsonb;
BEGIN
 PERFORM pg_advisory_xact_lock(1935181321,7);
 PERFORM mass_core.require_administration_leader(p_actor);
 IF p_id IS NULL OR p_action IS NULL OR p_action NOT IN ('create','resetPassword','editName','editLogin')
    OR jsonb_typeof(p_input) IS DISTINCT FROM 'object' THEN
  RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid credential action';
 END IF;
 SELECT * INTO req FROM mass_core.user_administration_requests WHERE id=p_id FOR UPDATE;
 IF FOUND THEN
  IF req.action<>p_action OR req.input<>p_input OR (req.actor_id<>p_actor AND req.state NOT IN ('pending','retry')) THEN
   RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='request identity conflict';
  END IF;
  IF req.state IN ('complete','failed') THEN RETURN req.result||'{"replayed":true}'; END IF;
  RETURN jsonb_build_object('state','pending','subject',req.subject_id);
 END IF;
 IF p_action IN ('create','editName') AND coalesce(length(btrim(name_value)),0) NOT BETWEEN 1 AND 160 THEN
  RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='display name required';
 END IF;
 IF p_action IN ('create','editLogin') AND (login_id IS NULL OR length(login_id)>254
    OR login_id<>lower(btrim(login_id)) OR login_id !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') THEN
  RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid Login ID';
 END IF;
 IF p_action='create' THEN
  IF (p_input-ARRAY['email','displayName','role'])<>'{}' OR coalesce(p_input->>'role','') NOT IN ('Teacher','Cluster Officer','Leadership') THEN
   RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid account details';
  END IF;
 ELSE
  IF (p_input-(CASE p_action WHEN 'editName' THEN ARRAY['subject','version','displayName']
                WHEN 'editLogin' THEN ARRAY['subject','version','email'] ELSE ARRAY['subject','version'] END))<>'{}' THEN
   RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid account details';
  END IF;
  subject:=(p_input->>'subject')::uuid;
  SELECT * INTO account FROM mass_core.application_users WHERE user_id=subject FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='account unavailable'; END IF;
  PERFORM mass_core.expected_version(account.row_version,(p_input->>'version')::bigint);
  IF p_action='resetPassword' AND p_actor=subject THEN
   RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='use self-service password change';
  END IF;
  IF EXISTS(SELECT 1 FROM mass_core.user_administration_requests WHERE subject_id=subject AND state IN ('pending','retry')) THEN
   RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='finish pending Auth action first';
  END IF;
 END IF;
 IF p_action='resetPassword' THEN
  UPDATE mass_core.application_users SET require_current_auth_session=true WHERE user_id=subject;
  DELETE FROM mass_core.administration_auth_sessions WHERE user_id=subject;
 END IF;
 IF p_action='editName' THEN
  UPDATE mass_core.application_users SET display_name=btrim(name_value),row_version=row_version+1 WHERE user_id=subject;
  result:='{"state":"complete"}';
 ELSE
  result:=jsonb_build_object('state','pending','subject',subject);
 END IF;
 INSERT INTO mass_core.user_administration_requests(id,actor_id,subject_id,action,input,state,result)
 VALUES(p_id,p_actor,subject,p_action,p_input,result->>'state',result);
 INSERT INTO mass_core.administration_events(request_id,actor_id,subject_id,action,outcome,changes)
 VALUES(p_id,p_actor,subject,p_action,CASE WHEN p_action='editName' THEN 'complete' ELSE 'started' END,
  CASE WHEN p_action='editName' THEN jsonb_build_object('fromDisplayName',account.display_name,'displayName',btrim(name_value)) ELSE '{}' END);
 RETURN result;
END;
$$;

CREATE FUNCTION mass_core.administration_credential_finish(p_actor uuid,p_id uuid,p_subject uuid,p_failure text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE req mass_core.user_administration_requests; outcome_json jsonb; step text;
BEGIN
 PERFORM pg_advisory_xact_lock(1935181321,7);
 PERFORM mass_core.require_administration_leader(p_actor);
 SELECT * INTO req FROM mass_core.user_administration_requests WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR req.action NOT IN ('create','resetPassword','editLogin') OR req.state NOT IN ('pending','retry') THEN
  RAISE EXCEPTION USING ERRCODE='PT409', MESSAGE='no pending credential operation';
 END IF;
 IF p_failure IS NOT NULL THEN
  IF p_failure NOT IN ('auth_unavailable','auth_sync_failed','login_in_use') THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invalid Auth outcome'; END IF;
  step:=CASE WHEN p_failure='login_in_use' THEN 'failed' ELSE 'retry' END;
  p_subject:=req.subject_id;
 ELSE
  IF p_subject IS NULL THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='Auth subject required'; END IF;
  IF req.action='create' THEN
   INSERT INTO mass_core.application_users(user_id,display_name,role_code,status,starts_at,approval_reference,approved_by,approved_at)
   VALUES(p_subject,btrim(req.input->>'displayName'),req.input->>'role','Active',statement_timestamp(),'Leadership direct Auth provisioning',p_actor,statement_timestamp());
  ELSE
   IF p_subject IS DISTINCT FROM req.subject_id THEN RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='Auth subject mismatch'; END IF;
   UPDATE mass_core.application_users SET require_current_auth_session=(require_current_auth_session OR req.action='resetPassword'),
    row_version=row_version+1 WHERE user_id=p_subject;
   IF req.action='resetPassword' THEN DELETE FROM mass_core.administration_auth_sessions WHERE user_id=p_subject; END IF;
  END IF;
  step:='complete';
 END IF;
 outcome_json:=jsonb_build_object('state',step,'failure',p_failure);
 UPDATE mass_core.user_administration_requests SET subject_id=p_subject,state=step,failure=p_failure,result=outcome_json WHERE id=p_id;
 INSERT INTO mass_core.administration_events(request_id,actor_id,subject_id,action,outcome,failure)
 VALUES(p_id,p_actor,p_subject,req.action,step,p_failure);
 RETURN outcome_json;
END;
$$;

DO $$
DECLARE definition text; anchor text:=$guard$IF account.status<>'Active' THEN$guard$;
BEGIN
 definition:=pg_get_functiondef('mass_core.administration_access_token_hook(jsonb)'::regprocedure);
 IF position(anchor IN definition)=0 THEN RAISE EXCEPTION 'Unexpected Auth hook definition'; END IF;
 EXECUTE replace(definition,anchor,$guard$IF account.status<>'Active' OR EXISTS(
  SELECT 1 FROM mass_core.user_administration_requests r WHERE r.subject_id=account.user_id
   AND r.action='resetPassword' AND r.state IN ('pending','retry')
 ) THEN$guard$);
END;
$$;

CREATE FUNCTION mass_core.authorize_self_password_change(p_actor uuid) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM mass_core.application_users u WHERE u.user_id=p_actor AND u.status='Active'
  AND (NOT u.require_current_auth_session OR mass_core.administration_session_is_current(p_actor,current_setting('mass.administration_session',true)))) THEN
  RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='active application session required';
 END IF;
END;
$$;
REVOKE ALL ON FUNCTION mass_core.administration_prepare(uuid,uuid,text,jsonb),mass_core.administration_directory(uuid,jsonb),
 mass_core.administration_credential_prepare(uuid,uuid,text,jsonb),mass_core.administration_credential_finish(uuid,uuid,uuid,text),
 mass_core.authorize_self_password_change(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION mass_core.administration_prepare(uuid,uuid,text,jsonb),mass_core.administration_directory(uuid,jsonb),
 mass_core.administration_credential_prepare(uuid,uuid,text,jsonb),mass_core.administration_credential_finish(uuid,uuid,uuid,text),
 mass_core.authorize_self_password_change(uuid) TO mass_user_admin_bridge;

COMMIT;
