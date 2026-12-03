-- Inverse of the confirmed weekday classification patch. No source facts change.
-- Execute as a separately recorded, reviewed migration; retain the forward receipt.
BEGIN;
SET LOCAL ROLE mass_core_owner;
DO $rollback$
DECLARE original text; updated text;
BEGIN
 original:=pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure);
 updated:=replace(original,$new$LEFT JOIN LATERAL (
  SELECT coalesce(
   (SELECT calendar.is_scheduled FROM mass_core.cac_sessions calendar
    WHERE calendar.centre_id=p.centre_id AND calendar.shift_code=p.shift_code AND calendar.session_date=d::date),
   CASE WHEN d::date>=DATE '2026-04-01' AND d::date<DATE '2027-04-01'
     AND EXISTS(SELECT 1 FROM mass_core.centres confirmed_centre
       WHERE confirmed_centre.id=p.centre_id AND confirmed_centre.label IN ('Aralimatti','Avaradi'))
    THEN d::date>=DATE '2026-07-01' AND extract(isodow FROM d::date) BETWEEN 1 AND 5
    ELSE NULL::boolean END
  ) is_scheduled
 ) c ON true$new$,$old$LEFT JOIN mass_core.cac_sessions c ON c.centre_id=p.centre_id AND c.shift_code=p.shift_code AND c.session_date=d::date$old$);
 IF updated=original THEN RAISE EXCEPTION 'Weekday rollback did not match'; END IF;
 EXECUTE updated;
END;$rollback$;
NOTIFY pgrst,'reload schema';
COMMIT;
