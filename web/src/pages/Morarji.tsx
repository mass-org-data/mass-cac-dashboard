import {useCallback, useEffect, useMemo, useState} from 'react';
import {AsyncState, type LoadState} from '../components/AsyncState';
import {ChartCard} from '../components/ChartCard';
import {GroupedColumnChart} from '../components/charts/GroupedColumnChart';
import {ColumnChart} from '../components/charts/ColumnChart';
import {DataTable, type Column} from '../components/DataTable';
import {Scorecard, type ScorecardState} from '../components/Scorecard';
import type {MorarjiService} from '../morarji/service';
import {MorarjiRoster} from '../morarji/MorarjiRoster';
import {type OverviewService, type Report} from '../data/overview';
import {academicMonths, lastYearDay, todayIst} from '../lib/dates';
import {formatCount} from '../lib/format';
import {sharedMorarji, sharedOverview} from '../data/shared';
import type {Capabilities, LiveBackend, References} from '../session/backend';
import type {ProgrammeContext} from '../session/controller';
import {createTableService, type TableRequest, type TableService} from '../tables/service';
import {useServerTable} from '../tables/useServerTable';
import {useI18n} from '../i18n/I18n';
import {AcademicYearFilter, CentreFilter, FilterPanel, english} from '../components/FilterPanel';

type Slice<T> = {status: 'loading'} | {status: 'ready'; value: T} | {status: 'error'; message: string};
const messageOf = (error: unknown) => (error instanceof Error && error.message ? error.message : 'This could not be loaded.');
const asState = <T,>(slice: Slice<T>): LoadState => slice.status;
const cardState = <T,>(slice: Slice<T>): ScorecardState => slice.status;
const years = (range: {starts_on: string; ends_before: string}) => `${range.starts_on.slice(0, 4)}–${range.ends_before.slice(0, 4)}`;


interface CentreLine {id: string; name: string; members: number; applied: number; attended: number; passed: number}

const INITIAL_FILTERS = {year: '', centre: '', trainingOnly: true};

