BEGIN;
SET LOCAL ROLE mass_core_owner;
DO $patch$
DECLARE original text; updated text;
BEGIN
 original:=pg_get_functiondef('mass_api.morarji_roster_page(uuid,uuid[],boolean,text,text,boolean,integer,integer)'::regprocedure);
 updated:=replace(original,
  'e.centre_id,m.id AS membership',
  'e.centre_id,m.id AS membership,mass_core.morarji_grade_five(e,y) AS eligible');
 updated:=replace(updated,
  'WHERE e.centre_id=ANY(p_centres) AND mass_core.morarji_grade_five(e,y)',
  'WHERE e.centre_id=ANY(p_centres) AND (mass_core.morarji_grade_five(e,y) OR m.id IS NOT NULL)');
 updated:=replace(updated,
  'mass_core.can_write(e.centre_id) AND c.status=',
  'e.eligible AND mass_core.can_write(e.centre_id) AND c.status=');
 IF updated=original OR position('AS eligible' IN updated)=0
  OR position('OR m.id IS NOT NULL)' IN updated)=0
  OR position('e.eligible AND mass_core.can_write' IN updated)=0
  OR position('NOT mass_core.can_read(c)' IN original)=0
  OR position('require_staff_session' IN original)=0 THEN
  RAISE EXCEPTION 'Morarji historical roster patch did not match';
 END IF;
 EXECUTE updated;
END;
$patch$;
NOTIFY pgrst,'reload schema';
COMMIT;
