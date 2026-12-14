import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect, it, vi} from 'vitest';
import {Morarji} from './Morarji';
import type {MorarjiService, Outcome, RosterRow} from '../morarji/service';
import type {OverviewService, Report} from '../data/overview';
import type {LiveBackend} from '../session/backend';
import type {ProgrammeContext} from '../session/controller';
import type {TableRequest} from '../tables/service';
import {violations} from '../test/axe';
import {testTableService} from '../test/tableService';

vi.mock('../lib/dates', async importOriginal => ({...(await importOriginal<typeof import('../lib/dates')>()), todayIst: () => '2026-11-14'}));
const years = [{id:'old',starts_on:'2025-04-01',ends_before:'2026-04-01',status:'Inactive'}, {id:'current',starts_on:'2026-04-01',ends_before:'2027-04-01',status:'Active'}];
const report: Report = {children:4,grades:{},genders:{},attendance:{p:0,a:0,l:0,excluded:0,percentage:null},quarters:[],centres:[],
  morarji:[
    {academicYear:'current',cohortId:'current',cohort:'reviewed report label',members:2,passed:1,knownPassed:1,applied:1,attended:1},
    {academicYear:'old',cohortId:'old',cohort:'historical report label',members:1,passed:null,knownPassed:0,applied:null,attended:null},
  ],morarjiYears:[{academicYear:'current',members:2,passed:1,knownPassed:1},{academicYear:'old',members:1,passed:null,knownPassed:0}]};
const learner = (id: string, name: string, result: Partial<RosterRow> = {}): RosterRow => ({
  id, name, student_id:`ST_${id}`, centre:'one', centre_label:'Centre One', enrolment:`episode-${id}`,
  enrolment_version:1, membership:null, version:0, applied:null, appeared:null, passed:null, editable:true, ...result,
});

function setup(role = 'Teacher', failure?: {code: string}, writes = true, data: Report = report) {
  let rows = [learner('1','Anu',{membership:'record-1',version:3,applied:true,appeared:true,passed:false}),
    learner('2','Bina'),learner('3','Chinmay',{membership:'record-3',version:1,applied:false,editable:false})];
  const context: ProgrammeContext = {user_id:'user',role,capabilities:{export:role==='Leadership'},
    centres:[{id:'one',label:'Centre One',can_write:true}, ...(role==='Leadership' ? [{id:'two',label:'Centre Two',can_write:true}] : [])]};
  const backend = {rpc:vi.fn(),readReferences:vi.fn(async () => ({academic_years:years,assessment_periods:[],assessment_definitions:[]})),
    readCapabilities:vi.fn(async () => ({reviewedCharts:true,writes:{morarji:writes}}))} as unknown as LiveBackend;
  const overview = {report:vi.fn(async () => data),clear:vi.fn()} as unknown as OverviewService;
  const page = vi.fn(async (year: string, _centres: string[], training: boolean, request: TableRequest) => {
    const found = (year==='current'?rows:[learner('past','Historical learner',{membership:'record-past',applied:true})])
      .filter(row => (!training || row.applied===true) && (!request.query || row.student_id?.includes(request.query)));
    return {rows:found.slice(request.offset,request.offset+request.limit),total:found.length};
  });
  const save = vi.fn(async (_year: string,row: RosterRow,value: Outcome,_request: string,_confirm: boolean) => {
    if (failure) throw failure;
    rows=rows.map(item => item.id===row.id?{...item,...value,membership:item.membership??`record-${item.id}`,version:item.version+1}:item);
  });
  const service: MorarjiService = {page,save};
  const view = render(<Morarji context={context} backend={backend} overview={overview} service={service} tables={testTableService({morarji_centres:[{id:'one',name:'Centre One',members:2,applied:1,attended:1,passed:1}]})} />);
  return {page,save,...view};
}
const table = () => screen.findByRole('table',{name:'Grade 5 Morarji roster'});
const stage = (scope: HTMLElement,name: string) => within(scope).getByRole('button',{name});

it('defaults to Applied-only, searches on the server and uses the selected year UUID', async () => {
  const user = userEvent.setup();
  const {page} = setup();
  const loaded = await table();
  expect(within(loaded).getByText('Anu')).toBeVisible();
  expect(within(loaded).queryByText('Bina')).not.toBeInTheDocument();
  expect(within(loaded).queryByRole('columnheader',{name:/centre|school/i})).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox',{name:'Training students only'})).toBeChecked();
  await user.click(screen.getByRole('checkbox',{name:'Training students only'}));
  expect(await screen.findByText('Bina')).toBeVisible();
  expect(screen.getByText('Chinmay')).toBeVisible();
  await user.type(screen.getByLabelText('Search student name or ID'),'ST_2');
  await waitFor(() => expect(page).toHaveBeenLastCalledWith('current',['one'],false,expect.objectContaining({query:'ST_2',limit:10})));
  await user.selectOptions(screen.getByLabelText('Academic year'),'old');
  expect(await screen.findByText('Historical learner')).toBeVisible();
  expect(screen.queryByText('Bina')).not.toBeInTheDocument();
});

