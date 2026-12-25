-- Retain audit/outbox evidence. Do not drop extensions or replay the migration.
BEGIN;
UPDATE mass_core.ids_audit_export_config SET enabled=false WHERE singleton;
SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname='mass-ids-audit-preview';
REVOKE ALL ON FUNCTION mass_core.ids_audit_export_event(uuid),mass_core.sync_ids_audit_posthog() FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
