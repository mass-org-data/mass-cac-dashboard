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
const cycle = (value: boolean | null) => value === null ? true : value === true ? false : null;
const visible = (stage: Stage, value: Outcome) =>
  stage === 'applied' || (value.applied === true && (stage === 'appeared' || value.appeared === true));
const normalized = (value: Outcome): Outcome => ({
  applied: value.applied,
  appeared: visible('appeared', value) ? value.appeared : null,
  passed: visible('passed', value) ? value.passed : null,
});
type Draft = {row: RosterRow; value: Outcome; request: string};
const isChanged = (draft: Draft) => stages.some(stage => draft.row[stage] !== normalized(draft.value)[stage]);
const clearsSaved = (draft: Draft) =>
  (['appeared', 'passed'] as const).some(stage => draft.row[stage] !== null && !visible(stage, draft.value));

export function MorarjiRoster({year, yearLabel, centres, trainingOnly, onTrainingChange, service, writable, enabled, exportAllowed, refreshKey, onSaved}: {
  year: string; yearLabel: string; centres: string[]; trainingOnly: boolean; onTrainingChange: (value: boolean) => void;
  service: MorarjiService; writable: ReadonlySet<string>; enabled: boolean; exportAllowed: boolean;
  refreshKey: number; onSaved: () => void;
}) {
  const {t} = useI18n();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [confirming, setConfirming] = useState<Draft>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<'conflict' | 'save'>();
  const inFlight = useRef(false);
  const load = useCallback((request: TableRequest) => service.page(year, centres, trainingOnly, request), [service, year, centres, trainingOnly]);
  const table = useServerTable({key: year, load, initialSort: 'student', refreshKey});
  const {server, busy, rows} = table;
  useEffect(() => {
    if (!busy && server && !rows.length && server.pageIndex>0) {
      server.onPageChange(Math.max(0, Math.ceil(server.total/PAGE_SIZE)-1));
    }
  }, [busy, rows.length, server]);

  function change(row: RosterRow, stage: Stage) {
    const request = crypto.randomUUID();
    setError(undefined);
    setDrafts(previous => {
      const draft = previous[row.id] ?? {row, value: row, request};
      const value = {...draft.value, [stage]: cycle(draft.value[stage])};
      return {...previous, [row.id]: {row: draft.row, value, request}};
    });
  }

  function forget(id: string) {
    setDrafts(previous => {
      const next = {...previous};
      delete next[id];
      return next;
    });
    setError(undefined);
  }

  async function save(draft: Draft, confirmClear: boolean) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError(undefined);
    try {
      await service.save(year, draft.row, normalized(draft.value), draft.request, confirmClear);
      forget(draft.row.id);
      setConfirming(undefined);
      onSaved();
    } catch (failure) {
      const conflict = typeof failure === 'object' && failure !== null && 'code' in failure && failure.code === 'PT409';
      if (conflict) {
        forget(draft.row.id);
        setConfirming(undefined);
        table.retry();
      }
      setError(conflict ? 'conflict' : 'save');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  const editable = (row: RosterRow) => enabled && row.editable && writable.has(row.centre);
  const displayName = (row: RosterRow) => row.name ?? row.student_id ?? t('common.nameMissing');
  const columns: Column<RosterRow>[] = [
    {id: 'student', header: t('common.student'), value: row => [row.name, row.student_id].filter(Boolean).join(' · ') || null,
      cell: row => <>{row.name ?? t('common.nameMissing')}{row.student_id && <span className="block text-xs text-muted">{row.student_id}</span>}</>},
    ...(centres.length>1 ? [{id: 'centre', header: t('common.centre'), value: (row: RosterRow) => row.centre_label}] : []),
    ...stages.map(stage => ({
      id: stage, header: t(stageLabel[stage]),
      value: (row: RosterRow) => visible(stage,row) ? t(valueLabel(row[stage])) : null,
      cell: (row: RosterRow) => {
        const value = drafts[row.id]?.value ?? row;
        if (!visible(stage,value)) return <span aria-hidden="true">—</span>;
        const label = t(valueLabel(value[stage]));
        if (!editable(row)) return label;
        return <Button size="sm" variant="outline" disabled={saving || busy} onClick={() => change(row,stage)}
          aria-label={t('morarji.cycleStatus', {stage: t(stageLabel[stage]), student: displayName(row), status: label})}>
          {label}
        </Button>;
      },
    })),
    {id: 'action', exportable: false, header: t('common.action'), value: () => null, sortable: false, searchable: false,
      cell: row => {
        const draft = drafts[row.id];
        if (!editable(row) || !draft || !isChanged(draft)) return null;
        return <div className="flex flex-wrap gap-1">
          <Button size="sm" disabled={busy || saving || (!row.membership && draft.value.applied!==true)}
            aria-label={t('morarji.saveStudent', {student: displayName(row)})}
            onClick={() => { setError(undefined); if (clearsSaved(draft)) setConfirming(draft); else void save(draft,false); }}>
            {t('morarji.save')}
          </Button>
          <Button size="sm" variant="ghost" disabled={saving} onClick={() => forget(row.id)}>{t('common.cancel')}</Button>
        </div>;
      }},
  ];
  return <div className="space-y-2">
    {error && !confirming && <p role="alert">{t(error === 'conflict' ? 'morarji.versionConflict' : 'morarji.saveFailed')}</p>}
    <DataTable reference="6.8" caption={t('morarji.roster')} columns={columns} data={rows} getRowId={row => row.id}
      state={table.result.status} errorMessage={table.error} emptyMessage={t(trainingOnly ? 'morarji.noTraining' : 'morarji.noRecords')}
      onRetry={table.retry} server={server} searchLabel={t('morarji.searchRoster')}
      exportName={exportAllowed ? `MASS-morarji-${yearLabel}` : undefined}
      headerActions={<label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
        <input className="size-5 accent-brand" type="checkbox" checked={trainingOnly} disabled={saving}
          onChange={event => onTrainingChange(event.currentTarget.checked)} />
        {t('morarji.trainingOnly')}
      </label>} />
    <Dialog open={Boolean(confirming)} onOpenChange={open => { if (!open && !saving) setConfirming(undefined); }}>
      {confirming && <DialogContent role="alertdialog" onInteractOutside={event => event.preventDefault()}>
        <DialogTitle>{t('morarji.clearTitle')}</DialogTitle>
        <DialogDescription>{t('morarji.clearHelp', {
          student: displayName(confirming.row),
          stages: (['appeared','passed'] as const).filter(stage => confirming.row[stage] !== null && !visible(stage,confirming.value))
            .map(stage => t(stageLabel[stage])).join(', '),
        })}</DialogDescription>
        {error && <p role="alert">{t('morarji.saveFailed')}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={() => setConfirming(undefined)}>{t('common.cancel')}</Button>
          <Button disabled={saving} onClick={() => void save(confirming,true)}>{t(saving ? 'common.saving' : 'morarji.clearAndSave')}</Button>
        </div>
      </DialogContent>}
    </Dialog>
  </div>;
}