it('lets a Teacher find and explicitly apply an eligible CAC Grade 5 student', async () => {
  const user = userEvent.setup();
  const {save} = setup();
  await table();
  await user.click(screen.getByRole('button',{name:'Add CAC student'}));
  const row = (await within(screen.getByRole('dialog')).findByText('Bina')).closest('tr')!;
  await user.click(stage(row,'Select student'));
  expect(save).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button',{name:'Record Applied: Yes'}));
  await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith('current',expect.objectContaining({id:'2',membership:null,version:0}),
    {applied:true,appeared:null,passed:null},expect.any(String),false));
  expect(await screen.findByText('Outcome saved.')).toBeVisible();
});

it('requires confirmation before clearing a saved No as well as a saved Yes', async () => {
  const user = userEvent.setup();
  const {save} = setup('Cluster Officer');
  const row = within(await table()).getByText('Anu').closest('tr')!;
  expect(within(row).getByRole('button',{name:'Edit'})).toBeVisible();
  expect(within(row).getAllByText('Yes')).toHaveLength(2);
  await user.click(stage(row,'Edit'));
  await user.selectOptions(screen.getByRole('combobox',{name:'Applied'}),'false');
  expect(screen.queryByRole('combobox',{name:'Appeared'})).not.toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'Save'}));
  const alert = screen.getByRole('alertdialog',{name:'Clear saved outcomes?'});
  expect(alert).toHaveTextContent('Appeared, Passed');
  await user.click(within(alert).getByRole('button',{name:'Cancel'}));
  expect(save).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button',{name:'Save'}));
  await user.click(screen.getByRole('button',{name:'Clear and save'}));
  expect(save).toHaveBeenCalledExactlyOnceWith('current',expect.objectContaining({membership:'record-1',version:3}),
    {applied:false,appeared:null,passed:null},expect.any(String),true);
});

it('refreshes a conflicting row, retains leadership export and has no automated accessibility violations', async () => {
  const user = userEvent.setup();
  const {container,page} = setup('Leadership',{code:'PT409'});
  const row = within(await table()).getByText('Anu').closest('tr')!;
  expect(within(screen.getByRole('region',{name:/Grade 5 Morarji roster/})).getByRole('button',{name:'Export CSV'})).toBeVisible();
  expect(within(await table()).getByRole('columnheader',{name:/centre/i})).toBeVisible();
  await user.click(stage(row,'Edit'));
  await user.selectOptions(screen.getByRole('combobox',{name:'Passed'}),'null');
  await user.click(screen.getByRole('button',{name:'Save'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('This record changed');
  await waitFor(() => expect(page.mock.calls.length).toBeGreaterThan(1));
  expect(await violations(container)).toEqual([]);
});

it('keeps the year-on-year chart, the selected-year totals and unrecorded results', async () => {
  const user = userEvent.setup();
  setup();
  expect(await screen.findByRole('img',{name:/Children who passed by academic year/})).toBeVisible();
  expect(await screen.findByRole('img',{name:/Morarji participation by academic year/})).toBeVisible();
  expect(await screen.findByRole('table',{name:'Morarji results by centre'})).toHaveTextContent('Centre One');
  expect(screen.getByRole('group',{name:'Children in Morarji training'})).toHaveTextContent('2');
  await user.selectOptions(screen.getByLabelText('Academic year'),'old');
  expect(await screen.findByText('Historical learner')).toBeVisible();
  expect(screen.getByRole('group',{name:'Children passed'})).toHaveTextContent('Not recorded');
  expect(screen.getByRole('group',{name:'Results pending'})).toHaveTextContent('1');
  expect(screen.queryByText(/reviewed report label|Cohort/i)).not.toBeInTheDocument();
});

it('shows zero pending results when every recorded member has a known outcome', async () => {
  setup('Teacher',undefined,true,{...report,morarji:report.morarji!.map(row => ({...row,knownPassed:row.members}))});
  await table();
  await waitFor(() => expect(within(screen.getByRole('group',{name:'Results pending'})).getByText('0')).toBeVisible());
});

it('renders results without editing when the Morarji gate is disabled', async () => {
  setup('Teacher',undefined,false);
  expect(await table()).toHaveTextContent('Anu');
  expect(within(await table()).queryByRole('button',{name:'Edit'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'Add CAC student'})).not.toBeInTheDocument();
});

it('keeps changed outcomes when discard is declined and closes only after confirmation', async () => {
  const user = userEvent.setup();
  const {save} = setup('Cluster Officer');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  await user.click(stage(within(await table()).getByText('Anu').closest('tr')!, 'Edit'));
  await user.selectOptions(screen.getByRole('combobox', {name: 'Passed'}), 'true');
  await user.click(screen.getByRole('button', {name: 'Cancel'}));
  expect(confirm).toHaveBeenCalledWith('Discard unsaved Morarji outcome changes?');
  expect(screen.getByRole('combobox', {name: 'Passed'})).toHaveValue('true');
  expect(save).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  await user.click(screen.getByRole('button', {name: 'Close'}));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  confirm.mockRestore();
});
