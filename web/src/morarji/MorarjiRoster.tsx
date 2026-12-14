import {useCallback, useEffect, useRef, useState} from 'react';
import {DataTable, PAGE_SIZE, type Column} from '../components/DataTable';
import {Button} from '../components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '../components/ui/dialog';
import {useServerTable} from '../tables/useServerTable';
import type {TableRequest} from '../tables/service';
import {useI18n} from '../i18n/I18n';
import type {MorarjiService, Outcome, RosterRow} from './service';

const stages = ['applied', 'appeared', 'passed'] as const;
type Stage = typeof stages[number];
const stageLabel = {applied: 'morarji.appliedStatus', appeared: 'morarji.appearedStatus', passed: 'morarji.passed'} as const;
const valueLabel = (value: boolean | null) => value === null ? 'common.notRecorded' : value ? 'common.yes' : 'common.no';
const tone = (value: boolean | null) => value === null ? 'bg-paper text-muted' : value ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad';
const visible = (stage: Stage, value: Outcome) =>
  stage === 'applied' || (value.applied === true && (stage === 'appeared' || value.appeared === true));
const normalized = (value: Outcome): Outcome => ({
  applied: value.applied,
  appeared: visible('appeared', value) ? value.appeared : null,
  passed: visible('passed', value) ? value.passed : null,
});
type Draft = {row: RosterRow; value: Outcome; request: string; adding: boolean};
const displayName = (row: RosterRow) => row.name ?? row.student_id;

