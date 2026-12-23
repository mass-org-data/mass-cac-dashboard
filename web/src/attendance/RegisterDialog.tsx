import {useCallback, useEffect, useRef, useState} from 'react';
import {Button} from '../components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '../components/ui/dialog';
import {Input} from '../components/ui/input';
import {AsyncState} from '../components/AsyncState';
import {ACTIVITY_SUBTYPES, applyRead, buildSave, canSubmit, initialEditor, isDirty, isStudentSession, markedCount, unmarked, sessionChanged, validate, type ActivitySubtype, type Code, type EditorState, type SessionType} from './editor';
import type {AttendanceService, RegisterCapabilities} from './service';
import {isInRecordYear, lastYearDay, type RecordYear} from '../lib/dates';
import {cn} from '../lib/utils';
import {useI18n} from '../i18n/I18n';
import {english} from '../components/FilterPanel';
import {CentreCombobox} from '../components/CentreCombobox';

export interface Selection {centre: string; shift: string; date: string; sessionType?: SessionType; activitySubtype?: ActivitySubtype}
interface Props {
  teacher?: boolean;
  service: AttendanceService;
  capabilities: RegisterCapabilities;
  centres: Array<{id: string; label: string}>;
  initial: Selection;
  today: string;
  recordYear?: RecordYear;
  /** Called after a successful save; may reject when the refresh fails (the save itself stays done). */
  onSaved: (message: string) => Promise<void> | void;
  onClose: () => void;
  confirm?: (message: string) => boolean;
}

const messageOf = (error: unknown) => (error instanceof Error && error.message ? error.message : 'The request could not be completed.');

