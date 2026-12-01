import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe, expect, it, vi} from 'vitest';
import {Overview} from './Overview';
import {createOverviewService, type OverviewService, type Report} from '../data/overview';
import type {LiveBackend} from '../session/backend';
import type {ProgrammeContext} from '../session/controller';
import {violations} from '../test/axe';
import {testTableService} from '../test/tableService';

vi.mock('../lib/dates', async importOriginal => ({...(await importOriginal<typeof import('../lib/dates')>()), todayIst: () => '2026-11-14'}));

const centres = Array.from({length: 12}, (_, i) => ({id: `c${i + 1}`, label: `Centre ${String(i + 1).padStart(2, '0')}`}));
const context: ProgrammeContext = {user_id: 'u1', role: 'Leadership', centres};
const refs = {academic_years: [{id: 'y1', starts_on: '2026-04-01', ends_before: '2027-04-01'}], assessment_periods: [1, 2].map(q => ({id: `p${q}`, academic_year_id: 'y1', quarter: q})), assessment_definitions: [{id: 'd1', period_id: 'p1'}, {id: 'd2', period_id: 'p2'}]};
const report: Report = {
  children: 1470, grades: {1: 120, 2: 150}, genders: {Girl: 802, Boy: 668}, attendance: {p: 10, a: 1, l: 1, excluded: 0, percentage: 85.9},
  quarters: [{quarter: 2, n: 1000, mean: 16.2, above20: 438}],
  centres: centres.map((c, i) => ({id: c.id, children: 10 + i, attendance: {p: 1, a: 0, l: 0, excluded: 0, percentage: i === 3 ? null : 80 + i}, quarters: [{quarter: 2, n: i === 2 ? 0 : 5, mean: 15 + i}]})),
};
const learning = {engagement_present: 75, engagement_expected: 100, engagement_rate: 75 as number | null, score_n: 1100, score_mean: 16.4, centres: centres.map((c, i) => ({centre_id: c.id, engagement_rate: 70 + i, score_mean: 15 + i}))};

function setup(options: {capabilities?: {reviewedCharts: boolean; reviewedAttendanceSeries: boolean}; service?: Partial<OverviewService>; role?: string; learning?: typeof learning & {historical_expected?: number; historical_missing?: number; activity_months?: string[]}} = {}) {
  const rpc = vi.fn(async (name: string) => name === 'annual_learning_metrics_v2' ? options.learning ?? learning : []);
  const backend = {
    rpc,
    readReferences: vi.fn(async () => refs),
    readCapabilities: vi.fn(async () => options.capabilities ?? {reviewedCharts: true, reviewedAttendanceSeries: true}),
    readDirectory: vi.fn(async () => centres.map((c, i) => ({centre_id: c.id, donor_label: i % 2 ? 'Donor B' : 'Donor A'}))),
  } as unknown as LiveBackend;
  const service: OverviewService = {
    report: vi.fn(async (selection) => ({...report, children: selection.shift === 'Morning' ? 700 : selection.shift === 'Evening' ? 770 : report.children})),
    shifts: vi.fn(async () => ({Morning: 700, Evening: 770})),
    series: vi.fn(async () => ({'2026-07': 86, '2026-08': 85, '2026-11': null})),
    clear: vi.fn(),
    ...options.service,
  } as OverviewService;
  const ctx = {...context, role: options.role ?? 'Leadership'};
  const tableRows = report.centres.map((row, i) => ({centre_id: row.id, centre_label: centres[i].label, children: row.children, percentage: row.attendance.percentage, score_n: row.quarters[0]?.n ?? null, score_mean: row.quarters[0]?.mean ?? null}));
  return {backend, service, ...render(<Overview backend={backend} context={ctx} role={options.role ?? 'Leadership'} service={service} tables={testTableService({reviewed_centres: tableRows})} />)};
}