export function MorarjiRoster({year, yearLabel, centres, trainingOnly, onTrainingChange, service, writable, enabled, exportAllowed, refreshKey, onSaved}: {
  year: string; yearLabel: string; centres: string[]; trainingOnly: boolean; onTrainingChange: (value: boolean) => void;
  service: MorarjiService; writable: ReadonlySet<string>; enabled: boolean; exportAllowed: boolean;
  refreshKey: number; onSaved: () => void;
}) {
  const {t} = useI18n();
  const [finding, setFinding] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [confirmClear, setConfirmClear] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<'conflict' | 'save'>();
  const inFlight = useRef(false);
  const load = useCallback((request: TableRequest) => service.page(year, centres, trainingOnly, request), [service, year, centres, trainingOnly]);
  const table = useServerTable({key: year, load, initialSort: 'student', refreshKey});
  const {server, busy, rows} = table;
  useEffect(() => {
    if (!busy && server && !rows.length && server.pageIndex > 0) server.onPageChange(Math.max(0, Math.ceil(server.total / PAGE_SIZE) - 1));
  }, [busy, rows.length, server]);

  const editable = (row: RosterRow) => enabled && row.editable && writable.has(row.centre);
  const open = (row: RosterRow, adding: boolean) => {
    setError(undefined);
    setFinding(false);
    setConfirmClear(false);
    setDraft({row, value: adding ? {applied: true, appeared: null, passed: null} : row, request: crypto.randomUUID(), adding});
  };

  const clearedStages = draft ? (['appeared', 'passed'] as const).filter(stage => draft.row[stage] !== null && !visible(stage, draft.value)) : [];
  const changed = draft && stages.some(stage => draft.row[stage] !== normalized(draft.value)[stage]);

  const closeDraft = () => {
    if (saving) return;
    if (changed && !window.confirm(t('audit.discard'))) return;
    setDraft(undefined);
  };

  async function save() {
    if (!draft || inFlight.current) return;
    if (clearedStages.length && !confirmClear) { setConfirmClear(true); return; }
    inFlight.current = true;
    setSaving(true);
    setError(undefined);
    try {
      await service.save(year, draft.row, normalized(draft.value), draft.request, confirmClear);
      setDraft(undefined);
      table.retry();
      onSaved();
    } catch (failure) {
      const conflict = typeof failure === 'object' && failure !== null && 'code' in failure && failure.code === 'PT409';
      if (conflict) { setDraft(undefined); table.retry(); }
      setError(conflict ? 'conflict' : 'save');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  const columns: Column<RosterRow>[] = [
    {id: 'student', header: t('common.student'), value: row => displayName(row),
      cell: row => <>{row.name ?? t('common.nameMissing')}{row.student_id && <span className="block text-xs text-muted">{row.student_id}</span>}</>},
    ...(centres.length > 1 ? [{id: 'centre', header: t('common.centre'), value: (row: RosterRow) => row.centre_label}] : []),
    ...stages.map(stage => ({
      id: stage, header: t(stageLabel[stage]),
      value: (row: RosterRow) => visible(stage, row) ? t(valueLabel(row[stage])) : null,
      cell: (row: RosterRow) => visible(stage, row)
        ? <span className={'inline-block rounded-full px-2 py-1 text-xs font-semibold ' + tone(row[stage])}>{t(valueLabel(row[stage]))}</span>
        : <span aria-hidden="true">—</span>,
    })),
    {id: 'action', exportable: false, header: t('common.action'), value: () => null, sortable: false, searchable: false,
      cell: row => editable(row) && row.membership ? <Button variant="outline" size="sm" disabled={busy} onClick={() => open(row, false)}>{t('attendance.edit')}</Button> : <span className="text-xs text-muted">{t('audit.readOnly')}</span>},
  ];

  return <div className="space-y-2">
    {error && !draft && <p role="alert">{t(error === 'conflict' ? 'morarji.versionConflict' : 'morarji.saveFailed')}</p>}
    <DataTable reference="6.8" caption={t('morarji.roster')} columns={columns} data={rows} getRowId={row => row.id}
      state={table.result.status} errorMessage={table.error} emptyMessage={t(trainingOnly ? 'morarji.noTraining' : 'morarji.noRecords')}
      onRetry={table.retry} server={server} searchLabel={t('morarji.searchRoster')} exportName={exportAllowed ? 'MASS-morarji-' + yearLabel : undefined}
      headerActions={<div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
          <input className="size-5 accent-brand" type="checkbox" checked={trainingOnly} onChange={event => onTrainingChange(event.currentTarget.checked)} />
          {t('morarji.trainingOnly')}
        </label>
        {enabled && centres.some(centre => writable.has(centre)) && <Button size="sm" onClick={() => setFinding(true)}>{t('morarji.addStudent')}</Button>}
      </div>} />
    <Dialog open={finding} onOpenChange={setFinding}>
      {finding && <DialogContent>
        <DialogTitle>{t('morarji.addStudent')}</DialogTitle>
        <DialogDescription>{t('morarji.addStudentHelp')}</DialogDescription>
        <EligibleStudents year={year} centres={centres.filter(centre => writable.has(centre))} service={service}
          choose={row => open(row, true)} />
      </DialogContent>}
    </Dialog>
    <Dialog open={Boolean(draft)} onOpenChange={open => { if (!open) closeDraft(); }}>
      {draft && <DialogContent role={confirmClear ? 'alertdialog' : 'dialog'} onInteractOutside={event => event.preventDefault()} onEscapeKeyDown={event => { if (saving) event.preventDefault(); }}>
        <DialogTitle>{t(confirmClear ? 'morarji.clearTitle' : draft.adding ? 'morarji.addStudent' : 'morarji.editOutcome')}</DialogTitle>
        <DialogDescription>{confirmClear ? t('morarji.clearHelp', {
          student: displayName(draft.row) ?? t('common.nameMissing'),
          stages: clearedStages.map(stage => t(stageLabel[stage])).join(', '),
        }) : ([displayName(draft.row) ?? t('common.nameMissing'), draft.row.centre_label, yearLabel].join(' · '))}</DialogDescription>
        {!confirmClear && !draft.adding && stages.filter(stage => visible(stage, draft.value)).map(stage => (
          <label key={stage} className="grid gap-1 text-sm">
            {t(stageLabel[stage])}
            <select className="min-h-11 rounded-md border border-line bg-white p-2" disabled={saving} value={String(draft.value[stage])}
              onChange={event => {
                const selection = event.currentTarget.value;
                const value = selection === 'null' ? null : selection === 'true';
                setDraft({...draft, value: {...draft.value, [stage]: value}, request: crypto.randomUUID()});
              }}>
              {[null, true, false].map(option => <option key={String(option)} value={String(option)}>{t(valueLabel(option))}</option>)}
            </select>
          </label>
        ))}
        {error && <p role="alert">{t('morarji.saveFailed')}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={() => confirmClear ? setConfirmClear(false) : closeDraft()}>{t('common.cancel')}</Button>
          <Button disabled={saving || !changed} onClick={() => void save()}>
            {t(saving ? 'common.saving' : confirmClear ? 'morarji.clearAndSave' : draft.adding ? 'morarji.recordApplied' : 'morarji.save')}
          </Button>
        </div>
      </DialogContent>}
    </Dialog>
  </div>;
}

function EligibleStudents({year, centres, service, choose}: {year: string; centres: string[]; service: MorarjiService; choose: (row: RosterRow) => void}) {
  const {t} = useI18n();
  const key = centres.join(',');
  const load = useCallback((request: TableRequest) => service.page(year, centres, false, request), [service, year, key]);
  const table = useServerTable({key, load, initialSort: 'student'});
  const columns: Column<RosterRow>[] = [
    {id: 'student', header: t('common.student'), value: row => displayName(row), cell: row => <>{displayName(row) ?? t('common.nameMissing')}{row.name && row.student_id && <span className="block text-xs text-muted">{row.student_id}</span>}</>},
    {id: 'centre', header: t('common.centre'), value: row => row.centre_label},
    {id: 'action', header: t('common.action'), value: () => null, sortable: false,
      cell: row => row.editable && !row.membership ? <Button variant="outline" size="sm" onClick={() => choose(row)}>{t('morarji.selectStudent')}</Button> : <span className="text-xs text-muted">{t(row.membership ? 'audit.alreadyAdded' : 'audit.readOnly')}</span>},
  ];
  return <DataTable caption={t('morarji.gradeFiveStudents')} columns={columns} data={table.rows} getRowId={r => r.id}
    state={table.result.status} errorMessage={table.error} server={table.server} onRetry={table.retry} searchLabel={t('morarji.searchRoster')} />;
}
