-- Confirmed 2 December: Aralimatti/Avaradi classes Monday-Friday, Saturday activities.
-- This supplies a missing calendar for the below-15 CLASSROOM-day classification only.
-- Source marks, attendance percentages, explicit calendar exceptions and other centres
-- remain unchanged. April-June 2026 had no classes; later academic years are unconfirmed.
BEGIN;
SET LOCAL ROLE mass_core_owner;
DO $patch$
DECLARE original text; updated text;
 old_join text := $old$LEFT JOIN mass_core.cac_sessions c ON c.centre_id=p.centre_id AND c.shift_code=p.shift_code AND c.session_date=d::date$old$;
 new_join text := $new$LEFT JOIN LATERAL (
  SELECT coalesce(
   (SELECT calendar.is_scheduled FROM mass_core.cac_sessions calendar
    WHERE calendar.centre_id=p.centre_id AND calendar.shift_code=p.shift_code AND calendar.session_date=d::date),
   CASE WHEN d::date>=DATE '2026-04-01' AND d::date<DATE '2027-04-01'
     AND EXISTS(SELECT 1 FROM mass_core.centres confirmed_centre
       WHERE confirmed_centre.id=p.centre_id AND confirmed_centre.label IN ('Aralimatti','Avaradi'))
    THEN d::date>=DATE '2026-07-01' AND extract(isodow FROM d::date) BETWEEN 1 AND 5
    ELSE NULL::boolean END
  ) is_scheduled
 ) c ON true$new$;
BEGIN
 original:=pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure);
 IF position('-- MASS_ACTIVATION_GUARD_V1' IN original)=0
   OR position('require_staff_session' IN original)=0
   OR position('daily_coverage AS(' IN original)=0
   OR (length(original)-length(replace(original,old_join,'')))/length(old_join)<>1 THEN
  RAISE EXCEPTION 'Confirmed weekday calendar patch did not match the reviewed report';
 END IF;
 updated:=replace(original,old_join,new_join);
 EXECUTE updated;
END;$patch$;
NOTIFY pgrst,'reload schema';
COMMIT;