describe('Overview', () => {
  it('shows the imported activity rate and source months in 1.6 and sends operational population filters', async () => {
    const user = userEvent.setup();
    const {backend} = setup({role: 'Teacher', learning: {...learning, engagement_present: 102, engagement_expected: 124, engagement_rate: 100 * 102 / 124, historical_expected: 124, historical_missing: 0, activity_months: ['2026-10']}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Activity engagement'})).toHaveTextContent('82.3%'));
    const card = screen.getByRole('group', {name: 'Activity engagement'});
    expect(card).toHaveTextContent('124 historical monthly responses');
    expect(card).toHaveTextContent('October 2026');
    await user.selectOptions(screen.getByLabelText('Shift'), 'Morning');
    await user.selectOptions(screen.getByLabelText('Grade'), '2');
    await user.selectOptions(screen.getByLabelText('Gender'), 'Girl');
    expect(backend.rpc).toHaveBeenCalledWith('annual_learning_metrics_v2', expect.objectContaining({p_year: 'y1', p_shift: 'Morning', p_grade: '2', p_gender: 'Girl'}));
  });
  it('shows a calculated zero for 1.7 using the latest recorded month, including a 0% attendance month', async () => {
    const monthly = {...report, bands: {available: true, classified: 12, unclassified: 2, counts: {below15: 0}}};
    const {service} = setup({service: {report: vi.fn(async () => monthly), series: vi.fn(async () => ({'2026-09': 80, '2026-10': 0, '2026-11': null}))}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Students with low attendance'})).toHaveTextContent('October 2026'));
    const card = screen.getByRole('group', {name: 'Students with low attendance'});
    expect(within(card).getByText('0')).toBeInTheDocument();
    expect(card).not.toHaveTextContent('—');
    expect(card).toHaveTextContent('12 students classified, 2 unknown');
    expect(service.report).toHaveBeenCalledWith(expect.objectContaining({month: '2026-10'}), expect.objectContaining({period: undefined}));
  });

  it('keeps 1.7 unknown when attendance exists but complete calendar coverage is unavailable', async () => {
    setup({service: {report: vi.fn(async () => ({...report, bands: {available: false, classified: 0, unclassified: 12, counts: {below15: 0}}}))}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Students with low attendance'})).toHaveTextContent('scheduled-day coverage is missing or incomplete'));
    const card = screen.getByRole('group', {name: 'Students with low attendance'});
    expect(card).toHaveTextContent('—');
    expect(within(card).queryByText('0')).not.toBeInTheDocument();
  });

  it('does not request a monthly calculation when the selected year has no recorded attendance', async () => {
    const {service} = setup({service: {series: vi.fn(async () => ({}))}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Students with low attendance'})).toHaveTextContent('No classroom attendance recorded'));
    expect(screen.getByRole('group', {name: 'Students with low attendance'})).toHaveTextContent('—');
    expect(service.report).toHaveBeenCalledTimes(1);
  });
  it('shows zero engagement for recorded absences and a dash when there are no Activity Day marks', async () => {
    const first = setup({learning: {...learning, engagement_present: 0, engagement_expected: 10, engagement_rate: 0}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Activity engagement'})).toHaveTextContent('0.0%'));
    expect(screen.getByRole('group', {name: 'Activity engagement'})).not.toHaveTextContent('—');
    first.unmount();
    setup({learning: {...learning, engagement_present: 0, engagement_expected: 0, engagement_rate: null}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Activity engagement'})).toHaveTextContent('No activity participation recorded'));
    expect(screen.getByRole('group', {name: 'Activity engagement'})).toHaveTextContent('—');
    expect(screen.getByRole('group', {name: 'Activity engagement'})).not.toHaveTextContent('0.0%');
  });
  it('shows the eight numbered scorecards with the report values', async () => {
    setup();
    await screen.findByRole('group', {name: 'Students enrolled'});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Students enrolled'})).toHaveTextContent('1,470'));
    expect(screen.getByRole('group', {name: 'Girls'})).toHaveTextContent('54.6%');
    expect(screen.getByRole('group', {name: 'Girls'})).toHaveTextContent('802 students');
    expect(screen.getByRole('group', {name: 'Boys'})).toHaveTextContent('45.4%');
    expect(screen.getByRole('group', {name: 'Boys'})).toHaveTextContent('668 students');
    expect(screen.getByRole('group', {name: 'Centers'})).toHaveTextContent('12');
    expect(screen.getByRole('group', {name: 'Donors represented'})).toHaveTextContent('2');
    expect(screen.getByRole('group', {name: 'Students scoring above 20'})).toHaveTextContent('438');
    expect(screen.getByRole('group', {name: 'Activity engagement'})).toHaveTextContent('75.0%');
    expect(screen.getByRole('group', {name: 'Average Exam Score'})).toHaveTextContent('16.4 / 25');
    for (const reference of ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9', '1.10', '1.11', '1.12', '1.13', '1.14']) expect(screen.getAllByText(reference).length).toBeGreaterThan(0);
  });

  it('renders the grade, gender and shift charts and the monthly line', async () => {
    setup();
    expect(await screen.findByRole('img', {name: /Students by grade/})).toBeInTheDocument();
    expect(await screen.findByRole('img', {name: /Students by gender.*Girls 802, Boys 668/})).toBeInTheDocument();
    expect(await screen.findByRole('img', {name: /Students by shift.*Morning 700, Evening 770/})).toBeInTheDocument();
    const line = await screen.findByRole('img', {name: /Attendance by month/});
    expect(line.getAttribute('aria-label')).toContain('Aug: 85.0%');
    expect(line.getAttribute('aria-label')).toContain('Nov: unknown');
    expect(line.getAttribute('aria-label')).toContain('Apr: unknown');
    expect(within(line).getByText('86.0%')).toBeInTheDocument();
    expect(within(line).getByText('85.0%')).toBeInTheDocument();
  });

  it('lists centres in the shared table: ten per page, alphabetical, unknown shown as Unknown', async () => {
    const user = userEvent.setup();
    setup();
    const table = await screen.findByRole('table', {name: 'Centre comparison'});
    await waitFor(() => expect(within(table).getAllByRole('row').length).toBeGreaterThan(1));
    const bodyRows = within(table).getAllByRole('row').slice(1);
    expect(bodyRows).toHaveLength(10);
    expect(within(bodyRows[0]).getAllByRole('cell')[0]).toHaveTextContent('Centre 01');
    expect(within(table).getAllByText('Unknown').length).toBeGreaterThanOrEqual(1);
    expect(within(table).getByText('16.0 / 25')).toBeInTheDocument();
    await user.click(screen.getByRole('button', {name: 'Next page'}));
    expect(within(table).getAllByRole('row').slice(1)).toHaveLength(2);
  });

  it('asks the service for the chosen academic year and donor scope', async () => {
    const user = userEvent.setup();
    const {service} = setup();
    await screen.findByRole('group', {name: 'Students enrolled'});
    await user.selectOptions(screen.getByLabelText('Donor'), 'Donor B');
    await waitFor(() => {
      const last = vi.mocked(service.report).mock.calls.at(-1)![0];
      expect(last.centres).toEqual(['c2', 'c4', 'c6', 'c8', 'c10', 'c12']);
    });
    const env = vi.mocked(service.report).mock.calls.findLast(call => call[1].period !== undefined)![1];
    expect(env.period).toEqual({on: '2026-11-14', from: '2026-04-01', until: '2027-04-01'});
  });

  it('loads historical activity with the selected month and donor scope on demand', async () => {
    const user = userEvent.setup();
    const {backend} = setup();
    const rpc = vi.mocked(backend.rpc);
    rpc.mockResolvedValue([{centre_id: 'c2', shift_code: 'Evening', recorded_students: 8, students_at_least_two: 4, cultural_responses: 10, sports_responses: 6, missing_responses: 2}]);
    const disclosure = await screen.findByText('Historical activity participation');
    expect(rpc.mock.calls.map(call => call[0])).not.toContain('monthly_activity_history_summary');
    await user.selectOptions(screen.getByLabelText('Donor'), 'Donor B');
    await user.click(disclosure);
    expect(await screen.findByRole('img', {name: /Cultural 10, Sports 6/})).toBeInTheDocument();
    expect(rpc).toHaveBeenLastCalledWith('monthly_activity_history_summary', {
      p_centres: ['c2', 'c4', 'c6', 'c8', 'c10', 'c12'],
      p_month: '2026-11-01', p_shift: null, p_grade: null, p_gender: null,
    });
    expect(within(screen.getByRole('table', {name: 'By centre and shift'})).getByText('Centre 02')).toBeInTheDocument();
  });

  it('offers the Academic Year filter and no reporting-month filter', async () => {
    setup();
    await screen.findByRole('group', {name: 'Students enrolled'});
    expect(screen.getByLabelText('Academic year')).toHaveValue('y1');
    expect(screen.queryByLabelText('Reporting month')).not.toBeInTheDocument();
  });

  it('shows the shared error state with retry when the report fails, and recovers', async () => {
    const user = userEvent.setup();
    let fail = true;
    setup({service: {report: vi.fn(async () => { if (fail) throw new Error('Unable to reach the service. Check your connection and retry.'); return report; })}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Girls'})).toHaveTextContent('Unavailable'));
    expect(screen.getAllByText(/Unable to reach the service/).length).toBeGreaterThan(0);
    fail = false;
    await user.click(screen.getAllByRole('button', {name: 'Retry'})[0]);
    await waitFor(() => expect(screen.getByRole('group', {name: 'Girls'})).toHaveTextContent('54.6%'));
  });

  it('explains when the backend lacks the reviewed reports', async () => {
    setup({capabilities: {reviewedCharts: false, reviewedAttendanceSeries: false}});
    expect(await screen.findByRole('alert')).toHaveTextContent('has not enabled the reviewed reports');
  });

  it('hides the donor filter for non-Leadership roles and offers shift, grade and gender instead', async () => {
    setup({role: 'Teacher'});
    await screen.findByRole('group', {name: 'Students enrolled'});
    expect(screen.queryByLabelText('Donor')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Shift')).toBeInTheDocument();
    expect(screen.getByLabelText('Grade')).toBeInTheDocument();
    expect(screen.getByLabelText('Gender')).toBeInTheDocument();
  });

  it('labels the Cluster Officer card as assigned centres', async () => {
    setup({role: 'Cluster Officer'});
    expect(await screen.findByRole('group', {name: 'Centers'})).toHaveTextContent('12');
  });

  it('updates the centre scorecard when an officer selects one centre', async () => {
    const user = userEvent.setup();
    setup({role: 'Cluster Officer'});
    await screen.findByRole('group', {name: 'Centers'});
    await user.click(screen.getByLabelText('Centre'));
    await user.click(screen.getByRole('option', {name: 'Centre 04'}));
    await waitFor(() => expect(screen.getByRole('group', {name: 'Centers'})).toHaveTextContent('1'));
  });

  it('has no automatically detectable accessibility violations', async () => {
    const {container} = setup({service: {report: vi.fn(async () => report)}});
    await waitFor(() => expect(screen.getByRole('group', {name: 'Girls'})).toHaveTextContent('54.6%'));
    await screen.findByRole('img', {name: /Attendance by month/});
    expect(await violations(container)).toEqual([]);
  });

  it('uses the real service with a fake rpc and never makes per-centre calls', async () => {
    const rpc = vi.fn(async (name: string) => name === 'annual_learning_metrics_v2' ? learning : name === 'reviewed_attendance_series' ? [] : name === 'reviewed_shift_counts' ? {Morning: 300, Evening: 502} : report);
    const backend = {rpc, readReferences: async () => refs, readCapabilities: async () => ({reviewedCharts: true, reviewedAttendanceSeries: true}), readDirectory: async () => []} as unknown as LiveBackend;
    render(<Overview backend={backend} context={context} role="Leadership" service={createOverviewService(rpc as never)} />);
    await waitFor(() => expect(screen.getByRole('group', {name: 'Girls'})).toHaveTextContent('54.6%'));
    await screen.findByRole('img', {name: /Students by shift/});
    expect(rpc.mock.calls.map(c => c[0])).not.toContain('programme_aggregate');
    expect(rpc.mock.calls.filter(c => c[0] === 'reviewed_chart_metrics')).toHaveLength(1);
    expect(rpc.mock.calls.filter(c => c[0] === 'reviewed_shift_counts')).toHaveLength(1);
  });
});
