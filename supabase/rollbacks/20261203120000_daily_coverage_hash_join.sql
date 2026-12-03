-- ROLLBACK of the Overview timeout fix (restores the previous, slower text; same results). Original note:
-- Overview timeout fix (3 December 2026). The low-attendance daily_coverage step of
-- mass_api.reviewed_chart_metrics joined about 586,000 enrolment-days to attendance with a merge join
-- on enrolment only (26 million intermediate rows, 7.7 s), so the all-centre Overview report passed the
-- 8 s statement timeout. Same calculation and same rows (checked with EXCEPT on Production data):
-- the marks are read once and hash-joined on enrolment and date (about 0.9 s). No data or grants change.
BEGIN;
SET LOCAL ROLE mass_core_owner;
DO $patch$
DECLARE original text; updated text; old_block text; new_block text;
 old_classroom text := $old$daily_coverage AS(
 SELECT p.id,count(*) FILTER(WHERE c.is_scheduled AND a.code IN ('P','A','L')) scheduled,
 count(*) FILTER(WHERE c.is_scheduled AND a.code='P') present,
 bool_and(coalesce(c.is_scheduled=false OR a.code IN ('WO','MM','H') OR c.is_scheduled AND a.code IN ('P','A','L'),false)) IS TRUE complete
 FROM pop p CROSS JOIN LATERAL generate_series(greatest(p.starts_on,p_from),least(coalesce(p.ends_before-1,p_until-1),p_until-1,p_on),interval '1 day') d
 LEFT JOIN LATERAL (
  SELECT coalesce(
   (SELECT calendar.is_scheduled FROM mass_core.cac_sessions calendar
    WHERE calendar.centre_id=p.centre_id AND calendar.shift_code=p.shift_code AND calendar.session_date=d::date),
   CASE WHEN d::date>=DATE '2026-04-01' AND d::date<DATE '2027-04-01'
     AND EXISTS(SELECT 1 FROM mass_core.centres confirmed_centre
       WHERE confirmed_centre.id=p.centre_id AND confirmed_centre.label IN ('Aralimatti','Avaradi'))
    THEN d::date>=DATE '2026-07-01' AND extract(isodow FROM d::date) BETWEEN 1 AND 5
    ELSE NULL::boolean END
  ) is_scheduled
 ) c ON true
 LEFT JOIN mass_core.attendance_records a ON a.enrolment_id=p.id AND a.session_type='Classroom' AND a.attendance_date=d::date AND a.attendance_date>=p_from AND a.attendance_date<p_until GROUP BY p.id$old$;
 new_classroom text := $new$daily_coverage AS(
 WITH scope_days AS MATERIALIZED(
  SELECT p.id,p.centre_id,p.shift_code,d::date AS day
  FROM pop p CROSS JOIN LATERAL generate_series(greatest(p.starts_on,p_from),least(coalesce(p.ends_before-1,p_until-1),p_until-1,p_on),interval '1 day') d
 ),classroom_marks AS MATERIALIZED(
  SELECT x.enrolment_id,x.attendance_date,x.code FROM mass_core.attendance_records x
  WHERE x.session_type='Classroom' AND x.attendance_date>=p_from AND x.attendance_date<p_until)
 SELECT s.id,count(*) FILTER(WHERE c.is_scheduled AND a.code IN ('P','A','L')) scheduled,
 count(*) FILTER(WHERE c.is_scheduled AND a.code='P') present,
 bool_and(coalesce(c.is_scheduled=false OR a.code IN ('WO','MM','H') OR c.is_scheduled AND a.code IN ('P','A','L'),false)) IS TRUE complete
 FROM scope_days s
 LEFT JOIN LATERAL (
  SELECT coalesce(
   (SELECT calendar.is_scheduled FROM mass_core.cac_sessions calendar
    WHERE calendar.centre_id=s.centre_id AND calendar.shift_code=s.shift_code AND calendar.session_date=s.day),
   CASE WHEN s.day>=DATE '2026-04-01' AND s.day<DATE '2027-04-01'
     AND EXISTS(SELECT 1 FROM mass_core.centres confirmed_centre
       WHERE confirmed_centre.id=s.centre_id AND confirmed_centre.label IN ('Aralimatti','Avaradi'))
    THEN s.day>=DATE '2026-07-01' AND extract(isodow FROM s.day) BETWEEN 1 AND 5
    ELSE NULL::boolean END
  ) is_scheduled
 ) c ON true
 LEFT JOIN classroom_marks a ON a.enrolment_id=s.id AND a.attendance_date=s.day GROUP BY s.id$new$;
 -- A database built by replaying the migrations from scratch reads attendance without the session_type filter.
 old_plain text := $oldp$daily_coverage AS(
 SELECT p.id,count(*) FILTER(WHERE c.is_scheduled AND a.code IN ('P','A','L')) scheduled,
 count(*) FILTER(WHERE c.is_scheduled AND a.code='P') present,
 bool_and(coalesce(c.is_scheduled=false OR a.code IN ('WO','MM','H') OR c.is_scheduled AND a.code IN ('P','A','L'),false)) IS TRUE complete
 FROM pop p CROSS JOIN LATERAL generate_series(greatest(p.starts_on,p_from),least(coalesce(p.ends_before-1,p_until-1),p_until-1,p_on),interval '1 day') d
 LEFT JOIN LATERAL (
  SELECT coalesce(
   (SELECT calendar.is_scheduled FROM mass_core.cac_sessions calendar
    WHERE calendar.centre_id=p.centre_id AND calendar.shift_code=p.shift_code AND calendar.session_date=d::date),
   CASE WHEN d::date>=DATE '2026-04-01' AND d::date<DATE '2027-04-01'
     AND EXISTS(SELECT 1 FROM mass_core.centres confirmed_centre
       WHERE confirmed_centre.id=p.centre_id AND confirmed_centre.label IN ('Aralimatti','Avaradi'))
    THEN d::date>=DATE '2026-07-01' AND extract(isodow FROM d::date) BETWEEN 1 AND 5
    ELSE NULL::boolean END
  ) is_scheduled
 ) c ON true
 LEFT JOIN mass_core.attendance_records a ON a.enrolment_id=p.id AND a.attendance_date=d::date AND a.attendance_date>=p_from AND a.attendance_date<p_until GROUP BY p.id$oldp$;
 new_plain text := $newp$daily_coverage AS(
 WITH scope_days AS MATERIALIZED(
  SELECT p.id,p.centre_id,p.shift_code,d::date AS day
  FROM pop p CROSS JOIN LATERAL generate_series(greatest(p.starts_on,p_from),least(coalesce(p.ends_before-1,p_until-1),p_until-1,p_on),interval '1 day') d
 ),classroom_marks AS MATERIALIZED(
  SELECT x.enrolment_id,x.attendance_date,x.code FROM mass_core.attendance_records x
  WHERE x.attendance_date>=p_from AND x.attendance_date<p_until)
 SELECT s.id,count(*) FILTER(WHERE c.is_scheduled AND a.code IN ('P','A','L')) scheduled,
 count(*) FILTER(WHERE c.is_scheduled AND a.code='P') present,
 bool_and(coalesce(c.is_scheduled=false OR a.code IN ('WO','MM','H') OR c.is_scheduled AND a.code IN ('P','A','L'),false)) IS TRUE complete
 FROM scope_days s
 LEFT JOIN LATERAL (
  SELECT coalesce(
   (SELECT calendar.is_scheduled FROM mass_core.cac_sessions calendar
    WHERE calendar.centre_id=s.centre_id AND calendar.shift_code=s.shift_code AND calendar.session_date=s.day),
   CASE WHEN s.day>=DATE '2026-04-01' AND s.day<DATE '2027-04-01'
     AND EXISTS(SELECT 1 FROM mass_core.centres confirmed_centre
       WHERE confirmed_centre.id=s.centre_id AND confirmed_centre.label IN ('Aralimatti','Avaradi'))
    THEN s.day>=DATE '2026-07-01' AND extract(isodow FROM s.day) BETWEEN 1 AND 5
    ELSE NULL::boolean END
  ) is_scheduled
 ) c ON true
 LEFT JOIN classroom_marks a ON a.enrolment_id=s.id AND a.attendance_date=s.day GROUP BY s.id$newp$;
BEGIN
 original:=pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure);
 IF position('-- MASS_ACTIVATION_GUARD_V1' IN original)=0 OR position('require_staff_session' IN original)=0 THEN
  RAISE EXCEPTION 'Daily coverage performance patch did not match the reviewed report';
 END IF;
 IF (length(original)-length(replace(original,new_classroom,'')))/length(new_classroom)=1 THEN
  old_block:=new_classroom; new_block:=old_classroom;
 ELSIF (length(original)-length(replace(original,new_plain,'')))/length(new_plain)=1 THEN
  old_block:=new_plain; new_block:=old_plain;
 ELSE
  RAISE EXCEPTION 'Daily coverage performance patch did not match the reviewed report';
 END IF;
 updated:=replace(original,old_block,new_block);
 EXECUTE updated;
END;$patch$;
NOTIFY pgrst,'reload schema';
COMMIT;
