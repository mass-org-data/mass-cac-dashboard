BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL ROLE mass_core_owner;
DO $capability$
DECLARE definition text;
BEGIN
 definition:=pg_get_functiondef('mass_api.get_attendance_register_capabilities()'::regprocedure);
 EXECUTE replace(definition,',''student_learning_all_centres'',true','');
END;$capability$;
DROP FUNCTION mass_api.student_learning_page_v2(text,uuid[],uuid,date,integer,text,text,text,text,text,boolean,integer,integer);
NOTIFY pgrst,'reload schema';
COMMIT;
