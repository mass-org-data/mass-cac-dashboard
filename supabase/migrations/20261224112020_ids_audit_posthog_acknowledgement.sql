BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;
-- Capture's supported legacy endpoint currently acknowledges with status="Ok".
-- Keep the installed migration intact and accept only explicit valid replies.
CREATE FUNCTION mass_core.ids_audit_posthog_accepted(p_content text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE STRICT SET search_path=pg_catalog AS $$
DECLARE reply jsonb;
BEGIN
 reply:=p_content::jsonb;
 RETURN coalesce(jsonb_typeof(reply)='object' AND reply->'status' IN ('1'::jsonb,'"Ok"'::jsonb),false);
EXCEPTION WHEN invalid_text_representation THEN RETURN false;
END;$$;
REVOKE ALL ON FUNCTION mass_core.ids_audit_posthog_accepted(text) FROM PUBLIC,anon,authenticated,service_role;
DO $patch$
DECLARE definition text; needle text := $needle$AND r.content ~ '"status"\s*:\s*1([^0-9]|$)'$needle$;
BEGIN
 SELECT pg_get_functiondef('mass_core.sync_ids_audit_posthog()'::regprocedure) INTO definition;
 IF strpos(definition,needle)=0 OR length(definition)-length(replace(definition,needle,''))<>length(needle) THEN
  RAISE EXCEPTION 'Unexpected audit exporter acknowledgement; installation held';
 END IF;
 EXECUTE replace(definition,needle,'AND mass_core.ids_audit_posthog_accepted(r.content)');
END;$patch$;
COMMIT;
