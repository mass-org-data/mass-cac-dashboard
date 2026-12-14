import {HistoricalReports} from '../components/HistoricalReports';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {AsyncState, type LoadState} from '../components/AsyncState';
import {ChartCard} from '../components/ChartCard';
import {ColumnChart} from '../components/charts/ColumnChart';
import {LineChart} from '../components/charts/LineChart';
import {DataTable, type Column} from '../components/DataTable';
import {Scorecard, type ScorecardState} from '../components/Scorecard';
import {academicMonths, monthLabel, monthShort, todayIst} from '../lib/dates';
import {formatCount, formatPercent, UNKNOWN} from '../lib/format';
import {FUTURE_NOTICE, lowAttendanceCount, type Environment, type OverviewService, type Report, type Selection} from '../data/overview';
import {useOverview, type Slice} from '../data/useOverview';
import {sharedOverview} from '../data/shared';
import type {Capabilities, LiveBackend, References} from '../session/backend';
import type {ProgrammeContext} from '../session/controller';
import {createTableService, type TableRequest, type TableService} from '../tables/service';
import {useServerTable} from '../tables/useServerTable';
import {useI18n} from '../i18n/I18n';
import {CentreFilter, FixedCentre, FilterPanel, FilterSelect as Select, english} from '../components/FilterPanel';

const FROM_QUARTER = 1;
const TO_QUARTER = 2; // the exam shown on the scorecards (F2), as in the current Overview

interface Bootstrap {refs: References; capabilities: Capabilities; donors: Record<string, string | null>}
interface CentreRow {centre_id: string; centre_label: string; children: number; percentage: number | string | null; score_n: number | string | null; score_mean: number | string | null; engagement_rate?: number | null; annual_score_mean?: number | null}
interface AnnualLearningMetrics {engagement_present: number; engagement_expected: number; engagement_rate: number | null; historical_expected?: number; historical_missing?: number; activity_months?: string[]; score_n: number; score_mean: number | null; centres: Array<{centre_id: string; engagement_rate: number | null; score_mean: number | null}>}
const EMPTY_DONORS: Record<string, string | null> = {};

const sliceState = <T,>(slice: Slice<T>): LoadState => slice.status === 'ready' ? 'ready' : slice.status === 'error' ? 'error' : slice.status === 'future' ? 'empty' : 'loading';
const cardState = <T,>(slice: Slice<T>): ScorecardState => slice.status === 'ready' ? 'ready' : slice.status === 'error' ? 'error' : slice.status === 'future' ? 'unavailable' : 'loading';


const INITIAL_FILTERS = {year: '', centre: '', donor: '', shift: '', grade: '', gender: ''};

