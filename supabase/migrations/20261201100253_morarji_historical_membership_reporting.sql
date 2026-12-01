-- Explicit year-specific Morarji memberships remain reportable after a child's CAC grade changes.
BEGIN;
SET LOCAL ROLE mass_core_owner;
DO $patch$
DECLARE original text;updated text;
BEGIN
 original:=pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure);
 updated:=replace(original,
  $old$WHERE e.centre_id=ANY(p_centres) AND e.grade_label='5' AND (p_grade IS NULL OR e.grade_label=p_grade)$old$,
  $new$WHERE m.centre_id=ANY(p_centres) AND (p_grade IS NULL OR e.grade_label=p_grade)$new$);
 IF updated=original OR position('cohort_records AS(' IN original)=0
  OR position('-- MASS_ACTIVATION_GUARD_V1' IN original)=0
  OR position('require_staff_session' IN original)=0 THEN
  RAISE EXCEPTION 'Morarji historical membership reporting patch did not match';END IF;
 EXECUTE updated;
END;$patch$;
NOTIFY pgrst,'reload schema';
COMMIT;
