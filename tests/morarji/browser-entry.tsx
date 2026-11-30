import {createRoot} from 'react-dom/client';
import {Morarji} from '../../web/src/pages/Morarji';
import type {OverviewService, Report} from '../../web/src/data/overview';
import type {RosterRow} from '../../web/src/morarji/service';
import type {LiveBackend, Rpc, References} from '../../web/src/session/backend';
import type {ProgrammeContext} from '../../web/src/session/controller';
import '../../web/src/index.css';

const role = new URLSearchParams(location.search).get('role') ?? 'Teacher';
const directory = [{id:'east',label:'East Centre',can_write:true},{id:'west',label:'West Centre',can_write:true}];
const centres = directory.filter(c => role==='Leadership' || c.id===(role==='Cluster Officer'?'west':'east'));
const context: ProgrammeContext = {user_id:'synthetic-actor',role,centres,capabilities:{export:role==='Leadership'}};
const refs: References = {academic_years:[
  {id:'current',starts_on:'2026-04-01',ends_before:'2027-04-01',status:'Active'},
  {id:'prior',starts_on:'2025-04-01',ends_before:'2026-04-01',status:'Inactive'},
],assessment_periods:[],assessment_definitions:[]};
let roster: RosterRow[] = Array.from({length:14},(_,index)=>{
  const number = String(index+1).padStart(2,'0');
  const centre = directory[index<7 ? 0 : 1]!;
  const member = index===0 || index===7;
  return {id:`child-${number}`,student_id:`TEST_${number}`,name:`Learner ${number}`,centre:centre.id,centre_label:centre.label,editable:true,
    enrolment:`episode-${number}`,enrolment_version:1,membership:member?`member-${number}`:null,version:member?1:0,
    applied:member?true:null,appeared:member?true:null,passed:member?false:null};
});
const allowed = new Set(centres.map(c=>c.id));
const requests: Array<Record<string,unknown>> = [];
Object.assign(window,{morarjiFixtureRequests:requests});
const dispatch = async (name: string,args: Record<string,unknown> = {}) => {
  if(name==='dashboard_table_page')return {rows:[],total:0};
  if(name==='morarji_roster_page'){
    const scope = args.p_centres as string[];
    if(scope.some(id=>!allowed.has(id)))throw Error('Foreign-centre read');
    const query = String(args.p_query??'').toLowerCase();
    const data = (args.p_year==='current'?roster:[]).filter(row=>scope.includes(row.centre)
      && (!args.p_training_only || row.applied===true)
      && (`${row.name} ${row.student_id}`.toLowerCase().includes(query)));
    if(args.p_reverse)data.reverse();
    const from=Number(args.p_offset);
    return {rows:data.slice(from,from+Number(args.p_limit)),total:data.length};
  }
  if(name==='save_morarji_outcome'){
    const row = roster.find(item=>item.id===args.p_child);
    if(!row||!allowed.has(row.centre)||row.version!==args.p_expected||row.enrolment!==args.p_enrolment)throw Error('Invalid fixture write');
    requests.push(args);
    roster=roster.map(item=>item.id===row.id?{...row,membership:row.membership??`member-${row.id}`,version:row.version+1,
      applied:args.p_applied as boolean|null,appeared:args.p_appeared as boolean|null,passed:args.p_passed as boolean|null}:item);
    return null;
  }
  throw Error('Unexpected RPC '+name);
};
const report: Report = {children:0,grades:{},genders:{},attendance:{p:0,a:0,l:0,excluded:0,percentage:null},quarters:[],centres:[]};
const backend = {rpc:dispatch as Rpc,readReferences:async()=>refs,readCapabilities:async()=>({reviewedCharts:true,writes:{morarji:true}})} as unknown as LiveBackend;
const overview = {report:async()=>report,clear:()=>{}} as unknown as OverviewService;
createRoot(document.getElementById('root')!).render(<Morarji context={context} backend={backend} overview={overview} />);
