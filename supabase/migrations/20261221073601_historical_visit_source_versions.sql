-- Assignment evidence and visit observations can come from different workbook
-- versions. Preserve the original assignment FK and every existing fact.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;
ALTER TABLE mass_import.historical_officer_visits
 ADD COLUMN visit_source_sha256 text
 CHECK(visit_source_sha256 IS NULL OR visit_source_sha256 ~ '^[0-9a-f]{64}$');
COMMENT ON COLUMN mass_import.historical_officer_visits.source_sha256 IS
 'Assignment evidence workbook SHA; retained in the original composite assignment FK. Also the visit workbook SHA when visit_source_sha256 is NULL.';
COMMENT ON COLUMN mass_import.historical_officer_visits.visit_source_sha256 IS
 'Actual visit observation workbook SHA when different from assignment evidence. NULL preserves the original same-workbook contract. The source_row_id must belong to this fingerprint.';
CREATE OR REPLACE FUNCTION mass_import.guard_historical_officer_evidence()
 RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE observation_sha text;
BEGIN
 IF TG_OP<>'INSERT' THEN
  RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='Historical visit evidence is immutable';
 END IF;
 observation_sha:=NEW.source_sha256;
 IF TG_TABLE_NAME='historical_officer_visits' THEN
  observation_sha:=coalesce(NEW.visit_source_sha256,NEW.source_sha256);
 END IF;
 IF NOT EXISTS(
  SELECT 1 FROM mass_foundation.source_rows r
  JOIN mass_foundation.source_sheets s ON s.id=r.sheet_id
  JOIN mass_foundation.source_files f ON f.id=s.file_id
  WHERE r.id=NEW.source_row_id AND f.sha256=observation_sha
 ) THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Visit source fingerprint mismatch';
 END IF;
 IF TG_TABLE_NAME='historical_officer_assignments' THEN
  IF NOT EXISTS(SELECT 1 FROM mass_foundation.source_files f
   WHERE f.id=NEW.review_file_id AND f.sha256=NEW.review_sha256) THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Visit review fingerprint mismatch';
  END IF;
 ELSE
  IF NEW.visit_date>(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Historical visit cannot be future';
  END IF;
 END IF;
 RETURN NEW;
END;$$;
-- CREATE OR REPLACE preserves the existing owner, execution ACL and triggers.
-- No public API, operational scope, activation gate or saved row is changed.
RESET ROLE;
COMMIT;
