import {HistoricalReports} from '../components/HistoricalReports';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {AsyncState} from '../components/AsyncState';
import {DataTable, type Column} from '../components/DataTable';
import {Scorecard, type ScorecardState} from '../components/Scorecard';
import {ChartCard} from '../components/ChartCard';
import {ColumnChart} from '../components/charts/ColumnChart';
import {Button} from '../components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '../components/ui/dialog';
import {Input} from '../components/ui/input';
import {VisitDialog} from '../visits/VisitDialog';
import {createVisitsService, type Assignment, type Conductor, type OfficerRow, type SummaryRow, type VisitRow, type VisitsService} from '../visits/service';
import {academicMonths, monthLabel, monthShort, todayIst} from '../lib/dates';
import {formatCount} from '../lib/format';
import type {Capabilities, LiveBackend, References} from '../session/backend';
import type {ProgrammeContext} from '../session/controller';
import {type TableRequest, type TableService} from '../tables/service';
import {useServerTable} from '../tables/useServerTable';
import {useI18n} from '../i18n/I18n';
import {AcademicYearFilter, CentreFilter, FilterPanel, FilterSelect as Select, english} from '../components/FilterPanel';

type Slice<T> = {status: 'loading'} | {status: 'ready'; value: T} | {status: 'error'; message: string};
const messageOf = (error: unknown) => (error instanceof Error && error.message ? error.message : 'This could not be loaded.');
const cardState = <T,>(slice: Slice<T>): ScorecardState => slice.status;
const num = (value: number | string) => Number(value);


interface Boot {refs: References; capabilities: Capabilities; assignments: Assignment[]; conductors: Conductor[]}
interface MonthlySummary extends SummaryRow {month: string}
interface Data {summary: MonthlySummary[]; officers: OfficerRow[]; monthly: Array<{month: string; summary: SummaryRow[]}>}
interface OfficerLine {id: string; label: string; completed: number; target: number; records: number}

const INITIAL_FILTERS = {year: '', centre: '', shift: '', officer: ''};

