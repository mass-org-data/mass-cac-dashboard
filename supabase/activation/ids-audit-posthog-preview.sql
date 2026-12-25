-- Operator-only Preview dependency/schedule activation. No credential is stored
-- in this file. The worker returns immediately until its private config is set.
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
REVOKE ALL ON SCHEMA net,cron FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA net FROM PUBLIC,anon,authenticated,service_role;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA net,cron FROM PUBLIC,anon,authenticated,service_role;
GRANT USAGE ON SCHEMA net TO mass_core_owner;
GRANT SELECT(id,status_code,content,timed_out,error_msg) ON net._http_response TO mass_core_owner;
GRANT EXECUTE ON FUNCTION net.http_post(text,jsonb,jsonb,jsonb,integer) TO mass_core_owner;
-- The installed pg_net uses an invoker http_post, including these helpers.
GRANT EXECUTE ON FUNCTION net._urlencode_string(varchar),net._encode_url_with_params_array(text,text[]),net.wake() TO mass_core_owner;
GRANT INSERT(method,url,headers,body,timeout_milliseconds),SELECT(id) ON net.http_request_queue TO mass_core_owner;
GRANT USAGE ON SEQUENCE net.http_request_queue_id_seq TO mass_core_owner;
SELECT cron.schedule('mass-ids-audit-preview','* * * * *','SELECT mass_core.sync_ids_audit_posthog();');
