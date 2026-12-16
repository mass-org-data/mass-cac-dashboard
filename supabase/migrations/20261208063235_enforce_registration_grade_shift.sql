-- Apply the current grade-to-shift rule only when registering a new student.
-- register_student_once delegates new requests here after checking for a prior receipt.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;
DO $registration_shift$
DECLARE
 definition text:=pg_get_functiondef('mass_api.register_student(uuid,text,text,date,text,text)'::regprocedure);
 allocation text:='display:=mass_core.next_student_id(p_centre,p_grade);';
 validation text:=$guard$IF p_grade IS NULL OR p_grade NOT IN ('1','2','3','4','5','6','7','8','9','10')
  OR p_shift IS DISTINCT FROM (CASE WHEN p_grade IN ('1','2','3','4') THEN 'Morning' ELSE 'Evening' END) THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='registration shift must match the grade';
 END IF;
 $guard$;
BEGIN
 IF strpos(definition,allocation)=0 OR strpos(definition,'mass_core.can_write(p_centre)')=0 THEN
  RAISE EXCEPTION 'Unexpected student registration definition';
 END IF;
 EXECUTE replace(definition,allocation,validation||allocation);
END;
$registration_shift$;
COMMIT;