export function Visits({backend, context, role, service: injected, tables: _injectedTables}: {backend: LiveBackend; context: ProgrammeContext; role: string; service?: VisitsService; tables?: TableService}) {
  const {t} = useI18n();
  const service = useMemo(() => injected ?? createVisitsService(backend.rpc), [backend, injected]);

  const today = useMemo(() => todayIst(), []);
  const [boot, setBoot] = useState<Slice<Boot>>({status: 'loading'});
  const [bootAttempt, setBootAttempt] = useState(0);
  const [filters, setFilters] = useState<typeof INITIAL_FILTERS>(INITIAL_FILTERS);
  const [data, setData] = useState<Slice<Data>>({status: 'loading'});
  const [refreshKey, setRefreshKey] = useState(0);
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState('');
  const [deleting, setDeleting] = useState<(VisitRow & {request: string}) | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let live = true;
    setBoot({status: 'loading'});
    Promise.all([backend.readReferences(), backend.readCapabilities(), role !== 'Teacher' ? service.assignments() : Promise.resolve([] as Assignment[]), role !== 'Teacher' ? service.conductors(context.centres.filter(c => c.can_write).map(c => c.id)).catch(() => null) : Promise.resolve(null)])
      .then(([refs, capabilities, assignments, conductors]) => { if (live) setBoot({status: 'ready', value: {refs, capabilities, assignments, conductors: conductors ?? []}}); })
      .catch(error => { if (live) setBoot({status: 'error', message: messageOf(error)}); });
    return () => { live = false; };
  }, [backend, service, role, bootAttempt]);

  const scope = context.centres;
  const nameOf = useMemo(() => new Map(context.centres.map(c => [c.id, c.label])), [context]);
  const writable = useMemo(() => scope.filter(c => c.can_write && role !== 'Teacher'), [scope, role]);
  const refs = boot.status === 'ready' ? boot.value.refs : null;
  const years = refs?.academic_years;
  const year = years?.find(y => y.id === filters.year) ?? years?.find(y => y.starts_on <= today && today < y.ends_before) ?? [...(years ?? [])].sort((a, b) => b.starts_on.localeCompare(a.starts_on))[0];
  const entryYear = refs?.academic_years.find(y => y.status === 'Active');
  const entryCentres = writable.filter(c => c.status !== 'Inactive');
  const months = useMemo(() => (year ? academicMonths(year.starts_on) : []), [year]);
  const elapsedMonths = months.filter(month => month <= today.slice(0, 7));
  const yearLabel = year ? year.starts_on.slice(0, 4) + '–' + year.ends_before.slice(0, 4) : '';
  const selected = useMemo(() => scope.filter(c => !filters.centre || c.id === filters.centre), [scope, filters.centre]);
  // A Cluster Officer sees coverage of their own centres. With exactly one verified staff identity the officer filter also
  // applies; with several (one account, many directory records) coverage is by centre and no officer filter is sent.
  const officerIds = boot.status === 'ready' ? [...new Set(boot.value.assignments.map(a => a.officer_id))] : [];
  const ownOfficer = role === 'Cluster Officer' && officerIds.length === 1 ? officerIds[0]! : null;
  const officer = role === 'Cluster Officer' ? ownOfficer : (filters.officer || null);
  const key = JSON.stringify([year?.id, elapsedMonths, selected.map(c => c.id), officer]);
  const officerBlocked = role === 'Cluster Officer' && boot.status === 'ready' && officerIds.length === 0;

  useEffect(() => {
    if (boot.status !== 'ready' || !year) return;
    let live = true;
    setData({status: 'loading'});
    const ids = selected.map(c => c.id);
    Promise.all(elapsedMonths.map(async month => {
      const [summary, officers] = await Promise.all([service.summary(ids, month, officer), service.officers(ids, month, officer)]);
      return {month, summary, officers};
    })).then(monthly => { if (live) setData({status: 'ready', value: {
      summary: monthly.flatMap(item => item.summary.map(row => ({...row, month: item.month}))),
      officers: monthly.flatMap(item => item.officers), monthly,
    }}); })
      .catch(error => { if (live) setData({status: 'error', message: messageOf(error)}); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, key, refreshKey, boot.status]);

  const afterSave = useCallback(async (message: string) => { service.clear?.(); setRefreshKey(k => k + 1); setNotice(message); }, [service]);

  const rows = data.status === 'ready' ? data.value.summary : null;
  const observed = Boolean(rows?.some(r => num(r.recorded_count) > 0));
  const count = (shift: 'morning' | 'evening') => (rows && observed ? rows.reduce((n, r) => n + num(r[shift]), 0) : null);
  const morning = count('morning'), evening = count('evening');
  const actual = observed ? (filters.shift === 'Morning' ? morning : filters.shift === 'Evening' ? evening : (morning ?? 0) + (evening ?? 0)) : null;
  const achieved = rows && observed ? rows.filter(r => filters.shift === 'Morning' ? num(r.morning) >= r.target_morning : filters.shift === 'Evening' ? num(r.evening) >= r.target_evening : r.achieved).length : null;
  const historical = rows && observed ? rows.reduce((n, r) => n + num((filters.shift === 'Morning' ? r.historical_morning : filters.shift === 'Evening' ? r.historical_evening : r.historical_count) ?? 0), 0) : null;
  const basis = actual !== null && historical !== null ? t('visit.reportingBasis', {completed: formatCount(actual - historical), historical: formatCount(historical)}) : undefined;

  const officerChoices = useMemo(() => [...new Map((data.status === 'ready' ? data.value.officers : []).map(r => [r.officer_id, r.label])).entries()], [data]);
  const officerRows = useMemo(() => {
    const grouped = new Map<string, OfficerLine>();
    for (const row of data.status === 'ready' ? data.value.officers : []) {
      if (officer && row.officer_id !== officer) continue;
      const line = grouped.get(row.officer_id) ?? {id: row.officer_id, label: row.label, completed: 0, target: 0, records: 0};
      line.completed += filters.shift === 'Morning' ? num(row.morning) : filters.shift === 'Evening' ? num(row.evening) : num(row.morning) + num(row.evening);
      line.target += filters.shift ? 2 : 4;
      line.records += num(row.recorded_count);
      grouped.set(row.officer_id, line);
    }
    return [...grouped.values()];
  }, [data, officer, filters.shift]);
  const tableKey = JSON.stringify([key, filters.shift]);
  const logCentres = useMemo(() => writable.filter(c => selected.some(s => s.id === c.id)).map(c => c.id), [writable, selected]);
  const loadLog = useCallback(async (request: TableRequest) => {
    if (!year) return {rows: [], total: 0};
    const needle = request.query.trim().toLowerCase();
    const rows = (await Promise.all(elapsedMonths.map(month => service.log(logCentres, month)))).flat().filter(row => (!filters.shift || row.shift_code === filters.shift) && (!officer || row.officer_id === officer)).filter(row => !needle || `${nameOf.get(row.centre_id) ?? ''} ${row.shift_code} ${row.status} ${row.feedback} ${row.next_action}`.toLowerCase().includes(needle));
    const value = (row: VisitRow) => request.sort === 'centre' ? nameOf.get(row.centre_id) ?? row.centre_id : request.sort === 'shift' ? row.shift_code : request.sort === 'status' ? row.status : request.sort === 'feedback' ? row.feedback : request.sort === 'next' ? row.next_action : row.visit_date;
    rows.sort((a, b) => String(value(a)).localeCompare(String(value(b)), 'en', {numeric: true}) || a.id.localeCompare(b.id));
    if (request.reverse) rows.reverse();
    return {rows: rows.slice(request.offset, request.offset + request.limit), total: rows.length};
  }, [service, tableKey, logCentres, year, nameOf]);
  const logTable = useServerTable<VisitRow>({key: JSON.stringify([tableKey, logCentres]), load: loadLog, initialSort: 'date', initialReverse: true, refreshKey});

  const officerColumns = useMemo<Column<OfficerLine>[]>(() => [
    {id: 'label', header: t('visit.officer'), value: r => r.label},
    {id: 'completed', header: t('visit.completedVisits'), value: r => (r.records ? r.completed : null), numeric: true},
    {id: 'target', header: t('visit.periodTarget'), value: r => r.target, numeric: true},
  ], [t]);
  const coverageColumns = useMemo<Column<MonthlySummary>[]>(() => [
    {id: 'month', header: t('visit.month'), value: r => r.month, cell: r => monthLabel(r.month)},
    {id: 'centre', header: t('common.centre'), value: r => nameOf.get(r.centre_id) ?? r.centre_id},
    {id: 'morning', header: t('visit.morningCompleted'), value: r => (num(r.recorded_count) ? num(r.morning) : null), numeric: true},
    {id: 'evening', header: t('visit.eveningCompleted'), value: r => (num(r.recorded_count) ? num(r.evening) : null), numeric: true},
    {id: 'status', header: t('visit.standard'), value: r => (num(r.recorded_count) ? t((filters.shift === 'Morning' ? num(r.morning) >= r.target_morning : filters.shift === 'Evening' ? num(r.evening) >= r.target_evening : r.achieved) ? 'visit.targetAchieved' : 'visit.targetMissed') : t('visit.noVerified'))},
  ], [nameOf, t, filters.shift]);
  const conductorName = useMemo(() => new Map((boot.status === 'ready' ? boot.value.conductors : []).map(c => [c.user_id, c.label])), [boot]);
  const logColumns = useMemo<Column<VisitRow>[]>(() => [
    {id: 'date', header: t('common.date'), value: r => r.visit_date},
    {id: 'centre', header: t('common.centre'), value: r => nameOf.get(r.centre_id) ?? r.centre_id},
    {id: 'shift', header: t('common.shift'), value: r => r.shift_code},
    {id: 'status', header: t('common.status'), value: r => r.status},
    {id: 'feedback', header: t('visit.feedbackShort'), value: r => r.feedback, cell: r => r.feedback ? <details className="min-w-36 max-w-72 whitespace-normal break-words"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-brand-dark">{t('audit.details')}</summary><p>{r.feedback}</p></details> : t('common.notRecorded')},
    {id: 'conductor', header: t('visit.conductedBy'), sortable: false, value: r => conductorName.get(r.conducted_by ?? '') ?? t('common.unknown')},
    {id: 'next', header: t('visit.nextAction'), value: r => r.next_action, cell: r => r.next_action ? <details className="min-w-36 max-w-72 whitespace-normal break-words"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-brand-dark">{t('audit.details')}</summary><p>{r.next_action}</p></details> : t('common.notRecorded')},
    {id: 'action', exportable: false, header: t('common.action'), sortable: false, value: () => t('common.delete'), cell: r => <Button variant="ghost" size="sm" className="text-bad" onClick={() => { setDeleting({...r, request: crypto.randomUUID()}); setDeleteReason(''); setDeleteError(''); }}>{t('common.delete')}</Button>},
  ], [nameOf, conductorName, t]);

  if (boot.status !== 'ready') return <AsyncState state={boot.status === 'error' ? 'error' : 'loading'} errorMessage={boot.status === 'error' ? boot.message : undefined} onRetry={() => setBootAttempt(n => n + 1)} loadingLabel={t('visit.preparing')} rows={5} />;
  const canRecord = role !== 'Teacher' && boot.value.assignments.length > 0 && entryCentres.length > 0;
  const entryEnabled = boot.value.capabilities.writes?.visit_entry === true;
  const msg = data.status === 'error' ? data.message : undefined;
  const retry = () => { service.clear?.(); setRefreshKey(k => k + 1); };

  return (
    <div className="space-y-6">
      {officerBlocked ? <p role="alert" className="rounded-md bg-warn-soft p-4 text-sm text-warn">{t('visit.noAssignment')}</p> : null}
      <p role="status" aria-live="polite" className={notice ? 'rounded-md bg-ok-soft p-3 text-sm text-ok' : 'sr-only'}>{notice}</p>

      <FilterPanel label={t('visit.filters')} active={JSON.stringify(filters) !== JSON.stringify(INITIAL_FILTERS)} onClear={() => setFilters(INITIAL_FILTERS)}>
        {years && <AcademicYearFilter years={years.filter(item => item.starts_on <= today)} value={year?.id ?? ''} active={filters.year !== ''}
          onChange={value => setFilters(current => ({ ...current, year: value }))} />}
        {scope.length > 1 ? <CentreFilter label={t('common.centre')} value={filters.centre} options={scope} allLabel={english('common.allCentres')} onChange={value => setFilters(f => ({...f, centre: value}))} /> : null}
        <Select label={t('common.shift')} value={filters.shift} options={[['Morning', english('common.morning')], ['Evening', english('common.evening')]]} allLabel={english('common.bothShifts')} onChange={value => setFilters(f => ({...f, shift: value}))} />
        {role !== 'Cluster Officer' && officerChoices.length > 0 ? <Select label={t('visit.officer')} value={filters.officer} options={officerChoices.map(([id, label]) => [id, label])} allLabel={english('visit.allOfficers')} onChange={value => setFilters(f => ({...f, officer: value}))} /> : null}
      </FilterPanel>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Scorecard reference="5.1" label={t('visit.visitsCompleted')} value={data.status === 'ready' ? (actual === null ? null : formatCount(actual)) : null} hint={[yearLabel, basis].filter(Boolean).join(' · ')} state={data.status === 'ready' && actual === null ? 'unavailable' : cardState(data)} message={msg ?? t('visit.noneYear')} />
        <Scorecard reference="5.2" label={t('visit.morningVisits')} value={morning === null ? null : formatCount(morning)} state={data.status === 'ready' && morning === null ? 'unavailable' : cardState(data)} message={msg ?? t('visit.noneRecorded')} />
        <Scorecard reference="5.3" label={t('visit.eveningVisits')} value={evening === null ? null : formatCount(evening)} state={data.status === 'ready' && evening === null ? 'unavailable' : cardState(data)} message={msg ?? t('visit.noneRecorded')} />
        <Scorecard reference="5.4" label={t('visit.centreMonthsMeeting')} value={achieved === null ? null : formatCount(achieved)} hint={t(filters.shift ? 'visit.monthlyShiftTarget' : 'visit.monthlyBothTarget')} state={data.status === 'ready' && achieved === null ? 'unavailable' : cardState(data)} message={msg ?? t('visit.noneRecorded')} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      <ChartCard reference="5.5" title={t('visit.monthlyChart')} subtitle={yearLabel} state={data.status} errorMessage={msg} onRetry={retry}>
        <ColumnChart fillContainer diagonalLabels axis={t('visit.visitsCompleted')} description={t('visit.monthlyChart')} items={months.map(month => {
          const entries = data.status === 'ready' ? data.value.monthly.find(item => item.month === month)?.summary : undefined;
          const known = entries?.some(row => num(row.recorded_count) > 0);
          return {label: monthShort(month).replace(/^Sept$/, 'Sep'), value: known ? entries!.reduce((sum, row) => sum + (filters.shift === 'Morning' ? num(row.morning) : filters.shift === 'Evening' ? num(row.evening) : num(row.morning) + num(row.evening)), 0) : null};
        })} />
      </ChartCard>
      <ChartCard reference="5.6" title={t('visit.shiftChart')} subtitle={basis} state={data.status === 'ready' ? observed ? 'ready' : 'empty' : data.status} emptyMessage={t('visit.noneYear')} errorMessage={msg} onRetry={() => { service.clear?.(); setRefreshKey(k => k + 1); }}>
        <ColumnChart axis={t('visit.visitsCompleted')} description={t('visit.shiftChart')} items={[
          ...(!filters.shift || filters.shift === 'Morning' ? [{label: t('common.morning'), value: morning}] : []),
          ...(!filters.shift || filters.shift === 'Evening' ? [{label: t('common.evening'), value: evening}] : []),
        ]} />
      </ChartCard>
      </div>
      <p className="rounded-md bg-brand-soft p-3 text-sm">{t('visit.rule')}</p>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <DataTable<OfficerLine> reference="5.7" caption={t('visit.byOfficer')} columns={officerColumns} data={officerRows} getRowId={r => r.id} exportName={context.capabilities?.export === true ? `MASS-visits-by-officer-${yearLabel}` : undefined} state={data.status} errorMessage={msg} emptyMessage={t('visit.noAssignments')} onRetry={retry} />
        <DataTable<MonthlySummary> reference="5.8" caption={t('visit.coverage')} columns={coverageColumns} data={rows ?? []} getRowId={r => r.month + ':' + r.centre_id} exportName={context.capabilities?.export === true ? `MASS-visit-coverage-${yearLabel}` : undefined} state={data.status} errorMessage={msg} emptyMessage={t('assessment.noCentres')} onRetry={retry} />
      </div>




      {elapsedMonths.length > 0 && selected.length > 0 ? <HistoricalReports kind="visits" rpc={backend.rpc} centres={selected} month={elapsedMonths[0]!} months={elapsedMonths} shift={filters.shift || null} officer={officer} /> : null}
      {role !== 'Teacher' ? (
        <DataTable<VisitRow> reference="5.9" caption={t('visit.log')} columns={logColumns} data={logTable.rows} getRowId={r => r.id} exportName={context.capabilities?.export === true ? `MASS-visit-log-${yearLabel}` : undefined}
          state={logTable.result.status} server={logTable.server} errorMessage={logTable.error} emptyMessage={t('visit.noneYear')} onRetry={logTable.retry}
          headerActions={canRecord ? <Button size="sm" onClick={() => { setNotice(''); setRecording(true); }}>{t('visit.recordButton')}</Button> : null} />
      ) : null}

      {recording && entryCentres.length ? <VisitDialog service={service} assignments={boot.value.assignments} centres={entryCentres.map(c => ({id: c.id, label: c.label}))} initialCentre={entryCentres.some(c => c.id === filters.centre) ? filters.centre : entryCentres[0]!.id} initialShift={filters.shift} today={today} recordYear={entryYear} enabled={entryEnabled} onSaved={afterSave} onClose={() => setRecording(false)} /> : null}
      {deleting ? <Dialog open onOpenChange={open => { if (!open && !deleteBusy) setDeleting(null); }}><DialogContent role="alertdialog" aria-describedby="delete-visit-help" onInteractOutside={event => event.preventDefault()}><div><DialogTitle>{t('visit.deleteTitle')}</DialogTitle><DialogDescription id="delete-visit-help">{t('visit.deleteHelp', {date: deleting.visit_date, centre: nameOf.get(deleting.centre_id) ?? deleting.centre_id})}</DialogDescription></div><label className="flex flex-col gap-1 text-xs font-semibold text-muted">{t('visit.deleteReason')}<Input value={deleteReason} maxLength={300} disabled={deleteBusy} onChange={event => setDeleteReason(event.target.value)} /></label><p role="alert" className="min-h-5 text-sm text-bad">{deleteError}</p><div className="flex justify-end gap-2"><Button variant="outline" disabled={deleteBusy} onClick={() => setDeleting(null)}>{t('common.cancel')}</Button><Button className="bg-bad hover:bg-bad" disabled={deleteBusy || !deleteReason.trim() || !entryEnabled} onClick={() => { setDeleteBusy(true); service.deleteVisit(deleting.request, deleting.id, deleting.row_version, deleteReason).then(() => { setDeleting(null); setDeleteBusy(false); void afterSave(t('visit.deleteSuccess')); }).catch(error => { setDeleteError(messageOf(error)); setDeleteBusy(false); }); }}>{t(deleteBusy ? 'common.deleting' : 'common.delete')}</Button></div>{entryEnabled ? null : <p className="text-xs text-muted">{t('common.activationPending')}</p>}</DialogContent></Dialog> : null}
    </div>
  );
}
