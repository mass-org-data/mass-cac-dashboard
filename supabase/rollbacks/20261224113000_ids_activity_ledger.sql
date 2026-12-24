-- Preserve collected evidence. Run only with separate deployment approval.
BEGIN;
SET LOCAL ROLE mass_core_owner;
REVOKE EXECUTE ON FUNCTION mass_api.record_ids_usage(text),mass_api.read_ids_activity(date,date,integer) FROM authenticated;
CREATE OR REPLACE FUNCTION mass_api.get_ids_activity_capabilities() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM mass_core.require_staff_session();
 RETURN jsonb_build_object('version',1,'can_view',false);
END;$$;
NOTIFY pgrst,'reload schema';
COMMIT;
