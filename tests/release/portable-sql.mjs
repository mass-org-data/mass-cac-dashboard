import assert from 'node:assert/strict';
// Isolated PostgreSQL 17 WASM tests. No network, hosted project or real records.
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {runSqlScript} from '../sql-statements.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
// Match canonical Git SQL on Windows checkouts too; guard bodies contain literal LF markers.
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/\r\n/g,'\n');
const db=new PGlite();await db.waitReady;
const out=fs.mkdtempSync(path.join(os.tmpdir(),'mass-portable-sql-'));
const phase7='20261121120000_leadership_user_administration.sql';
const phase8='20261121180000_permission_legacy_retirement.sql';
const phase8Compatibility='20261121183000_permission_context_compatibility.sql';
const phase8ContextRetirement='20261121190000_permission_context_retirement.sql';
// Replaces record_visit, which the Phase 8 file recreates, so a fresh replay applies it after Phase 8 (hosted databases already apply by timestamp).
const adminMigrations=['20261127120000_admin_catalog.sql','20261127121000_admin_credentials.sql','20261127122000_morarji_academic_year_membership.sql'];
const morarjiRoster='20261130110000_morarji_grade_five_roster.sql';
const historicalReporting='20261201073922_historical_reporting_cards.sql';
const morarjiHistory='20261201100253_morarji_historical_membership_reporting.sql';
const morarjiHistoryRoster='20261201101335_morarji_historical_roster_visibility.sql';
const weekdayCalendar='20261202152253_confirmed_weekday_low_attendance.sql';
const dailyCoverage='20261203120000_daily_coverage_hash_join.sql';
const studentReports='20261207170408_student_reports_and_combined_events.sql';
const importantDay='20261209084207_important_day_attendance.sql';
const activityLedger='20261224113000_ids_activity_ledger.sql';
const allCentreReports='20261214105241_all_centre_student_reports.sql';
const registrationShift='20261208063235_enforce_registration_grade_shift.sql';
const visitConductedBy='20261122180000_visit_conducted_by.sql';
try {
 await db.exec(read('tests/core/bootstrap.sql'));
 for(const name of fs.readdirSync(path.join(root,'supabase/migrations')).filter(n=>n.endsWith('.sql')&&![phase7,phase8,phase8Compatibility,phase8ContextRetirement,visitConductedBy,morarjiRoster,historicalReporting,morarjiHistory,morarjiHistoryRoster,weekdayCalendar,dailyCoverage,studentReports,registrationShift,importantDay,allCentreReports,activityLedger,...adminMigrations].includes(n)).sort())await db.exec(read('supabase/migrations/'+name));
 await db.exec(read('supabase/proposals/202611030024_reviewed_chart_metrics.sql'));
 // The efficiency migration upgrades the installed function only, so a fresh database applies it again after the reviewed proposal.
 await db.exec(read('supabase/migrations/20261114130000_reviewed_chart_metrics_efficiency.sql'));
 // The efficiency migration rebuilds the function without the centre-event patch of 20261111120000; the corrective migration restores it and is idempotent.
 await db.exec(read('supabase/migrations/20261117120000_reviewed_chart_metrics_centre_events.sql'));
 await db.exec(read('supabase/migrations/20261117120000_reviewed_chart_metrics_centre_events.sql'));
 {const def=(await db.query("SELECT pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure) d")).rows[0].d;
  if(def.split("e.event_kind='Activity'").length!==2||def.split("e.shift_code='Both shifts'").length!==3||!def.includes("(p.shift_code=e.shift_code OR e.shift_code='Both shifts') AND e.activity_date")||!def.includes("code IN ('WO','MM','H')"))throw new Error('reviewed_chart_metrics must hold the centre-event patch exactly once and keep the Holiday exclusion');
  console.log('PASS reviewed_chart_metrics keeps the centre-event patch after the efficiency migration, applied twice');}
 let core=read('tests/core/synthetic.sql').replace('count(*)=17 AND bool_and(relrowsecurity AND relforcerowsecurity)','count(*)=37 AND bool_and(relrowsecurity AND relforcerowsecurity)')
  .replace('bool_and(student_id=upper(id::text))',()=>"bool_and(student_id ~ '^ST_[A-Z]{2}_(10|[1-9])_[0-9]{2,}$')")
  .replace("'428C9','generated permanent student ID cannot be overwritten'","'55000','generated permanent student ID cannot be overwritten'");
 await runSqlScript(db,core);console.log('PASS existing core SQL assertions');
 await runSqlScript(db,read('tests/security/permission-foundation.sql'));console.log('PASS single-role governance foundation, centre limits and immediate inactive-user denial');
 await runSqlScript(db,read('tests/security/permission-reconciliation.sql'));console.log('PASS private dual-read reconciliation and cutover drift gate');
 await runSqlScript(db,read('tests/security/permission-read-cutover.sql'));console.log('PASS governed read cutover, one-role context, current profiles and immediate assignment denial');
 await runSqlScript(db,read('tests/security/permission-write-cutover.sql'));console.log('PASS governed write hierarchy, date independence and immediate inactive denial');
 await runSqlScript(db,read('tests/security/permission-frontend-cutover.sql'));console.log('PASS frontend cutover export gates and versioned attendance identity');
 await runSqlScript(db,read('tests/release/visits.sql'));console.log('PASS existing visit/delivery/scoped reporting SQL assertions');
 await runSqlScript(db,read('tests/release/batched-reads.sql'));console.log('PASS batched visit, Morarji and profile reads equal the single-centre functions and keep their scope');
 await runSqlScript(db,read('tests/reviewed-calculations/synthetic.sql'));
 await runSqlScript(db,read('tests/reviewed-calculations/attendance-series.sql'));console.log('PASS batched monthly attendance series equals reviewed_chart_metrics for 63 month and filter cases');
 await runSqlScript(db,read('tests/security/definer-matrix.sql'));console.log('PASS existing definer security matrix');
 await db.exec('RESET ROLE; BEGIN;'+read('supabase/activation/control.sql')+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/attendance/session-conversion.sql'));console.log('PASS audited attendance session conversion and all-session register page');
 await runSqlScript(db,read('tests/security/permission-destructive-workflows.sql'));console.log('PASS reviewed destructive workflows, atomic cascades, private receipts and cross-role denial');
 await db.exec("SET ROLE mass_core_owner; UPDATE mass_activation.features SET enabled=true,approval_reference='isolated calculation check' WHERE feature='reviewed_reads'; RESET ROLE;");
 const exported=(await db.query(read('tests/reviewed-calculations/export.sql'))).rows[0];
 fs.writeFileSync(path.join(out,'input.json'),JSON.stringify(Object.values(exported)[0]));
 execFileSync(process.execPath,[path.join(root,'tests/reviewed-calculations/cases.mjs'),path.join(out,'input.json'),path.join(out,'cases.json'),path.join(out,'cases.sql')],{stdio:'pipe'});
 const results=await runSqlScript(db,fs.readFileSync(path.join(out,'cases.sql'),'utf8'));
 const rows=results.flatMap(r=>r.rows).map(r=>Object.values(r)[0]).filter(r=>r&&typeof r==='object'&&r.case!==undefined);
 fs.writeFileSync(path.join(out,'results.jsonl'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
 console.log(execFileSync(process.execPath,[path.join(root,'tests/reviewed-calculations/compare.mjs'),path.join(out,'input.json'),path.join(out,'cases.json'),path.join(out,'results.jsonl')],{encoding:'utf8'}).trim());
 const gated=(await db.query("SELECT position('-- MASS_ACTIVATION_GUARD_V1' IN prosrc)>0 AS guarded FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname='reviewed_attendance_series'")).rows;
 if(gated.length!==1||gated[0].guarded!==true)throw new Error('reviewed_attendance_series must be sealed behind reviewed_reads');
 const gated2=(await db.query("SELECT position('-- MASS_ACTIVATION_GUARD_V1' IN prosrc)>0 AS guarded FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname='reviewed_attendance_by_centre_month'")).rows;
 if(gated2.length!==1||gated2[0].guarded!==true)throw new Error('reviewed_attendance_by_centre_month must be sealed behind reviewed_reads');
 const gated3=(await db.query("SELECT position('-- MASS_ACTIVATION_GUARD_V1' IN prosrc)>0 AS guarded FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname='reviewed_shift_counts'")).rows;
 if(gated3.length!==1||gated3[0].guarded!==true)throw new Error('reviewed_shift_counts must be sealed behind reviewed_reads');
 await db.exec("SET ROLE authenticated; SELECT set_config('request.jwt.claims','{\"sub\":\"00000000-0000-4000-8000-000000000001\"}',false)");
 const caps=(await db.query("SELECT mass_api.get_original_capabilities()->>'reviewed_attendance_series' AS v")).rows;await db.exec('RESET ROLE');
 if(caps[0]?.v!=='1')throw new Error('get_original_capabilities must advertise reviewed_attendance_series when reviewed_reads is enabled');
 await db.exec("SET ROLE authenticated; SELECT set_config('request.jwt.claims','{\"sub\":\"00000000-0000-4000-8000-000000000001\"}',false);");
 const caps2=(await db.query("SELECT mass_api.get_original_capabilities()->>'reviewed_attendance_by_centre_month' AS a,mass_api.get_original_capabilities()->>'batched_reads' AS b,mass_api.get_original_capabilities()->>'reviewed_shift_counts' AS c")).rows;await db.exec('RESET ROLE');
 if(caps2[0]?.a!=='1'||caps2[0]?.b!=='1'||caps2[0]?.c!=='1')throw new Error('get_original_capabilities must advertise the batched reads');
 await db.exec("SET ROLE authenticated; SELECT set_config('request.jwt.claims','{\"sub\":\"00000000-0000-4000-8000-000000000001\"}',false);");
 const pageContext="jsonb_build_object('on',y.starts_on,'from',y.starts_on,'until',y.starts_on+30,'year',y.id,'earlier',1,'later',2,'quarter',2)";
 await db.query(`WITH y AS(SELECT * FROM mass_core.academic_years ORDER BY starts_on LIMIT 1),c AS(SELECT array_agg(id) ids FROM(SELECT id FROM mass_core.centres WHERE mass_core.can_read(id) ORDER BY id LIMIT 2)s) SELECT mass_api.dashboard_table_page('reviewed_centres',c.ids,${pageContext},'','centre',false,0,10) FROM y,c`);
 await db.query("WITH y AS(SELECT * FROM mass_core.academic_years ORDER BY starts_on LIMIT 1),c AS(SELECT array_agg(id) ids FROM(SELECT id FROM mass_core.centres WHERE mass_core.can_read(id) ORDER BY id LIMIT 2)s) SELECT mass_api.dashboard_table_page('assessment_register',c.ids,jsonb_build_object('year',y.id),'','date',true,0,10),mass_api.dashboard_table_page('annual_centres',c.ids,jsonb_build_object('year',y.id,'today',least(y.ends_before-1,y.starts_on+180)),'','name',false,0,10),mass_api.attendance_register_page_v2(c.ids,y.starts_on,y.starts_on+30,NULL,NULL,NULL,0,10,'date',true,''),mass_api.attendance_register_page_v3(c.ids,y.starts_on,y.starts_on+30,NULL,NULL,NULL,0,10,'session',false,'') FROM y,c");
 await db.exec("SELECT set_config('request.jwt.claims','{\"sub\":\"00000000-0000-4000-8000-000000000003\"}',false);");
 await db.query("WITH c AS(SELECT array_agg(id) ids FROM(SELECT id FROM mass_core.centres WHERE mass_core.can_read(id) ORDER BY id LIMIT 2)s) SELECT mass_api.dashboard_table_page('visit_centres',c.ids,jsonb_build_object('from','2025-01-01','until','2025-02-01'),'','centre',false,0,10),mass_api.dashboard_table_page('visit_officers',c.ids,jsonb_build_object('from','2025-01-01','until','2025-02-01'),'','label',false,0,10),mass_api.dashboard_table_page('morarji_cohorts',c.ids,'{}','','cohort',false,0,10) FROM c");
 // Regression: the follow-up page sorts by a column named result, which used to clash with the function's own variable (42702).
 for(const sort of ['student','result','school'])await db.query(`WITH c AS(SELECT array_agg(id) ids FROM(SELECT id FROM mass_core.centres WHERE mass_core.can_read(id) ORDER BY id LIMIT 2)s) SELECT mass_api.dashboard_table_page('morarji_followup',c.ids,jsonb_build_object('cohort',(SELECT id FROM mass_core.programme_cohorts ORDER BY id LIMIT 1)),'','${sort}',false,0,10) FROM c`);
 console.log('PASS morarji_followup table page sorts by result without an ambiguity error');
 // Profile list: the composite default sort is accepted and returns the same population as the single-key sort.
 {const both=(await db.query("WITH c AS(SELECT array_agg(id) ids FROM(SELECT id FROM mass_core.centres WHERE mass_core.can_read(id) ORDER BY id LIMIT 3)s) SELECT mass_api.student_profile_page(c.ids,current_date,'','default',NULL,NULL,NULL,0,100,'')->>'total' a,mass_api.student_profile_page(c.ids,current_date,'','centre',NULL,NULL,NULL,0,100,'')->>'total' b FROM c")).rows[0];
  if(both.a!==both.b)throw new Error('default profile sort must not change the population');
  console.log('PASS profile default sort key is accepted');}
 // Annual donor table: recorded_days column is present and sortable.
 {const annual=(await db.query("WITH y AS(SELECT * FROM mass_core.academic_years ORDER BY starts_on LIMIT 1),c AS(SELECT array_agg(id) ids FROM(SELECT id FROM mass_core.centres WHERE mass_core.can_read(id) ORDER BY id LIMIT 2)s) SELECT mass_api.dashboard_table_page('annual_centres',c.ids,jsonb_build_object('year',y.id,'today',least(y.ends_before-1,y.starts_on+180)),'','days',true,0,10) page FROM y,c")).rows[0].page;
  if(!Array.isArray(annual.rows)||annual.rows.some(r=>!('recorded_days' in r)))throw new Error('annual_centres rows must expose recorded_days');
  console.log('PASS annual donor table exposes recorded_days and sorts by it');}
 await db.exec("SELECT set_config('request.jwt.claims','{\"sub\":\"00000000-0000-4000-8000-000000000001\"}',false);");
 const initialLanguage=(await db.query("SELECT mass_api.get_user_preferences()->>'default_language' language")).rows[0]?.language;
 const savedLanguage=(await db.query("SELECT mass_api.set_default_language('kn')->>'default_language' language")).rows[0]?.language;
 const currentLanguage=(await db.query("SELECT mass_api.get_user_preferences()->>'default_language' language")).rows[0]?.language;
 await db.exec('RESET ROLE');
 const preferenceGrants=(await db.query("SELECT has_table_privilege('authenticated','mass_core.user_preferences','SELECT,INSERT,UPDATE,DELETE') direct_table,has_function_privilege('authenticated','mass_api.get_user_preferences()','EXECUTE') auth_read,has_function_privilege('authenticated','mass_api.set_default_language(text)','EXECUTE') auth_write,has_function_privilege('anon','mass_api.get_user_preferences()','EXECUTE') anon_read")).rows[0];
 if(initialLanguage!=='en'||savedLanguage!=='kn'||currentLanguage!=='kn')throw new Error('language preference must default to English and round-trip the authenticated user choice');
 if(preferenceGrants?.direct_table!==false||preferenceGrants?.auth_read!==true||preferenceGrants?.auth_write!==true||preferenceGrants?.anon_read!==false)throw new Error('language preference grants must expose only authenticated API functions');
 console.log('PASS bounded table pages execute under authenticated scoped reads');
 console.log('PASS self-service language preference defaults, saves and keeps the table private');
 console.log('PASS series is sealed behind reviewed_reads');
 console.log('PASS sealed reviewed calculation API. Native concurrency and managed Auth/browser tests remain separate.');
 await db.exec(read('supabase/migrations/'+phase7));
 await runSqlScript(db,read('tests/security/permission-administration.sql'));
 console.log('PASS protected Leadership administration, role and centre invariants, Auth ordering and immutable events');
 await db.exec(read('supabase/migrations/'+phase8));
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/security/permission-legacy-retirement.sql'));
 console.log('PASS legacy authorization retirement, governed visit links and retained rollback evidence');
 await db.exec(read('supabase/migrations/'+phase8Compatibility));
 {const source=(await db.query("SELECT prosrc FROM pg_proc WHERE oid='mass_api.get_context()'::regprocedure")).rows[0].prosrc;
  if(!source.includes("'roles',jsonb_build_array(app_role)")||!source.includes("'operational_roles_enabled',false"))throw new Error('temporary context compatibility must expose only the authoritative role');
  console.log('PASS temporary single-role context compatibility for the deployed Phase 7 frontend');}
 await db.exec(read('supabase/migrations/'+phase8ContextRetirement));
 {const source=(await db.query("SELECT prosrc FROM pg_proc WHERE oid='mass_api.get_context()'::regprocedure")).rows[0].prosrc;
  if(source.includes("'roles',jsonb_build_array(app_role)")||source.includes("'operational_roles_enabled',false"))throw new Error('final Phase 8 context must retire compatibility arrays');
  console.log('PASS final context retirement after the React cutover');}
 await db.exec('BEGIN;'+read('supabase/migrations/'+visitConductedBy)+read('supabase/activation/seal.sql')+'COMMIT;');
 {const r=(await db.query("SELECT (SELECT count(*) FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname='record_visit') versions,(SELECT pronargs FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname='record_visit') args,(SELECT prosrc LIKE '%MASS_ACTIVATION_GUARD_V1%' FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname='record_visit') guarded,(SELECT count(*) FROM information_schema.columns WHERE table_schema='mass_core' AND table_name='cluster_officer_visits' AND column_name='conducted_by') col,has_function_privilege('anon','mass_api.visit_conductors(uuid[])','execute') anon,has_function_privilege('authenticated','mass_api.visit_conductors(uuid[])','execute') auth")).rows[0];
  if(Number(r.versions)!==1||Number(r.args)!==10||r.guarded!==true||Number(r.col)!==1||r.anon!==false||r.auth!==true)throw new Error('visit conducted-by migration shape is wrong: '+JSON.stringify(r));
  console.log('PASS visit conducted-by column, single guarded record_visit and scoped conductor read');}
 for(const migration of adminMigrations.slice(0,2)) {
  await db.exec(read('supabase/migrations/'+migration));
  console.log('PASS isolated replay '+migration);
 }
 const morarjiMigration=read('supabase/migrations/'+adminMigrations[2]);
 await assert.rejects(db.exec(morarjiMigration), error=>error.code==='23514'&&error.message.includes('without an academic year'));
 await db.exec("ROLLBACK; BEGIN; SET LOCAL ROLE mass_core_owner; ALTER TABLE mass_core.programme_cohorts DISABLE TRIGGER guard_write; UPDATE mass_core.programme_cohorts SET academic_year_id=(SELECT id FROM mass_core.academic_years ORDER BY starts_on LIMIT 1) WHERE academic_year_id IS NULL; ALTER TABLE mass_core.programme_cohorts ENABLE TRIGGER guard_write; COMMIT;");
 const membershipBefore=(await db.query('SELECT m.id,m.child_id,m.row_version,c.academic_year_id FROM mass_core.cohort_memberships m JOIN mass_core.programme_cohorts c ON c.id=m.cohort_id ORDER BY m.id')).rows;
 assert.ok(membershipBefore.length>0,'use a fixture with retained membership');
 const duplicate='ac000000-0000-4000-8000-000000000001';
 await db.exec(`BEGIN;
  SET LOCAL ROLE mass_core_owner;
  ALTER TABLE mass_core.cohort_memberships NO FORCE ROW LEVEL SECURITY;
  INSERT INTO mass_core.programme_cohorts(id,label,academic_year_id)
    SELECT '${duplicate}','Synthetic collision',c.academic_year_id FROM mass_core.cohort_memberships m JOIN mass_core.programme_cohorts c ON c.id=m.cohort_id LIMIT 1;
  INSERT INTO mass_core.cohort_memberships(cohort_id,child_id,centre_id,shift_code,enrolment_id)
    SELECT '${duplicate}',child_id,centre_id,shift_code,enrolment_id FROM mass_core.cohort_memberships LIMIT 1;`);
 const body=morarjiMigration.replace(/^BEGIN;/,'').replace(/COMMIT;\s*$/,'');
 await assert.rejects(db.exec(body), error=>error.code==='23514'&&error.message.includes('duplicate child/year'));
 await db.exec('ROLLBACK');
 await db.exec(morarjiMigration);
 assert.deepEqual((await db.query('SELECT id,child_id,row_version,academic_year_id FROM mass_core.cohort_memberships ORDER BY id')).rows,membershipBefore);
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/security/admin-catalog-credentials.sql'));
 console.log('PASS Admin catalog, credential lifecycle, Morarji conversion and retained history');
 const rosterMigration=read('supabase/migrations/'+morarjiRoster);
 await assert.rejects(db.exec(rosterMigration.replace(/COMMIT;\s*$/,'SELECT 1/0; COMMIT;')),error=>error.code==='22012');
 await db.exec('ROLLBACK');
 assert.equal((await db.query("SELECT to_regclass('mass_core.morarji_save_receipts') AS receipts")).rows[0].receipts,null);
 await db.exec(rosterMigration);
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/security/morarji-roster.sql'));
 console.log('PASS Morarji Grade 5 migration, scoped roster, atomic saves and confirmation');
 const historicalSql=read('supabase/migrations/'+historicalReporting);
 const reportingBefore=(await db.query("SELECT proname,md5(pg_get_functiondef(oid)) hash FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname IN ('annual_learning_metrics','visit_coverage','dashboard_table_page') ORDER BY proname")).rows;
 await db.exec(historicalSql.replace(/COMMIT;\s*$/,'ROLLBACK;'));
 assert.deepEqual((await db.query("SELECT proname,md5(pg_get_functiondef(oid)) hash FROM pg_proc WHERE pronamespace='mass_api'::regnamespace AND proname IN ('annual_learning_metrics','visit_coverage','dashboard_table_page') ORDER BY proname")).rows,reportingBefore);
 assert.equal((await db.query("SELECT to_regprocedure('mass_api.annual_learning_metrics_v2(uuid[],uuid,text,text,text)') f")).rows[0].f,null);
 await db.exec(historicalSql);
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/release/historical-reporting.sql'));
 console.log('PASS combined historical activity and visit metrics, deduplication, filters, table parity and private raw evidence');
 const historyPatch=read('supabase/migrations/'+morarjiHistory);
 const beforeHistory=(await db.query("SELECT md5(pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure)) hash")).rows;
 await db.exec(historyPatch.replace(/COMMIT;\s*$/,'ROLLBACK;'));
 assert.deepEqual((await db.query("SELECT md5(pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure)) hash")).rows,beforeHistory);
 await db.exec(historyPatch);
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 const rosterHistoryPatch=read('supabase/migrations/'+morarjiHistoryRoster);
 const beforeRosterHistory=(await db.query("SELECT md5(pg_get_functiondef('mass_api.morarji_roster_page(uuid,uuid[],boolean,text,text,boolean,integer,integer)'::regprocedure)) hash")).rows;
 await db.exec(rosterHistoryPatch.replace(/COMMIT;\s*$/,'ROLLBACK;'));
 assert.deepEqual((await db.query("SELECT md5(pg_get_functiondef('mass_api.morarji_roster_page(uuid,uuid[],boolean,text,text,boolean,integer,integer)'::regprocedure)) hash")).rows,beforeRosterHistory);
 await db.exec(rosterHistoryPatch);
 await runSqlScript(db,read('tests/release/morarji-historical-reporting.sql'));
 console.log('PASS historical Morarji memberships survive CAC grade changes without changing outcomes or write eligibility');
 const weekdayPatch=read('supabase/migrations/'+weekdayCalendar);
 const weekdayBefore=(await db.query("SELECT md5(pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure)) hash")).rows;
 await db.exec(weekdayPatch.replace(/COMMIT;\s*$/,'ROLLBACK;'));
 assert.deepEqual((await db.query("SELECT md5(pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure)) hash")).rows,weekdayBefore);
 await db.exec(weekdayPatch);
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/release/confirmed-weekday-calendar.sql'));
 await db.exec(read('supabase/rollbacks/'+weekdayCalendar));
 assert.deepEqual((await db.query("SELECT md5(pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure)) hash")).rows,weekdayBefore);
 await db.exec(weekdayPatch);
 console.log('PASS confirmed weekday schedule, missing weekdays, explicit exceptions, unchanged source facts and unrelated metrics');
 const coverageBefore=(await db.query("SELECT md5(pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure)) hash")).rows;
 await db.exec(read('supabase/migrations/'+dailyCoverage));
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/release/confirmed-weekday-calendar.sql'));
 await db.exec(read('supabase/rollbacks/'+dailyCoverage));
 assert.deepEqual((await db.query("SELECT md5(pg_get_functiondef('mass_api.reviewed_chart_metrics(uuid[],date,date,date,uuid,text,text,text,integer,integer)'::regprocedure)) hash")).rows,coverageBefore);
 await db.exec(read('supabase/migrations/'+dailyCoverage));
 console.log('PASS daily coverage hash-join patch keeps the weekday-calendar results and rolls back exactly');
 await db.exec(read('supabase/migrations/'+studentReports));
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/release/student-reports-and-events.sql'));
 console.log('PASS student reports, combined roster event grouping, atomic saves and authorization');
 await db.exec(read('supabase/migrations/'+registrationShift));
 await runSqlScript(db,read('tests/release/registration-grade-shift.sql'));
 console.log('PASS grade-to-shift validation on both student registration APIs');
 const gatesBeforeImportant=(await db.query('SELECT feature,enabled FROM mass_activation.features ORDER BY feature')).rows;
 try {await db.exec(read('supabase/migrations/'+importantDay).replace('COMMIT;','SELECT 1/0;COMMIT;'));throw new Error('expected injected installation failure');} catch(error) {if(error.code!=='22012')throw error;await db.exec('ROLLBACK;');}
 assert.equal((await db.query("SELECT to_regclass('mass_core.important_day_actions') missing")).rows[0].missing,null);
 await db.exec(read('supabase/migrations/'+importantDay));
 assert.deepEqual((await db.query('SELECT feature,enabled FROM mass_activation.features ORDER BY feature')).rows,gatesBeforeImportant);
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/release/important-day.sql'));
 console.log('PASS Important Day partial marks, atomic saves, retry, scope and reporting exclusion');
 const reportCapabilitiesBefore=(await db.query("SELECT pg_get_functiondef('mass_api.get_attendance_register_capabilities()'::regprocedure) definition")).rows;
 await db.exec(read('supabase/migrations/'+allCentreReports).replace(/COMMIT;\s*$/,'ROLLBACK;'));
 assert.equal((await db.query("SELECT to_regprocedure('mass_api.student_learning_page_v2(text,uuid[],uuid,date,integer,text,text,text,text,text,boolean,integer,integer)') missing")).rows[0].missing,null);
 await db.exec(read('supabase/migrations/'+allCentreReports));
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/release/all-centre-student-reports.sql'));
 assert.deepEqual((await db.query('SELECT feature,enabled FROM mass_activation.features ORDER BY feature')).rows,gatesBeforeImportant);
 await db.exec(read('supabase/rollbacks/'+allCentreReports));
 assert.deepEqual((await db.query("SELECT pg_get_functiondef('mass_api.get_attendance_register_capabilities()'::regprocedure) definition")).rows,reportCapabilitiesBefore);
 console.log('PASS all-centre student reports: scope, paging, filters, compatibility and rollback');
 await db.exec(read('supabase/migrations/'+activityLedger).replace(/COMMIT;\s*$/,'ROLLBACK;'));
 assert.equal((await db.query("SELECT to_regclass('mass_core.ids_daily_usage') missing")).rows[0].missing,null);
 await db.exec(read('supabase/migrations/'+activityLedger));
 await db.exec('BEGIN;'+read('supabase/activation/seal.sql')+'COMMIT;');
 await runSqlScript(db,read('tests/release/ids-activity.sql'));
 assert.deepEqual((await db.query('SELECT feature,enabled FROM mass_activation.features ORDER BY feature')).rows,gatesBeforeImportant);
 console.log('PASS IDS activity: transactional migration, three roles, deduplication, viewer denial, audited changes, bounded reads and inactive accounts');
} finally {await db.close();fs.rmSync(out,{recursive:true,force:true});}
