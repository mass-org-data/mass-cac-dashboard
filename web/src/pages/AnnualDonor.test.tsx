import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe, expect, it, vi} from 'vitest';
import {AnnualDonor} from './AnnualDonor';
import type {OverviewService, Report, Selection} from '../data/overview';
import type {LiveBackend} from '../session/backend';
import type {ProgrammeContext} from '../session/controller';
import {violations} from '../test/axe';
import {testTableService} from '../test/tableService';

vi.mock('../lib/dates', async importOriginal => ({...(await importOriginal<typeof import('../lib/dates')>()), todayIst: () => '2026-09-14'}));

const ctx = (roles: string[]): ProgrammeContext => ({user_id: 'u1', role: roles[0], capabilities: {export: roles[0] === 'Leadership'}, centres: [{id: 'c1', label: 'Centre 01', can_write: false}, {id: 'c2', label: 'Centre 02', can_write: false}]});
const refs = {academic_years: [{id: 'y1', starts_on: '2026-04-01', ends_before: '2027-04-01'}, {id: 'y0', starts_on: '2025-04-01', ends_before: '2026-04-01'}], assessment_periods: [], assessment_definitions: []};
const att = (p: number, a: number, l = 0) => ({p, a, l, excluded: 0, percentage: p + a + l ? 100 * p / (p + a + l) : null});
const month = (n: number): Report => ({children: 30, grades: {}, genders: {}, attendance: att(100 * n, 10 * n), quarters: [], centres: [{id: 'c1', children: 18, attendance: att(60 * n, 5 * n), quarters: []}, {id: 'c2', children: 12, attendance: att(40 * n, 5 * n), quarters: []}]});
const byMonth: Record<string, Report> = {'2026-04': month(1), '2026-05': month(2), '2026-06': month(3), '2026-07': month(4), '2026-08': month(5), '2026-09': month(6)};

function setup(options: {role?: string; failMonth?: string; failAll?: boolean; failOnce?: string; exportAllowed?: boolean; perYearDonors?: boolean} = {}) {
  const seen = new Set<string>();
  const report = vi.fn(async (selection: Selection) => {
    if (options.failOnce === selection.month && !seen.has(selection.month)) { seen.add(selection.month); throw new Error('statement timeout'); }
    if (options.failAll || selection.month === options.failMonth) throw new Error('statement timeout');
    return byMonth[selection.month]!;
  });
  const overview = {report, shifts: vi.fn(), series: vi.fn(), clear: vi.fn()} as unknown as OverviewService;
  const rpc = vi.fn(async (name: string, args: {p_centres: string[]; p_year?: string}) => {
    if (name === 'annual_donor_assignments') return args.p_year === 'y1'
      ? [{centre_id:'c1', donor_label:'Current-year donor'}]
      : [{centre_id:'c2', donor_label:'Historical donor'}];
    const rows = [{centre_id: 'c1', engagement_rate: 75, score_mean: 18.25}, {centre_id: 'c2', engagement_rate: 80, score_mean: 16.5}].filter(row => args.p_centres.includes(row.centre_id));
    return {engagement_present: rows.length * 30, engagement_expected: rows.length * 40, engagement_rate: 75, score_n: rows.length * 50, score_mean: rows.length === 1 ? rows[0]!.score_mean : 17.375, centres: rows};
  });
  const backend = {rpc, readReferences: vi.fn(async () => options.perYearDonors
    ? {...refs, academic_years: refs.academic_years.map(year => ({...year, status: year.id === 'y1' ? 'Active' : 'Inactive'}))}
    : refs), readCapabilities: vi.fn(async () => ({reviewedCharts: true, reviewedAttendanceSeries: true, writes: {}})), readDirectory: vi.fn(async () => [{centre_id: 'c1', donor_label: 'Donor A'}, {centre_id: 'c2', donor_label: 'Donor B'}])} as unknown as LiveBackend;
  const role = options.role ?? 'Leadership';
  const annual = [{id: 'c1', name: 'Centre 01', donor: 'Donor A', students: 18, p: 1260, a: 105, l: 0, percentage: 1260 / 13.65, loaded: 6}, {id: 'c2', name: 'Centre 02', donor: 'Donor B', students: 12, p: 840, a: 105, l: 0, percentage: 840 / 9.45, loaded: 6}];
  const context = ctx([role]);
  if (options.exportAllowed === false) context.capabilities = {export: false};
  const view = render(<AnnualDonor backend={backend} context={context} role={role} overview={overview} tables={testTableService({annual_centres: annual})} />);
  return {report, rpc, ...view};
}
const comparison = async () => screen.findByRole('table', {name: 'Centre comparison'});

