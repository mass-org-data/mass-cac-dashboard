import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../web/src/index.css';
import {ColumnChart} from '../../web/src/components/charts/ColumnChart';
import {GroupedColumnChart} from '../../web/src/components/charts/GroupedColumnChart';
import {ChartCard} from '../../web/src/components/ChartCard';
import {RegisterDialog} from '../../web/src/attendance/RegisterDialog';
import {EntryDialog} from '../../web/src/assessments/EntryDialog';
import {ReportIssueLink} from '../../web/src/components/ReportIssueLink';
import {AdminPage} from '../../web/src/admin/AdminPage';
import {DataTable} from '../../web/src/components/DataTable';
import {metricRowClassName} from '../../web/src/components/MetricBands';

const params = new URLSearchParams(location.search);
const teacher = params.get('role') === 'Teacher';
const leadership = params.get('role') === 'Leadership';
const allCentres = Array.from({length: 35}, (_, i) => ({id: `c${i}`, label: `Synthetic Centre ${String(i).padStart(2, '0')}`}));
const centres = teacher ? allCentres.slice(0, 1) : allCentres;
const year = {id: 'y1', starts_on: '2026-04-01', ends_before: '2027-04-01'};
const roster = [{id: 'e1', name: 'Synthetic Learner', grade: '4'}];
const requests: unknown[] = [];
Object.assign(window, {uiFeedbackRequests: requests});
const service = {
  readRegister: async (...args: unknown[]) => {requests.push(args); return {roster, marks: [], token: 't1', recorded: 0, notes: ''};},
  roster: async (...args: unknown[]) => {requests.push(args); return [];},
  saved: async () => new Map(),
  saveClassroom: async (...args: unknown[]) => {requests.push(args); return {};},
};
const catalog = {
  centres: allCentres.map(c => ({...c, version: 1, status: 'Active', staff: []})),
  donors: ['One', 'Two'].map((label, i) => ({id: `d${i}`, label: `Sponsor ${label}`, version: 1, status: 'Active'})),
  years: [{id: 'y1', startsOn: year.starts_on, endsBefore: year.ends_before, status: 'Active', version: 1}],
  assignments: [{centre: 'c0', year: 'y1', donor: 'd0', version: 1}],
};
const call = async (input: Record<string, string | number>) => {
  if (input.action === 'directory') return {users: [], more: false};
  if (input.action === 'catalog') return structuredClone(catalog);
  if (input.kind !== 'donorAssignment') throw new Error('Unexpected fixture write');
  const assignment = catalog.assignments[0];
  if (assignment.version !== input.version) throw new Error('Stale version');
  assignment.donor = input.donor as string;
  assignment.version++;
  requests.push(input);
  return {state: 'complete'};
};

function Fixture() {
  const [open, setOpen] = useState(true);
  const [count, setCount] = useState(17);
  const view = params.get('view');
  if (view === 'bands') return <main className="space-y-4 p-3">
    {(['score','days'] as const).map(kind => <DataTable key={kind} caption={kind} columns={[
      {id:'name',header:'Student',value:row => row.name},
      {id:'value',header:'Value',value:row => row.value},
      {id:'detail',header:'Details',value:() => 'Recorded',cell:() => <span className="text-muted">Recorded</span>},
    ]} data={[0,15,20,25,null].map((value,i) => ({id:String(i),name:`Student ${i}`,value}))} getRowId={row => row.id} rowClassName={row => metricRowClassName(row.value,kind)} />)}
  </main>;
  return <main className="mx-auto max-w-7xl space-y-4 p-3">
    {view === 'charts' ? <>
      <button className="min-h-11 rounded border p-2" onClick={() => setCount(31)}>Change filter</button>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <ChartCard state="ready" reference="5.5" title="Monthly visits"><ColumnChart fillContainer diagonalLabels description="Monthly visits" items={['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'].map((label,i) => ({label, value: i === 1 ? null : i === 2 ? 0 : count}))} /></ChartCard>
        <ChartCard state="ready" reference="6.6" title="Morarji years"><GroupedColumnChart compact axis="Students" description="Morarji years" series={['Training','Applied','Appeared','Passed']} items={[{label:'2026–2027',values:[count,10,0,null]}]} /></ChartCard>
      </div>
      <ReportIssueLink sidebar="expanded" />
    </> : view === 'assessment' ? open && <EntryDialog service={service} refs={{academic_years: [year], assessment_periods: [{id:'p1',academic_year_id:'y1',quarter:3}],assessment_definitions:[{id:'a1',period_id:'p1',max_score:25}]}} year={year} centres={centres} teacher={teacher} leadership={leadership} enabled today="2026-11-14" onSaved={() => {}} onClose={() => setOpen(false)} />
      : view === 'admin' ? <AdminPage call={call} actor="lead" centres={[]} />
      : open && <RegisterDialog service={service} centres={centres} teacher={teacher} initial={{centre:'c0',shift:'Morning',date:'2026-11-12'}} today="2026-11-14" capabilities={{version:8,enabled:true,session_entry:true,student_sessions:true,register_paging:true,holiday_code:true,all_session_registers:true,session_conversion:true}} onSaved={() => {}} onClose={() => setOpen(false)} />}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
