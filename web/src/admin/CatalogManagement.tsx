import {CentreNames} from './CentreNames';
import {useRef, useState, type FormEvent} from 'react';
import {DataTable, type Column} from '../components/DataTable';
import {Button} from '../components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '../components/ui/dialog';
import {Input} from '../components/ui/input';
import {useI18n} from '../i18n/I18n';
import {todayIst} from '../lib/dates';
import {
  AdministrationError, type AdministrationCall, type AdministrationCatalog, type AdministrationResult,
  type CatalogCentre, type CatalogDonor, type CatalogYear,
} from './contracts';

type Tab = 'centres' | 'donors' | 'years';
type Edit = {mode: 'name' | 'status' | 'year' | 'activateYear' | 'donorAssignment'; id: string; row?: CatalogCentre | CatalogDonor | CatalogYear};
const selectClass = 'min-h-11 rounded-md border border-line bg-white px-3';
const formatYear = (year: CatalogYear) => year.startsOn.slice(0, 4) + '–' + year.endsBefore.slice(0, 4);
const lastDate = (endsBefore: string) => new Date(Date.parse(endsBefore) - 86400000).toISOString().slice(0, 10);

export function CatalogManagement({tab, call, catalog, onSaved, refreshing = false}: {tab: Tab; call: AdministrationCall; catalog: AdministrationCatalog; refreshing?: boolean; onSaved: () => void}) {
  const {t} = useI18n();
  const [selectedYear, setSelectedYear] = useState('');
  const [edit, setEdit] = useState<Edit>();
  const [label, setLabel] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [centre, setCentre] = useState('');
  const [donor, setDonor] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'conflict' | 'invalid' | 'unavailable'>();
  const inFlight = useRef(false);

  const activeYear = catalog.years.find(item => item.status === 'Active');
  const year = catalog.years.find(item => item.id === selectedYear) ?? activeYear;
  const assignments = catalog.assignments.filter(item => item.year === year?.id);
  const assignmentByCentre = new Map(assignments.map(item => [item.centre, item]));
  const donorById = new Map(catalog.donors.map(item => [item.id, item]));
  const centreById = new Map(catalog.centres.map(item => [item.id, item]));
  const isActive = (item: {status: string}) => item.status === 'Active';
  const statusLabel = (item: {status: string}) => t(isActive(item) ? 'admin.active' : 'admin.inactive');
  const donorCentres = (item: CatalogDonor) => [...new Set(assignments.filter(a => a.donor === item.id && centreById.get(a.centre)?.status === 'Active').map(a => a.centre))].map(id => centreById.get(id)!).sort((a, b) => a.label.localeCompare(b.label, 'en', {numeric: true}));

  function open(mode: Edit['mode'], row?: Edit['row']) {
    setError(undefined);
    setLabel(row && 'label' in row ? row.label : '');
    setStartsOn('');
    const centreId = row && 'staff' in row ? row.id : '';
    setCentre(centreId);
    setDonor(assignmentByCentre.get(centreId)?.donor ?? '');
    setEdit({mode, row, id: crypto.randomUUID()});
  }

  const rowActions = (item: CatalogCentre | CatalogDonor) => <div className="flex items-start gap-2">
    <Button size="sm" variant="outline" onClick={() => open('name', item)}>{t('attendance.edit')}</Button>
    <details className="min-w-36"><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-brand-dark">{t('audit.moreActions')}</summary>
      <div className="flex flex-col gap-2 py-2">
        {'staff' in item && isActive(item) && year && <Button size="sm" variant="outline" onClick={() => open('donorAssignment', item)}>{t('admin.assignDonor')}</Button>}
        <div className="border-t border-line pt-2"><Button size="sm" className={isActive(item) ? 'border-bad text-bad' : ''} variant="outline" onClick={() => open('status', item)}>{t(isActive(item) ? 'admin.deactivateEntity' : 'admin.reactivateEntity')}</Button></div>
      </div>
    </details>
  </div>;
  const centreColumns: Column<CatalogCentre>[] = [
    {id: 'name', header: t('common.centre'), value: item => item.label, cell: item => <span className="block min-w-40 max-w-64 whitespace-normal break-words">{item.label}</span>},
    {id: 'status', header: t('admin.status'), value: statusLabel},
    {id: 'donor', header: t('overview.donor'), value: item => {
      const donorId = assignmentByCentre.get(item.id)?.donor;
      const assigned = donorId ? donorById.get(donorId) : undefined;
      return assigned ? isActive(assigned) ? assigned.label : `${assigned.label} (${statusLabel(assigned)})` : t('admin.noDonor');
    }},
    {id: 'staff', header: t('admin.assignedStaff'), value: item => item.staff.join(', '), cell: item => <div className="min-w-48 max-w-72 whitespace-normal break-words">{item.staff.join(', ')}</div>},
    {id: 'actions', header: t('common.action'), value: () => null, sortable: false, cell: rowActions},
  ];
  const donorColumns: Column<CatalogDonor>[] = [
    {id: 'name', header: t('overview.donor'), value: item => item.label, cell: item => <span className="block min-w-40 max-w-64 whitespace-normal break-words">{item.label}</span>},
    {id: 'status', header: t('admin.status'), value: statusLabel},
    {id: 'centres', header: t('admin.activeCentres'), value: item => donorCentres(item).length, numeric: true},
    {id: 'centreNames', header: t('admin.centreNames'), value: item => donorCentres(item).map(c => c.label).join('\n'), cell: item => <CentreNames centres={donorCentres(item)} />},
    {id: 'actions', header: t('common.action'), value: () => null, sortable: false, cell: rowActions},
  ];
  const yearColumns: Column<CatalogYear>[] = [
    {id: 'year', header: t('donor.academicYear'), value: formatYear},
    {id: 'starts', header: t('admin.yearStart'), value: item => item.startsOn},
    {id: 'ends', header: t('admin.yearEnd'), value: item => lastDate(item.endsBefore)},
    {id: 'status', header: t('admin.status'), value: statusLabel},
    {id: 'actions', header: t('common.action'), value: () => null, sortable: false, cell: item => item.status !== 'Active' && <Button variant="outline" onClick={() => open('activateYear', item)}>{t('admin.setActiveYear')}</Button>},
  ];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!edit || inFlight.current || refreshing) return;
    const row = edit.row;
    let input: Record<string, string | number>;
    if (edit.mode === 'year') input = {kind: 'year', version: 0, startsOn};
    else if (edit.mode === 'activateYear' && row && activeYear) {
      input = {kind: 'activateYear', version: row.version, target: row.id, activeYear: activeYear.id, activeVersion: activeYear.version};
    } else if (edit.mode === 'donorAssignment' && year && centre) {
      if (!catalog.centres.some(item => item.id === centre && isActive(item)) || (donor && !catalog.donors.some(item => item.id === donor && isActive(item)))) {
        setError('invalid');
        return;
      }
      input = {kind: 'donorAssignment', version: assignmentByCentre.get(centre)?.version ?? 0, target: centre, year: year.id, ...(donor ? {donor} : {})};
    } else if (edit.mode === 'name' || edit.mode === 'status') {
      const changingStatus = edit.mode === 'status';
      input = {kind: tab === 'centres' ? 'centre' : 'donor', version: row?.version ?? 0, ...(row ? {target: row.id} : {}),
        label: label.trim(), status: changingStatus ? (row?.status === 'Active' ? 'Inactive' : 'Active') : row?.status ?? 'Active'};
    } else return;
    inFlight.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const result = await call<AdministrationResult>({action: 'catalogWrite', id: edit.id, ...input});
      if (result.state !== 'complete') throw new Error('Catalog update unavailable');
      setEdit(undefined);
      onSaved();
    } catch (error) {
      const code = error instanceof AdministrationError ? error.code : '';
      setError(code === 'conflict' ? 'conflict' : ['invalid_request', 'assignments_conflict'].includes(code) ? 'invalid' : 'unavailable');
    } finally { inFlight.current = false; setBusy(false); }
  }

  const title = t(tab === 'centres' ? 'admin.centres' : tab === 'donors' ? 'admin.donors' : 'admin.years');
  const action = t(tab === 'centres' ? 'admin.addCentre' : tab === 'donors' ? 'admin.addDonor' : 'admin.addYear');
  const add = <Button onClick={() => open(tab === 'years' ? 'year' : 'name')}>{action}</Button>;
  return <fieldset disabled={refreshing} aria-busy={refreshing} className="min-w-0 space-y-4">
    {tab !== 'years' && <label className="grid max-w-xs gap-1 text-sm">{t('donor.academicYear')}
      <select className={selectClass} value={year?.id ?? ''} onChange={event => setSelectedYear(event.currentTarget.value)}>
        {catalog.years.map(item => <option key={item.id} value={item.id}>{formatYear(item)} · {statusLabel(item)}</option>)}
      </select>
    </label>}
    {tab === 'centres' && <DataTable caption={title} columns={centreColumns} data={catalog.centres} getRowId={item => item.id} headerActions={add} />}
    {tab === 'donors' && <DataTable caption={title} columns={donorColumns} data={catalog.donors} getRowId={item => item.id}
      headerActions={<>{add}{year && <Button variant="outline" onClick={() => open('donorAssignment')}>{t('admin.assignDonor')}</Button>}</>} />}
    {tab === 'years' && <>
      <p className="text-sm text-muted">{t('admin.yearRules')}</p>
      <DataTable caption={title} columns={yearColumns} data={catalog.years} getRowId={item => item.id} headerActions={add} />
    </>}
    <Dialog open={Boolean(edit)} onOpenChange={open => { if (!open && !busy) setEdit(undefined); }}>
      {edit && <DialogContent>
        <DialogTitle>{t(edit.mode === 'donorAssignment' ? 'admin.assignDonor' : edit.mode === 'activateYear' ? 'admin.setActiveYear' : edit.mode === 'status' ? 'admin.confirm' : edit.row ? 'attendance.edit' : tab === 'centres' ? 'admin.addCentre' : tab === 'donors' ? 'admin.addDonor' : 'admin.addYear')}</DialogTitle>
        <DialogDescription>{t(edit.mode === 'status' && tab === 'centres' && edit.row?.status === 'Active' ? 'admin.centreDeactivationHelp'
          : edit.mode === 'activateYear' ? 'admin.yearRules'
          : edit.mode === 'donorAssignment' ? 'admin.donorAssignmentHelp' : 'admin.catalogHelp')}</DialogDescription>
        <form onSubmit={submit} className="grid gap-3">
          {edit.mode === 'name' && <label className="grid gap-1 text-sm">{t(tab === 'centres' ? 'common.centre' : 'overview.donor')}
            <Input required value={label} maxLength={tab === 'centres' ? 120 : 160} disabled={busy} onChange={event => setLabel(event.currentTarget.value)} />
          </label>}
          {edit.mode === 'year' && <label className="grid gap-1 text-sm">{t('admin.yearStart')}
            <Input type="date" min={todayIst()} required value={startsOn} disabled={busy} onChange={event => setStartsOn(event.currentTarget.value)} />
          </label>}
          {edit.mode === 'donorAssignment' && <>
            <p>{year && formatYear(year)}</p>
            <label className="grid gap-1 text-sm">{t('common.centre')}
              <select className={selectClass} required value={centre} disabled={busy} onChange={event => {
                setCentre(event.currentTarget.value); setDonor(assignmentByCentre.get(event.currentTarget.value)?.donor ?? '');
              }}>
                <option value="">{t('admin.chooseCentre')}</option>
                {catalog.centres.filter(isActive).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">{t('overview.donor')}
              <select className={selectClass} value={donor} disabled={busy || !centre} onChange={event => setDonor(event.currentTarget.value)}>
                <option value="">{t('admin.noDonor')}</option>
                {catalog.donors.filter(item => item.id === donor || isActive(item)).map(item => <option key={item.id} value={item.id} disabled={!isActive(item)}>{item.label} · {statusLabel(item)}</option>)}
              </select>
            </label>
          </>}
          {edit.mode === 'status' && <p>{label} · {t(edit.row?.status === 'Active' ? 'admin.inactive' : 'admin.active')}</p>}
          {edit.mode === 'activateYear' && edit.row && 'startsOn' in edit.row && <p>{formatYear(edit.row)}</p>}
          {error && <p role="alert">{t(error === 'conflict' ? 'admin.conflict' : error === 'invalid' ? 'admin.invalid' : 'admin.unavailable')}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || error === 'conflict' || (edit.mode === 'name' && !label.trim()) || (edit.mode === 'year' && !startsOn.endsWith('-04-01')) || (edit.mode === 'donorAssignment' && (!centre || donor === (assignmentByCentre.get(centre)?.donor ?? '')))}>{t(busy ? 'admin.working' : 'admin.confirm')}</Button>
            <Button type="button" disabled={busy} variant="outline" onClick={() => { setEdit(undefined); if (error === 'conflict') onSaved(); }}>{t('admin.cancel')}</Button>
          </div>
        </form>
      </DialogContent>}
    </Dialog>
  </fieldset>;
}