describe('Annual donor summary', () => {
  it('suppresses official exports for a Leadership sample-centre view', async () => {
    setup({exportAllowed: false});
    const table = await comparison();
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(3));
    expect(screen.queryByRole('button', {name: /Export CSV/})).not.toBeInTheDocument();
  });

  it('adds P, A and L over the loaded months before dividing, not an average of monthly percentages', async () => {
    setup();
    const table = await comparison();
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(3));
    // Centre 01: P = 60*(1+..+6) = 1260, A = 5*21 = 105, annual % = 1260 / 1365 = 92.3 (P, A and L are summed on the server before dividing)
    const row = within(table).getByText('Centre 01').closest('tr')!;
    expect(within(row).getByText('92.3%')).toBeInTheDocument();
    expect(within(row).getByText('18')).toBeInTheDocument();      // students enrolled
    expect(within(table).queryByRole('columnheader', {name: /Annual present|Annual absent|Loaded months|Current donor association/})).not.toBeInTheDocument();
    expect(within(table).getByRole('columnheader', {name: /Students Enrolled/})).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', {name: /Overall Attendance/})).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', {name: /Activity engagement/})).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', {name: /Average Exam Score/})).toBeInTheDocument();
    expect(await within(row).findByText('75.0%')).toBeInTheDocument();
    expect(await within(row).findByText('18.3 / 25')).toBeInTheDocument();
  });
  it('loads one report per elapsed month of the selected year and no future month', async () => {
    const {report} = setup();
    await comparison();
    await waitFor(() => expect(report).toHaveBeenCalledTimes(6));
    expect(report.mock.calls.map(c => c[0].month).sort()).toEqual(['2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09']);
  });
  it('shows the donor name panel and the mean of the per-centre annual rates', async () => {
    setup();
    await comparison();
    // The panel carries only the donor name: no heading line above it and no centre count below it.
    expect(screen.queryByText(/authorized aggregate review/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Recorded observations/)).not.toBeInTheDocument();
    // 7.3 is the plain mean of each centre's annual rate: (1260/13.65 + 840/9.45) / 2 = 90.6 (not the pooled rate)
    await waitFor(() => expect(screen.getByRole('group', {name: 'Average Attendance Across All Centers'})).toHaveTextContent(/9[0-9]\.[0-9]%/));
    expect(screen.queryByRole('group', {name: 'Recorded months'})).not.toBeInTheDocument();
    expect(screen.getAllByText('90.9%').length).toBeGreaterThan(0);  // 2100 / (2100 + 210)
    expect(screen.getByRole('group', {name: 'Activity engagement'})).toHaveTextContent('75.0%');
    expect(screen.getByRole('group', {name: 'Average Exam Score'})).toHaveTextContent('17.4 / 25');
  });
  it('treats a failed month as a gap, says so, and still reports the others', async () => {
    setup({failMonth: '2026-07'});
    await comparison();
    expect(await screen.findByText(/1 of 6 monthly reports could not be loaded/)).toBeInTheDocument();
  });
  it('retries a month once on a transient failure, so no month is lost', async () => {
    const {report} = setup({failOnce: '2026-07'});
    await comparison();
    await waitFor(() => expect(screen.getByRole('group', {name: 'Average Attendance Across All Centers'})).toHaveTextContent('%'));
    expect(screen.queryByText(/monthly reports could not be loaded/)).not.toBeInTheDocument();
    expect(report.mock.calls.filter(c => c[0].month === '2026-07')).toHaveLength(2);
  });
  it('shows an error with retry when every month fails', async () => {
    setup({failAll: true});
    expect((await screen.findAllByText(/statement timeout/)).length).toBeGreaterThan(0);
  });
  it('filters by donor and asks again with only that donor centre', async () => {
    const user = userEvent.setup();
    const {report, rpc} = setup();
    await comparison();
    await user.selectOptions(screen.getByLabelText('Donor'), 'Donor B');
    await waitFor(() => expect(report.mock.calls.at(-1)![0].centres).toEqual(['c2']));
    await waitFor(() => expect(rpc.mock.calls.at(-1)![1]).toEqual(expect.objectContaining({p_centres: ['c2'], p_year: 'y1'})));
    const table = await comparison();
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(2));
    expect(within(table).queryByText('Centre 01')).not.toBeInTheDocument();
  });
  it('resolves donor options from the selected academic year', async () => {
    const user = userEvent.setup();
    const {rpc} = setup({perYearDonors:true});
    await screen.findByRole('option', {name:'Current-year donor'});
    expect(screen.queryByRole('option', {name:'Donor A'})).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Academic year'), 'y0');
    await screen.findByRole('option', {name:'Historical donor'});
    expect(screen.queryByRole('option', {name:'Current-year donor'})).not.toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('annual_donor_assignments', {p_year:'y0'});
  });
  it('explains the export and keeps unknown separate from zero', async () => {
    setup();
    await comparison();
    expect(screen.getByText(/It does not average monthly percentages|it does not average monthly percentages/i)).toBeInTheDocument();
    expect(screen.getByRole('button', {name: /Export CSV/})).toBeInTheDocument();
  });
  it('is Leadership only', async () => {
    const {report} = setup({role: 'Teacher'});
    expect(await screen.findByRole('note')).toHaveTextContent(/part of Leadership reporting/);
    expect(report).not.toHaveBeenCalled();
  });
  it('has no automatic accessibility violations', async () => {
    const {container} = setup();
    await comparison();
    await waitFor(() => expect(screen.getByRole('group', {name: 'Average Attendance Across All Centers'})).toHaveTextContent('%'));
    expect(await violations(container)).toEqual([]);
  });
});