export function Overview({backend, context, role, service: injected, tables: injectedTables}: {backend: LiveBackend; context: ProgrammeContext; role: string; service?: OverviewService; tables?: TableService}) {
  const {t} = useI18n();
  const service = useMemo(() => injected ?? sharedOverview(backend), [backend, injected]);
  const tables = useMemo(() => injectedTables ?? createTableService(backend.rpc), [backend, injectedTables]);
  const [boot, setBoot] = useState<Slice<Bootstrap>>({status: 'loading'});
  const [bootAttempt, setBootAttempt] = useState(0);
  const [filters, setFilters] = useState<typeof INITIAL_FILTERS>(INITIAL_FILTERS);
  const [learning, setLearning] = useState<Slice<AnnualLearningMetrics>>({status: 'loading'});
  const [lowAttendance, setLowAttendance] = useState<Slice<{month: string | null; report: Report | null}>>({status: 'loading'});
  const [metricAttempt, setMetricAttempt] = useState(0);

  // References and capabilities gate the first report; the donor directory only adds labels and the donor filter.
  useEffect(() => {
    let live = true;
    setBoot({status: 'loading'});
    Promise.all([backend.readReferences(), backend.readCapabilities(), backend.readDirectory().catch(() => null)]).then(([refs, capabilities, directory]) => {
      if (!live) return;
      if (!capabilities.reviewedCharts) { setBoot({status: 'error', message: t('overview.backendDisabled')}); return; }
      setBoot({status: 'ready', value: {refs, capabilities, donors: directory ? Object.fromEntries(directory.map(row => [row.centre_id, row.donor_label ?? null])) : {}}});
    }).catch(() => { if (live) setBoot({status: 'error', message: t('overview.prepareFailed')}); });
    return () => { live = false; };
  }, [backend, bootAttempt, t]);

  const today = useMemo(() => todayIst(), []);
  const availableYears = useMemo(() => boot.status === 'ready' ? [...boot.value.refs.academic_years].filter(y => y.starts_on <= today).sort((a, b) => b.starts_on.localeCompare(a.starts_on)) : [], [boot, today]);
  const year = availableYears.find(y => y.id === filters.year) ?? availableYears.find(y => y.starts_on <= today && today < y.ends_before) ?? availableYears[0] ?? null;
  const months = useMemo(() => (year ? academicMonths(year.starts_on) : []), [year]);
  const reportOn = year ? (today < year.ends_before ? today : (() => { const day = new Date(`${year.ends_before}T12:00:00Z`); day.setUTCDate(day.getUTCDate() - 1); return day.toISOString().slice(0, 10); })()) : '';
  const month = reportOn.slice(0, 7);

  const scope = context.centres;
  const donors = boot.status === 'ready' ? boot.value.donors : EMPTY_DONORS;
  const donorNames = useMemo(() => [...new Set(scope.map(c => donors[c.id]).filter((d): d is string => Boolean(d)))].sort(), [scope, donors]);
  const centreOptions = useMemo(() => filters.donor ? scope.filter(c => donors[c.id] === filters.donor) : scope, [scope, donors, filters.donor]);
  const selected = useMemo(() => scope.filter(c => (!filters.centre || c.id === filters.centre) && (!filters.donor || donors[c.id] === filters.donor)), [scope, filters.centre, filters.donor, donors]);

  useEffect(() => {
    if (!year || selected.length === 0) { setLearning({status: 'ready', value: {engagement_present: 0, engagement_expected: 0, engagement_rate: null, score_n: 0, score_mean: null, centres: []}}); return; }
    let live = true;
    setLearning({status: 'loading'});
    Promise.resolve(backend.rpc<AnnualLearningMetrics>('annual_learning_metrics_v2', {p_centres: selected.map(c => c.id), p_year: year.id,
      p_shift: role === 'Leadership' ? null : filters.shift || null, p_grade: role === 'Leadership' ? null : filters.grade || null, p_gender: role === 'Leadership' ? null : filters.gender || null}))
      .then(value => {
        if (!value || !Array.isArray(value.centres) || !Number.isFinite(Number(value.engagement_present)) || !Number.isFinite(Number(value.engagement_expected)) || !Number.isFinite(Number(value.score_n))) throw new Error('Unexpected annual learning metrics response.');
        if (live) setLearning({status: 'ready', value});
      })
      .catch(error => { if (live) setLearning({status: 'error', message: error instanceof Error ? error.message : t('overview.prepareFailed')}); });
    return () => { live = false; };
  }, [backend, selected, year, t, metricAttempt, role, filters.shift, filters.grade, filters.gender]);

  const configuredQuarters = useMemo(() => {
    if (boot.status !== 'ready' || !year) return new Set<number>();
    const periods = new Map(boot.value.refs.assessment_periods.map(p => [p.id, p]));
    return new Set(boot.value.refs.assessment_definitions.map(d => periods.get(d.period_id)).filter(p => p?.academic_year_id === year.id).map(p => p!.quarter));
  }, [boot, year]);

  const leadership = role === 'Leadership';
  const selection: Selection | null = useMemo(() => boot.status === 'ready' && year && month ? {month, centres: selected.map(c => c.id), shift: leadership ? null : filters.shift || null, grade: leadership ? null : filters.grade || null, gender: leadership ? null : filters.gender || null} : null, [boot.status, year, month, selected, leadership, filters.shift, filters.grade, filters.gender]);
  const env: Environment | null = useMemo(() => boot.status === 'ready' && year ? {yearId: year.id, today, fromQuarter: FROM_QUARTER, toQuarter: TO_QUARTER, months, hasSeries: boot.value.capabilities.reviewedAttendanceSeries, period: {on: reportOn, from: year.starts_on, until: year.ends_before}} : null, [boot, year, today, months, reportOn]);
  const {report, shifts, series, retry} = useOverview(service, selection, env);
  // The threshold is monthly. Never classify an academic year's cumulative present days against 15.
  // A zero percentage still represents recorded attendance; only null/missing months are skipped.
  const attendanceMonth = series.status === 'ready'
    ? [...months].reverse().find(m => m <= today.slice(0, 7) && typeof series.value[m] === 'number' && Number.isFinite(series.value[m])) ?? null
    : null;
  useEffect(() => {
    if (!selection || !env || series.status !== 'ready') {
      setLowAttendance(series.status === 'error' ? {status: 'error', message: series.message} : {status: 'loading'});
      return;
    }
    if (!attendanceMonth) { setLowAttendance({status: 'ready', value: {month: null, report: null}}); return; }
    let live = true;
    setLowAttendance({status: 'loading'});
    service.report({...selection, month: attendanceMonth}, {...env, period: undefined})
      .then(value => { if (live) setLowAttendance({status: 'ready', value: {month: attendanceMonth, report: value}}); })
      .catch(error => { if (live) setLowAttendance({status: 'error', message: error instanceof Error ? error.message : t('overview.prepareFailed')}); });
    return () => { live = false; };
  }, [service, selection, env, attendanceMonth, series.status, series.status === 'error' ? series.message : null, metricAttempt, t]);
  const retryAll = () => { retry(); setMetricAttempt(n => n + 1); };
  const lowCount = lowAttendance.status === 'ready' ? lowAttendanceCount(lowAttendance.value.report) : null;
  const lowHint = lowAttendance.status !== 'ready' ? undefined : !lowAttendance.value.month
    ? t('overview.lowAttendanceNoRecords')
    : lowCount === null ? t('overview.lowAttendanceMissing', {month: monthLabel(lowAttendance.value.month)})
    : t('overview.lowAttendanceBasis', {month: monthLabel(lowAttendance.value.month), classified: formatCount(lowAttendance.value.report?.bands?.classified), unclassified: formatCount(lowAttendance.value.report?.bands?.unclassified)});

  const yearPeriod = year ? t('audit.period', {year: year.starts_on.slice(0, 4) + '–' + year.ends_before.slice(0, 4)}) : '';

  const stats: Report | null = report.status === 'ready' ? report.value : null;
  const quarter = stats?.quarters.find(q => q.quarter === TO_QUARTER);
  const donorCount = new Set(selected.map(c => donors[c.id]).filter(Boolean)).size;
  const girls = stats?.genders.Girl ?? 0;
  const boys = stats?.genders.Boy ?? 0;
  const population = stats?.children ?? 0;
  const reportMessage = report.status === 'error' ? report.message : report.status === 'future' ? FUTURE_NOTICE : undefined;

  const tableContext = useMemo(() => selection && env && year ? {on: reportOn, from: year.starts_on, until: year.ends_before, year: env.yearId, grade: selection.grade, shift: selection.shift, gender: selection.gender, earlier: env.fromQuarter, later: env.toQuarter, quarter: TO_QUARTER} : null, [selection, env, year, reportOn]);
  const loadCentres = useCallback(async (request: TableRequest) => {
    if (!selection || !tableContext) return {rows: [], total: 0};
    const page = await tables.page<CentreRow>('reviewed_centres', selection.centres, tableContext, request);
    const byCentre = new Map(learning.status === 'ready' ? learning.value.centres.map(row => [row.centre_id, row]) : []);
    return {total: page.total, rows: page.rows.map(row => ({...row, engagement_rate: byCentre.get(row.centre_id)?.engagement_rate ?? null, annual_score_mean: byCentre.get(row.centre_id)?.score_mean ?? null}))};
  }, [tables, selection, tableContext, learning]);
  const centreTable = useServerTable({key: JSON.stringify([selection, tableContext, learning.status === 'ready' ? learning.value.centres : learning.status]), load: loadCentres, initialSort: 'centre'});

  const columns = useMemo<Column<CentreRow>[]>(() => [
    {id: 'centre', header: t('common.centre'), value: row => row.centre_label},
    {id: 'students', header: t('common.students'), value: row => Number(row.children), numeric: true},
    {id: 'attendance', header: t('overview.attendanceRate'), value: row => row.percentage === null ? null : Number(Number(row.percentage).toFixed(1)), numeric: true, cell: row => row.percentage === null ? t('common.unknown') : formatPercent(Number(row.percentage))},
    {id: 'engagement', header: t('overview.engagementRate'), value: row => row.engagement_rate, numeric: true, sortable: false, cell: row => row.engagement_rate === null || row.engagement_rate === undefined ? t('common.unknown') : formatPercent(row.engagement_rate)},
    {id: 'score', header: t('overview.averageScore'), value: row => row.annual_score_mean, numeric: true, sortable: false, cell: row => row.annual_score_mean === null || row.annual_score_mean === undefined ? t('common.unknown') : `${Number(row.annual_score_mean).toLocaleString(undefined, {maximumFractionDigits: 1, minimumFractionDigits: 1})} / 25`},
  ], [t]);

  const trend = series.status === 'ready' ? months.map(m => ({label: monthShort(m), value: series.value[m] ?? null})) : [];

  if (boot.status !== 'ready') {
    return <AsyncState state={boot.status === 'error' ? 'error' : 'loading'} errorMessage={boot.status === 'error' ? boot.message : undefined} onRetry={() => setBootAttempt(n => n + 1)} loadingLabel={t('overview.preparing')} rows={5} />;
  }

  return (
    <div className="space-y-6">
      <FilterPanel label={t('overview.filters')} active={JSON.stringify(filters) !== JSON.stringify(INITIAL_FILTERS)} onClear={() => setFilters(INITIAL_FILTERS)}>
        <Select active={filters.year !== ''} label={t('overview.academicYear')} value={year?.id ?? ''} options={availableYears.map(y => [y.id, `${y.starts_on.slice(0, 4)}–${y.ends_before.slice(0, 4)}`])} onChange={value => setFilters(f => ({...f, year: value}))} />
        {leadership && donorNames.length > 0 ? <Select label={t('overview.donor')} value={filters.donor} options={donorNames.map(n => [n, n])} allLabel={english('overview.allDonors')} onChange={value => setFilters(f => ({...f, donor: value, centre: ''}))} /> : null}
        {scope.length > 1 ? <CentreFilter label={t('common.centre')} value={filters.centre} options={centreOptions} allLabel={english('common.allCentres')} onChange={value => setFilters(f => ({...f, centre: value}))} /> : scope.length === 1 ? <FixedCentre label={t('common.centre')} value={scope[0]!.label} /> : null}
        {leadership ? null : <>
          <Select label={t('common.shift')} value={filters.shift} options={[['Morning', english('common.morning')], ['Evening', english('common.evening')]]} allLabel={english('common.bothShifts')} onChange={value => setFilters(f => ({...f, shift: value}))} />
          <Select label={t('common.grade')} value={filters.grade} options={Array.from({length: 10}, (_, i) => [String(i + 1), String(i + 1)] as [string, string])} allLabel={english('common.allGrades')} onChange={value => setFilters(f => ({...f, grade: value}))} />
          <Select label={t('common.gender')} value={filters.gender} options={[['Girl', english('common.girls')], ['Boy', english('common.boys')], ['Unknown', english('common.unknown')]]} allLabel={english('common.allGenders')} onChange={value => setFilters(f => ({...f, gender: value}))} />
        </>}
      </FilterPanel>

      {selected.length === 0 ? <AsyncState state="empty" emptyMessage={t('overview.noCentres')} /> : <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Scorecard period={yearPeriod} reference="1.1" label={t(role === 'Cluster Officer' ? 'overview.assignedCentres' : 'overview.selectionCentres')} value={formatCount(selected.length)} />
          <Scorecard period={yearPeriod} reference="1.2" label={t('overview.enrolled')} value={stats ? formatCount(stats.children) : null} state={cardState(report)} message={reportMessage}
            hint={year ? year.starts_on.slice(0, 4) + '–' + year.ends_before.slice(0, 4) : undefined} />
          <Scorecard period={yearPeriod} reference="1.3" label={t('common.girls')} value={stats && population > 0 ? formatPercent((girls / population) * 100) : null} hint={stats ? t('overview.studentCount', {count: formatCount(girls)}) : undefined} state={cardState(report)} message={reportMessage} />
          <Scorecard period={yearPeriod} reference="1.4" label={t('common.boys')} value={stats && population > 0 ? formatPercent((boys / population) * 100) : null} hint={stats ? t('overview.studentCount', {count: formatCount(boys)}) : undefined} state={cardState(report)} message={reportMessage} />
          <Scorecard period={yearPeriod} reference="1.5" label={t('overview.donorsRepresented')} value={formatCount(donorCount)} />
          <Scorecard period={yearPeriod} reference="1.6" label={t('overview.engagementRate')}
            value={learning.status === 'ready' && learning.value.engagement_expected > 0 ? formatPercent(learning.value.engagement_rate) : null}
            hint={learning.status === 'ready' ? learning.value.engagement_expected > 0
              ? `${t('overview.engagementBasis', {present: formatCount(learning.value.engagement_present), expected: formatCount(learning.value.engagement_expected)})} ${t('overview.engagementHistory', {count: formatCount(learning.value.historical_expected ?? 0), missing: formatCount(learning.value.historical_missing ?? 0)})}${learning.value.activity_months?.length ? ` ${learning.value.activity_months.map(monthLabel).join(', ')}.` : ''}`
              : t('overview.engagementMissing') : undefined}
            state={cardState(learning)} message={learning.status === 'error' ? learning.message : undefined} />
          <Scorecard period={lowAttendance.status === 'ready' && lowAttendance.value.month ? monthLabel(lowAttendance.value.month) : yearPeriod} reference="1.7" label={t('overview.lowAttendance')} value={lowAttendance.status === 'ready' ? formatCount(lowCount) : null}
            state={cardState(lowAttendance)} hint={<>{lowHint}<span className="mt-1 block">{t('audit.lowComparison')}</span></>} message={lowAttendance.status === 'error' ? lowAttendance.message : undefined} tone="alert" />
          <Scorecard
            period={`${yearPeriod} · F${TO_QUARTER}`} reference="1.8" label={t('overview.above20')}
            value={quarter && quarter.above20 !== null && quarter.above20 !== undefined && population > 0 ? formatPercent((quarter.above20 / population) * 100) : null}
            hint={quarter && quarter.above20 !== null && quarter.above20 !== undefined ? t('overview.above20Count', {count: formatCount(quarter.above20), round: TO_QUARTER}) : t('overview.outOf25', {round: TO_QUARTER})}
            state={!configuredQuarters.has(TO_QUARTER) ? 'unavailable' : cardState(report)}
            message={!configuredQuarters.has(TO_QUARTER) ? t('overview.noDefinition') : reportMessage}
          />
          <Scorecard period={yearPeriod} reference="1.9" label={t('overview.averageScore')} value={learning.status === 'ready' && learning.value.score_mean !== null ? `${learning.value.score_mean.toLocaleString(undefined, {maximumFractionDigits: 1, minimumFractionDigits: 1})} / 25` : null} hint={learning.status === 'ready' ? t('overview.scoreBasis', {count: formatCount(learning.value.score_n)}) : undefined} state={cardState(learning)} message={learning.status === 'error' ? learning.message : undefined} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <ChartCard reference="1.10" title={t('overview.byGrade')} subtitle={t('overview.aggregateFilters')} state={sliceState(report)} errorMessage={reportMessage} emptyMessage={t('common.future')} onRetry={retryAll}>
            {stats ? <ColumnChart axis={t('common.students')} description={t('overview.byGrade')} items={Array.from({length: 10}, (_, i) => ({label: String(i + 1), value: stats.grades[String(i + 1)] ?? 0}))} /> : null}
          </ChartCard>
          <ChartCard reference="1.11" title={t('overview.byGender')} subtitle={t('overview.genderPrivacy')} state={sliceState(report)} errorMessage={reportMessage} emptyMessage={t('common.future')} onRetry={retryAll}>
            {stats ? <ColumnChart axis={t('common.students')} description={t('overview.byGender')} items={[{label: t('common.girls'), value: stats.genders.Girl ?? 0, tone: 'accent'}, {label: t('common.boys'), value: stats.genders.Boy ?? 0}]} /> : null}
          </ChartCard>
          <ChartCard reference="1.12" title={t('overview.byShift')} subtitle={t('overview.shiftHelp')} state={sliceState(shifts)} errorMessage={shifts.status === 'error' ? shifts.message : undefined} emptyMessage={t('common.future')} onRetry={retryAll}>
            {shifts.status === 'ready' ? <ColumnChart axis={t('common.students')} description={t('overview.byShift')} items={[{label: t('common.morning'), value: shifts.value.Morning}, {label: t('common.evening'), value: shifts.value.Evening}]} /> : null}
          </ChartCard>
        </div>

        <ChartCard reference="1.13" title={t('overview.attendanceTime')} subtitle={t('overview.attendanceHelp')} state={series.status === 'ready' ? 'ready' : series.status === 'error' ? 'error' : 'loading'} errorMessage={series.status === 'error' ? series.message : undefined} onRetry={retryAll}>
          <LineChart points={trend} description={t('overview.attendanceDescription')} />
        </ChartCard>

        <DataTable<CentreRow>
          reference="1.14" caption={t('overview.centreComparison')} columns={columns} data={centreTable.rows} getRowId={row => row.centre_id}
          exportName={context.capabilities?.export === true ? `MASS-centre-comparison-${month}` : undefined} state={centreTable.result.status} server={centreTable.server}
          errorMessage={centreTable.error} emptyMessage={t('overview.noCentres')} onRetry={centreTable.retry}
        />
        {selection ? <HistoricalReports kind="activity" rpc={backend.rpc} centres={selected} month={selection.month} shift={selection.shift} grade={selection.grade} gender={selection.gender} /> : null}
        <p className="text-xs text-muted">{t('overview.footnote', {unknown: UNKNOWN, rate: formatPercent(stats?.attendance.percentage ?? null)})}</p>
      </>}
    </div>
  );
}