export function Morarji({backend, context, service: injectedService, overview: injectedOverview, tables: injectedTables}: {backend: LiveBackend; context: ProgrammeContext; service?: MorarjiService; overview?: OverviewService; tables?: TableService}) {
  const {t} = useI18n();
  const service = useMemo(() => injectedService ?? sharedMorarji(backend), [backend, injectedService]);
  const overview = useMemo(() => injectedOverview ?? sharedOverview(backend), [backend, injectedOverview]);
  const tables = useMemo(() => injectedTables ?? createTableService(backend.rpc), [backend, injectedTables]);
  const today = useMemo(() => todayIst(), []);
  const [boot, setBoot] = useState<Slice<{refs: References; capabilities: Capabilities}>>({status: 'loading'});
  const [bootAttempt, setBootAttempt] = useState(0);
  const [filters, setFilters] = useState<typeof INITIAL_FILTERS>(INITIAL_FILTERS);
  const [report, setReport] = useState<Slice<Report>>({status: 'loading'});
  const [refreshKey, setRefreshKey] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let live = true;
    setBoot({status: 'loading'});
    Promise.all([backend.readReferences(), backend.readCapabilities()]).then(([refs, capabilities]) => {
      if (!live) return;
      if (!capabilities.reviewedCharts) { setBoot({status: 'error', message: t('morarji.backendDisabled')}); return; }
      setBoot({status: 'ready', value: {refs, capabilities}});
    }).catch(error => { if (live) setBoot({status: 'error', message: messageOf(error)}); });
    return () => { live = false; };
  }, [backend, bootAttempt, t]);

  const scope = context.centres;
  const selected = useMemo(() => scope.filter(c => !filters.centre || c.id === filters.centre), [scope, filters.centre]);
  const refs = boot.status === 'ready' ? boot.value.refs : null;
  const configuredYears = useMemo(() => [...(refs?.academic_years ?? [])].sort((a, b) => b.starts_on.localeCompare(a.starts_on)), [refs]);
  const year = configuredYears.find(y => y.id === filters.year) ?? configuredYears.find(y => y.status === 'Active')
    ?? configuredYears.find(y => y.starts_on <= today && today < y.ends_before) ?? configuredYears[0];
  const yearLabel = year ? years(year) : '';
  const months = useMemo(() => year ? academicMonths(year.starts_on) : [], [year]);
  const yearLabelOf = useMemo(() => new Map((refs?.academic_years ?? []).map(y => [y.id, years(y)])), [refs]);
  const centreIds = useMemo(() => selected.map(c => c.id), [selected]);
  const key = JSON.stringify(centreIds);
  const operational = context.capabilities?.read_operational !== false;

  useEffect(() => {
    if (!year || boot.status !== 'ready') return;
    let live = true;
    setReport({status: 'loading'});
    if (!centreIds.length) { setReport({status: 'error', message: t('assessment.noCentres')}); return; }
    const on = today < year.starts_on ? year.starts_on : today >= year.ends_before ? lastYearDay(year) : today;
    overview.report({month: on.slice(0, 7), centres: centreIds, shift: null, grade: null, gender: null}, {yearId: year.id, today, fromQuarter: 1, toQuarter: 2, months, hasSeries: false})
      .then(value => { if (live) setReport({status: 'ready', value}); }).catch(error => { if (live) setReport({status: 'error', message: messageOf(error)}); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview, key, year?.id, refreshKey, boot.status]);

  const stats = report.status === 'ready' ? report.value : null;
  const yearStat = stats?.morarji?.find(row => row.academicYear === year?.id);
  const pending = yearStat ? yearStat.members - yearStat.knownPassed : null;
  const trend = (stats?.morarjiYears ?? []).map(y => ({label: yearLabelOf.get(y.academicYear) ?? y.academicYear, value: y.passed})).sort((a, b) => a.label.localeCompare(b.label));

  const yearGroups = (stats?.morarji ?? []).filter(row => row.academicYear && yearLabelOf.has(row.academicYear))
    .map(row => ({label: yearLabelOf.get(row.academicYear!)!, values: [row.members, row.applied, row.attended, row.passed]}))
    .sort((a, b) => a.label.localeCompare(b.label));
  const centreColumns = useMemo<Column<CentreLine>[]>(() => [
    {id: 'name', header: t('common.centre'), value: r => r.name},
    {id: 'members', header: t('morarji.inTraining'), value: r => r.members, numeric: true},
    {id: 'attended', header: t('morarji.tookExam'), value: r => r.attended, numeric: true},
    {id: 'passed', header: t('morarji.passed'), value: r => r.passed, numeric: true},
  ], [t]);
  const writable = useMemo(() => new Set(scope.filter(c => c.can_write && c.status !== 'Inactive').map(c => c.id)), [scope]);
  const yearId = year?.id;
  const loadCentres = useCallback((request: TableRequest) => yearId
    ? tables.page<CentreLine>('morarji_centres', centreIds, {year: yearId}, request)
    : Promise.resolve({rows: [], total: 0}), [tables, centreIds, yearId]);
  const centreTable = useServerTable({key: `${key}:${yearId}`, load: loadCentres, initialSort: 'name', refreshKey});
  const afterSave = useCallback(() => {
    overview.clear(); setRefreshKey(k => k + 1); setNotice(t('morarji.outcomeSaved'));
  }, [overview, t]);

  if (boot.status !== 'ready') return <AsyncState state={boot.status === 'error' ? 'error' : 'loading'} errorMessage={boot.status === 'error' ? boot.message : undefined} onRetry={() => setBootAttempt(n => n + 1)} loadingLabel={t('morarji.preparing')} rows={5} />;
  const morarjiEnabled = boot.value.capabilities.writes?.morarji === true && year?.status === 'Active';
  const msg = report.status === 'error' ? report.message : undefined;
  const none = report.status === 'ready' && (stats?.morarji?.length ?? 0) === 0;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">{t('morarji.intro')}</p>
      <p role="status" aria-live="polite" className={notice ? 'rounded-md bg-ok-soft p-3 text-sm text-ok' : 'sr-only'}>{notice}</p>
      <FilterPanel label={t('morarji.filters')} active={JSON.stringify(filters) !== JSON.stringify(INITIAL_FILTERS)} onClear={() => setFilters(INITIAL_FILTERS)}>
        {configuredYears.length>0 && <AcademicYearFilter years={configuredYears} value={yearId ?? ''} active={filters.year !== ''}
          onChange={value => setFilters(current => ({...current, year: value}))} />}
        {scope.length > 1 ? <CentreFilter label={t('common.centre')} value={filters.centre} options={scope} allLabel={english('common.allCentres')} onChange={value => setFilters(f => ({...f, centre: value}))} /> : null}
      </FilterPanel>
      {none ? <p role="note" className="rounded-md bg-brand-soft p-4 text-sm">{t('morarji.noneImported')}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Scorecard reference="6.1" label={t('morarji.childrenInTraining')} value={yearStat ? formatCount(yearStat.members) : null} state={none || (stats && !yearStat) ? 'unavailable' : cardState(report)} message={msg ?? t('morarji.noYearRecords')} />
        <Scorecard reference="6.2" label={t('morarji.tookExam')} value={yearStat?.attended != null ? formatCount(yearStat.attended) : null} state={stats && yearStat?.attended == null ? 'unavailable' : cardState(report)} message={msg ?? t('common.notRecorded')} />
        <Scorecard reference="6.3" label={t('morarji.childrenPassed')} value={yearStat?.passed != null ? formatCount(yearStat.passed) : null} state={stats && yearStat?.passed == null ? 'unavailable' : cardState(report)} message={msg ?? t('common.notRecorded')} />
        <Scorecard reference="6.4" label={t('morarji.resultsPending')} value={pending === null ? null : formatCount(pending)} state={stats && pending === null ? 'unavailable' : cardState(report)} message={msg ?? t('common.notRecorded')} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <ChartCard reference="6.5" title={t('morarji.yearOnYear')} subtitle={t('morarji.yearOnYearHelp')} state={asState(report)} errorMessage={msg} onRetry={() => setRefreshKey(k => k + 1)} emptyMessage={t('morarji.noOutcomes')}>
          {trend.length ? <><ColumnChart compact axis={t('morarji.passedAxis')} description={t('morarji.passedDescription')} items={trend} /><p className="mt-2 text-xs text-muted">{t('morarji.yearCaution')}</p></> : <p className="text-sm text-muted">{t('morarji.noOutcomes')}</p>}
        </ChartCard>
        <ChartCard reference="6.6" title={t('morarji.yearSizes')} subtitle={t('morarji.yearSizesHelp')} state={asState(report)} errorMessage={msg} onRetry={() => setRefreshKey(k => k + 1)} emptyMessage={t('morarji.noYearRecords')}>
          {yearGroups.length ? <GroupedColumnChart compact axis={t('morarji.studentsAxis')} description={t('morarji.yearSizes')} series={[t('morarji.inTraining'), t('morarji.appliedStatus'), t('morarji.tookExam'), t('morarji.passed')]} items={yearGroups} /> : <p className="text-sm text-muted">{t('morarji.noYearRecords')}</p>}
        </ChartCard>
      </div>

      {operational ? (
        <>
          <DataTable<CentreLine> reference="6.7" caption={t('morarji.byCentre')} columns={centreColumns} data={centreTable.rows} getRowId={r => r.id} exportName={context.capabilities?.export === true ? `MASS-morarji-by-centre-${yearLabel}` : undefined} state={centreTable.result.status} errorMessage={centreTable.error} emptyMessage={t('morarji.noRecords')} onRetry={centreTable.retry} server={centreTable.server} />
          {yearId && <MorarjiRoster key={`${yearId}:${key}:${filters.trainingOnly}`} year={yearId} yearLabel={yearLabel} centres={centreIds}
            trainingOnly={filters.trainingOnly} onTrainingChange={value => setFilters(current => ({...current, trainingOnly: value}))}
            service={service} writable={writable} enabled={morarjiEnabled} exportAllowed={context.capabilities?.export === true}
            refreshKey={refreshKey} onSaved={afterSave} />}
        </>
      ) : <p className="text-xs text-muted">{t('morarji.leadership')}</p>}
    </div>
  );
}