export function RegisterDialog({teacher = false, service, capabilities, centres, initial, today, recordYear, onSaved, onClose, confirm = message => window.confirm(message)}: Props) {
  const {t} = useI18n();
  const [state, setState] = useState<EditorState>(() => initialEditor(initial));
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'saving' | 'committed'>('loading');
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const sequence = useRef(0);
  const dirty = isDirty(state, capabilities);

  const load = useCallback((centre: string, shift: string, date: string, sessionType: SessionType, activitySubtype: ActivitySubtype) => {
    const run = ++sequence.current;
    setStatus('loading'); setLoadError('');
    const subtype = sessionType === 'Activity Day' ? activitySubtype : null;
    const request = sessionType === 'Important Day' ? service.readImportantDay(centre, date) : !isStudentSession(sessionType) ? service.readRegister(centre, shift, date)
      : shift === 'Both shifts' ? service.readCombinedStudentSession(centre, date, sessionType, subtype)
        : service.readStudentSession(centre, shift, date, sessionType, subtype);
    request.then(read => {
      if (run !== sequence.current) return;
      setState(previous => applyRead({...previous, centre, shift: sessionType === 'Important Day' ? 'Both shifts' : shift, date}, read));
      setStatus('ready');
    }).catch(error => { if (run === sequence.current) { setLoadError(messageOf(error)); setStatus('error'); } });
  }, [service]);

  useEffect(() => { load(initial.centre, initial.shift, initial.date, initial.sessionType ?? 'Classroom', initial.activitySubtype ?? ACTIVITY_SUBTYPES[0]); }, [load, initial.centre, initial.shift, initial.date, initial.sessionType, initial.activitySubtype]);

  const changeContext = (field: 'centre' | 'shift' | 'date', value: string) => {
    if (dirty && !confirm('Discard unsaved attendance changes and change the selection?')) return;
    setFormError('');
    const next = {...state, [field]: value};
    setState({...next, loaded: false, saved: {}, draft: {}, savedRecords: {}, roster: [], deleting: false});
    load(next.centre, next.shift, next.date, next.sessionType, next.activitySubtype);
  };

  const changeSession = (sessionType: SessionType, activitySubtype: ActivitySubtype = state.activitySubtype) => {
    const combined = state.shift === 'Both shifts';
    if (combined && state.recorded > 0) return;
    if (state.recorded > 0 && sessionType !== 'Important Day' && state.sessionType !== 'Important Day' && sessionType !== 'Holiday' && (initial.sessionType || !capabilities.combined_student_sessions)) {
      setFormError('');
      setState(previous => ({...previous, sessionType, activitySubtype, deleting: false, confirmDelete: false}));
      return;
    }
    if (dirty && !confirm('Discard unsaved attendance changes and change the session type?')) return;
    setFormError('');
    const shift = (sessionType === 'Important Day' || (isStudentSession(sessionType) && capabilities.combined_student_sessions)) ? 'Both shifts' : combined ? 'Morning' : state.shift;
    setState(previous => ({...previous, shift, sessionType, activitySubtype, loaded: false, saved: {}, draft: {}, savedRecords: {}, roster: [], deleting: false}));
    if (sessionType === 'Holiday') {
      setState(previous => ({...previous, sessionType, activitySubtype, loaded: true, saved: {}, draft: {}, savedRecords: {}, roster: [], recorded: 0, token: '', deleting: false}));
      setStatus('ready');
    } else load(state.centre, shift, state.date, sessionType, activitySubtype);
  };

  const requestClose = () => {
    if (status === 'saving') return;
    if (dirty && status !== 'committed' && !confirm('Discard unsaved attendance changes?')) return;
    onClose();
  };

  const mark = (id: string, code: Code) => setState(s => ({...s, draft: {...s.draft, [id]: code}}));
  const clear = (id: string) => setState(s => { const draft = {...s.draft}; delete draft[id]; return {...s, draft}; });
  const existingOnly = !isInRecordYear(state.date, recordYear);
  const markAll = (code: Code) => setState(s => ({
    ...s, draft: Object.fromEntries(s.roster.filter(student => !existingOnly || Object.hasOwn(s.saved, student.id)).map(student => [student.id, code])),
  }));

  const submit = async () => {
    if (status === 'saving' || status === 'committed') return;
    if (!state.recorded && !isInRecordYear(state.date, recordYear)) { setFormError(t('admin.activeRecordYear')); return; }
    const problem = validate(state, capabilities);
    if (problem) { setFormError(problem); return; }
    setFormError(''); setStatus('saving');
    const plan = buildSave(state, capabilities);
    try {
      if (plan.kind === 'importantDay') await service.saveImportantDay(plan.args);
      else if (plan.kind === 'holiday') await service.saveHoliday(plan.args);
      else if (plan.kind === 'delete') await service.deleteRegister(plan.args);
      else if (plan.kind === 'studentSession') await service.saveStudentSession(plan.args);
      else if (plan.kind === 'combinedStudentSession') await service.saveCombinedStudentSession(plan.args);
      else if (plan.kind === 'conversion') await service.convertSession(plan.args);
      else await service.saveClassroom(plan.args);
    } catch (error) {
      // The same request id is kept, so retrying the same save cannot create a duplicate.
      setFormError(messageOf(error)); setStatus('ready'); return;
    }
    setStatus('committed');
    const message = plan.kind === 'holiday' ? 'Holiday saved.' : plan.kind === 'delete' ? 'Attendance deleted. History retained.' : plan.kind === 'conversion' ? 'Attendance session type updated.' : isStudentSession(state.sessionType) ? 'Student session attendance saved.' : 'Attendance saved and charts refreshed.';
    try { await onSaved(message); }
    catch { setFormError('Attendance was saved, but refreshed data could not be loaded. Reload this page; do not submit again.'); return; }
    onClose();
  };

  const single = centres.length === 1;
  const holiday = state.sessionType === 'Holiday';
  const important = state.sessionType === 'Important Day';
  const studentSession = isStudentSession(state.sessionType);
  const combined = state.shift === 'Both shifts' && studentSession;
  const sessionLocked = state.recorded > 0 && (combined || important || !capabilities.session_conversion);
  const busy = status === 'loading' || status === 'saving';
  const cancelDelete = () => {
    setFormError('');
    setState(s => ({...s, deleting: false, confirmDelete: false}));
  };

  return (
    <Dialog open onOpenChange={open => { if (!open) requestClose(); }}>
      <DialogContent className="overflow-hidden" aria-describedby="register-help" onInteractOutside={event => event.preventDefault()}>
        <div>
          <DialogTitle>{t(state.recorded ? 'register.edit' : 'register.add')}</DialogTitle>
          <DialogDescription id="register-help">{t('register.help')}</DialogDescription>
        </div>

        <p className="shrink-0 rounded-md bg-brand-soft p-2 text-sm font-semibold">{[centres.find(c => c.id === state.centre)?.label, t(state.sessionType === 'Classroom' ? 'register.classroom' : state.sessionType === 'Holiday' ? 'register.holiday' : state.sessionType === 'Monthly Meeting' ? 'register.monthlyMeeting' : state.sessionType === 'Important Day' ? 'register.importantDay' : 'register.activityDay'), state.shift === 'Both shifts' ? t('common.bothShifts') : state.shift, state.date].join(' · ')}</p>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        <div className="grid grid-cols-2 items-start gap-3">
          <label className="col-span-2 flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted sm:col-span-1">{t('register.sessionType')}
            <select value={state.sessionType} disabled={busy || sessionLocked} onChange={event => changeSession(event.target.value as SessionType)} className="min-h-11 min-w-0 w-full rounded-md border border-line bg-white px-2 text-sm font-normal text-ink">
              <option value="Classroom">{t('register.classroom')}</option>
              <option value="Holiday" disabled={!capabilities.session_entry || state.recorded > 0}>{t('register.holiday')}</option>
              <option value="Monthly Meeting" disabled={!capabilities.student_sessions}>{t('register.monthlyMeeting')}</option>
              {capabilities.important_day ? <option value="Important Day">{t('register.importantDay')}</option> : null}
              <option value="Activity Day" disabled={!capabilities.student_sessions}>{t('register.activityDay')}</option>
            </select>
          </label>
          {important ? <label className="col-span-2 flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted sm:col-span-1">{t('register.celebrationName')}<Input maxLength={120} required value={state.celebrationName} disabled={busy} onChange={event => setState(s => ({...s, celebrationName: event.target.value}))} /></label> : null}
          {state.sessionType === 'Activity Day' ? <label className="col-span-2 flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted sm:col-span-1">{t('register.activityType')}
            <select value={state.activitySubtype} disabled={busy || sessionLocked} onChange={event => changeSession('Activity Day', event.target.value as ActivitySubtype)} className="min-h-11 min-w-0 w-full rounded-md border border-line bg-white px-2 text-sm font-normal text-ink">
              {ACTIVITY_SUBTYPES.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label> : null}
          {teacher ? <div className="col-span-2 min-w-0 text-sm sm:col-span-1"><span className="block text-xs font-semibold text-muted">{t('common.centre')}</span><p className="py-3 font-semibold">{centres.find(c => c.id === state.centre)?.label}</p></div> : <CentreCombobox inlineOptions className="col-span-2 sm:col-span-1" label={t('common.centre')} value={state.centre} options={centres} disabled={busy || single} onChange={value => changeContext('centre', value)} />}
          <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">{t('common.shift')}
            <select value={state.shift} disabled={busy || important} onChange={event => changeContext('shift', event.target.value)} className="min-h-11 min-w-0 w-full rounded-md border border-line bg-white px-2 text-sm font-normal text-ink">
              {studentSession && (capabilities.combined_student_sessions || important) && !sessionChanged(state) ? <option value="Both shifts">{t('common.bothShifts')}</option> : null}
              <option value="Morning">{english('common.morning')}</option><option value="Evening">{english('common.evening')}</option>
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">{t('common.date')}
            <Input className="min-w-0 max-w-full px-1 sm:px-3" type="date" value={state.date} min={recordYear && !state.recorded ? recordYear.starts_on : undefined} max={recordYear && !state.recorded ? [today, lastYearDay(recordYear)].sort()[0] : today} disabled={busy} required onChange={event => event.target.value && changeContext('date', event.target.value)} />
          </label>
        </div>

        {state.recorded > 0 && !holiday ? <p role="note" className="rounded-md bg-brand-soft p-3 text-sm">{t('register.savedRecord', {count: state.recorded})}</p> : null}

        {existingOnly && state.recorded > 0 && <p role="note" className="text-sm text-muted">{t('admin.existingRecordsOnly')}</p>}
        {holiday ? (
          <p role="note" className="rounded-md bg-warn-soft p-3 text-sm text-warn">{t('register.holidayHelp')}</p>
        ) : (
          <AsyncState state={status === 'loading' ? 'loading' : status === 'error' ? 'error' : 'ready'} loadingLabel={t('register.loadingStudents')} errorMessage={loadError} onRetry={() => load(state.centre, state.shift, state.date, state.sessionType, state.activitySubtype)} rows={4}>
            {state.roster.length === 0 ? <p role="note" className="rounded-md bg-brand-soft p-3 text-sm">{t('register.noStudents')}</p> : (
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p role="status" aria-live="polite" className="text-sm">{t('register.rosterStatus', {students: state.roster.length, marked: markedCount(state), state: t(dirty ? 'register.unsaved' : 'register.savedLoaded')})}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => markAll('P')}>{t('register.markPresent')}</Button>
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => markAll('A')}>{t('register.markAbsent')}</Button>
                  </div>
                </div>
                <div className="max-h-[40vh] overflow-auto rounded-md border border-line">
                  <table aria-label={t('register.studentsToMark')} className="w-full border-collapse text-sm">
                    <thead><tr><th scope="col" className="sticky top-0 bg-brand-soft px-2 py-2 text-left sm:px-3">{t('common.student')}</th><th scope="col" className="sticky top-0 bg-brand-soft px-2 py-2 text-left sm:px-3">{t('common.grade')}</th>{combined ? <th scope="col" className="sticky top-0 bg-brand-soft px-2 py-2 text-left sm:px-3">{t('common.shift')}</th> : null}<th scope="col" className="sticky top-0 bg-brand-soft px-2 py-2 text-left sm:px-3">{t('register.attendance')}</th></tr></thead>
                    <tbody>
                      {state.roster.map(student => (
                        <tr key={student.id} className="odd:bg-white even:bg-paper">
                          <td className="border-b border-line px-2 py-1 sm:px-3">{student.name || t('common.nameMissing')}</td>
                          <td className="border-b border-line px-2 py-1 sm:px-3">{student.grade}</td>
                          {combined ? <td className="border-b border-line px-2 py-1 sm:px-3">{t(student.shift === 'Morning' ? 'common.morning' : 'common.evening')}</td> : null}
                          <td className="border-b border-line px-2 py-1 sm:px-3">
                            <div className="flex min-w-24 flex-wrap items-center gap-2" role="group" aria-label={t('register.attendanceFor', {student: student.name || t('common.student')})}>
                              {(['P', 'A'] as Code[]).map(code => (
                                <button key={code} type="button" disabled={busy || (existingOnly && !Object.hasOwn(state.saved, student.id))} aria-pressed={state.draft[student.id] === code} aria-label={`${t(code === 'P' ? 'register.present' : 'register.absent')}: ${student.name || t('common.student')}`} onClick={() => mark(student.id, code)}
                                  className={cn('min-h-11 min-w-11 rounded-md border px-3 font-semibold', code === 'P' ? 'border-ok bg-ok-soft text-ok' : 'border-bad bg-bad-soft text-bad', state.draft[student.id] === code && (code === 'P' ? 'bg-ok text-white' : 'bg-bad text-white'))}>{code}</button>
                              ))}
                              {state.draft[student.id] ? <button type="button" disabled={busy} onClick={() => clear(student.id)} className="min-h-11 px-2 text-xs font-semibold text-muted underline" aria-label={t('register.clearMark', {student: student.name || t('common.student')})}>{t('register.clear')}</button> : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </AsyncState>
        )}

        {important ? <p role="note" className="text-sm text-muted">{t('register.importantHelp')}</p> : <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">{t('common.notes')}
          <textarea value={state.notes} disabled={busy} onChange={event => setState(s => ({...s, notes: event.target.value}))} rows={2} className="rounded-md border border-line bg-white px-3 py-2 text-sm font-normal text-ink" />
        </label>}

        {state.recorded > 0 && !holiday ? (
          <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">{t('register.reasonCorrection')}
            <Input value={state.reason} disabled={busy} onChange={event => setState(s => ({...s, reason: event.target.value}))} placeholder={sessionChanged(state) ? t('register.reasonSessionChangePlaceholder') : t('register.reasonCorrectionPlaceholder')} />
          </label>
        ) : null}

        </div>
        {!busy && !canSubmit(state) ? <p aria-live="polite" className="text-sm text-muted">{!holiday && !important && unmarked(state).length ? t('audit.remaining', {count: unmarked(state).length}) : validate(state, capabilities)}</p> : null}
        <p role="alert" aria-live="polite" className="min-h-5 text-sm text-bad">{state.deleting ? '' : formError}</p>
        <div className="flex flex-wrap justify-end gap-2">
          {state.recorded > 0 && !holiday && (!studentSession || important) ? <Button variant="outline" className="mr-auto border-bad text-bad" disabled={busy} onClick={() => { setFormError(''); setState(s => ({...s, deleting: true, confirmDelete: false})); }}>{t('common.delete')}</Button> : null}
          <Button variant="outline" onClick={requestClose} disabled={status === 'saving'}>{t('common.cancel')}</Button>
          <Button onClick={() => void submit()} disabled={!canSubmit({...state, deleting: false, confirmDelete: false}) || busy || status === 'committed'}>
            {t(status === 'saving' ? 'common.saving' : holiday ? 'register.saveHoliday' : studentSession ? 'register.saveSession' : 'register.saveAttendance')}
          </Button>
        </div>
      </DialogContent>

      <Dialog open={state.deleting} onOpenChange={open => { if (!open && status !== 'saving') cancelDelete(); }}>
        <DialogContent role="alertdialog" className="z-[70] max-w-lg" overlayClassName="z-[60]" aria-describedby="delete-register-description" onInteractOutside={event => event.preventDefault()}>
          <div>
            <DialogTitle>{t('register.deleteTitle')}</DialogTitle>
            <DialogDescription id="delete-register-description">{t('register.deleteHelp', {count: state.recorded})}</DialogDescription>
          </div>
          <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">{t('register.reasonDeletion')}
            <Input value={state.reason} disabled={busy} onChange={event => setState(s => ({...s, reason: event.target.value}))} placeholder={t('register.reasonDeletionPlaceholder')} />
          </label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-5 shrink-0" checked={state.confirmDelete} disabled={busy} onChange={event => setState(s => ({...s, confirmDelete: event.target.checked}))} />{t('register.confirmDelete')}</label>
          <p role="alert" aria-live="polite" className="min-h-5 text-sm text-bad">{formError}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={cancelDelete} disabled={busy}>{t('register.keep')}</Button>
            <Button className="bg-bad hover:bg-bad" onClick={() => void submit()} disabled={busy || status === 'committed'}>{t(status === 'saving' ? 'common.deleting' : 'common.delete')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
