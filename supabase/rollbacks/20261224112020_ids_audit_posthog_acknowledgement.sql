-- Pause delivery while preserving the acknowledgement fix and all evidence.
-- Do not restore the obsolete numeric-only acknowledgement or replay SQL.
BEGIN;
UPDATE mass_core.ids_audit_export_config SET enabled=false WHERE singleton;
SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname='mass-ids-audit-preview';
COMMIT;
