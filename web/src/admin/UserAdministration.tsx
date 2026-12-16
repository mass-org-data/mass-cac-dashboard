import {CentreNames} from './CentreNames';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {AsyncState} from '../components/AsyncState';
import {Button} from '../components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '../components/ui/dialog';
import {Input} from '../components/ui/input';
import {useI18n} from '../i18n/I18n';
import type {MessageKey} from '../i18n/en';
import type {Column} from '../components/DataTable';
import {CredentialReceipt, PasswordField} from './PasswordControls';
import {CentreCombobox} from '../components/CentreCombobox';
import {
  AdministrationError, applicationRoles, type AdministrationCall, type AdministrationDirectory,
  type AdministrationResult, type AdministrationUser, type ApplicationRole,
} from './contracts';

const pageSize = 20;
const selectClass = 'min-h-11 rounded-md border border-line bg-white px-3';
const formatDate = (value: string) => new Intl.DateTimeFormat('en-IN', {dateStyle: 'medium', timeZone: 'Asia/Kolkata'}).format(new Date(value));
const roleLabels = {'Teacher': 'admin.teacher', 'Cluster Officer': 'admin.officer', 'Leadership': 'admin.leadership'} as const;
type Message = {key: MessageKey; error?: boolean};
type Change = {body: Record<string, string | number>; description: MessageKey; detail?: string; login?: string};
type Centre = {id: string; label: string};

function RoleSelect({role, setRole, disabled}: {role: ApplicationRole; setRole: (role: ApplicationRole) => void; disabled?: boolean}) {
  const {t} = useI18n();
  return <label className="grid gap-1 text-sm">{t('role.label')}
    <select className={selectClass} disabled={disabled} value={role} onChange={event => setRole(event.currentTarget.value as ApplicationRole)}>
      {applicationRoles.map(value => <option value={value} key={value}>{t(roleLabels[value])}</option>)}
    </select>
  </label>;
}

function AccountAccess({user, own, centres, selectChange, resetPassword}: {
  user: AdministrationUser; own: boolean; centres: Centre[]; selectChange: (change: Change) => void; resetPassword: (user: AdministrationUser) => void;
}) {
  const {t} = useI18n();
  const [role, setRole] = useState(user.role);
  const [displayName, setDisplayName] = useState(user.displayName ?? '');
  const [login, setLogin] = useState(user.pending?.email ?? user.email ?? '');
  const [centre, setCentre] = useState('');
  const subject = {subject: user.id, version: user.version};
  const active = user.assignments.filter(item => item.status === 'Active');
  const available = centres.filter(item => !active.some(assignment => assignment.centre === item.id));
  const roleConflict = (role === 'Leadership' && active.length > 0) || (role === 'Teacher' && active.length > 1);
  const canAssign = user.status === 'Active' && user.role !== 'Leadership' && (user.role !== 'Teacher' || active.length === 0);
  const ask = (action: string, description: MessageKey, fields: Record<string, string | number> = {}, id: string = crypto.randomUUID()) =>
    selectChange({
      body: {action, id, ...subject, ...fields}, description,
      detail: [
        user.email ?? t('admin.noEmail'),
        action === 'editLogin' ? String(fields.email) : undefined,
        action === 'role' ? t(roleLabels[user.role]) + ' → ' + t(roleLabels[role]) : undefined,
        action === 'assign' ? available.find(item => item.id === centre)?.label : undefined,
        action === 'unassign' ? active.find(item => item.id === fields.assignment)?.label : undefined,
      ].filter(Boolean).join(' · '),
    });
  return <section className="space-y-4 rounded-lg border border-line bg-white p-4">
    <div>
      <h2 className="text-lg font-semibold">{user.displayName ?? user.email ?? t('admin.noEmail')}</h2>
      {user.displayName && <p>{user.email}</p>}
      <p>{t(roleLabels[user.role])} · {t(user.status === 'Active' ? 'admin.active' : 'admin.inactive')}</p>
    </div>
    {!user.pending && <form className="flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); ask('editName', 'admin.confirmName', {displayName}); }}>
      <label className="grid gap-1 text-sm">{t('admin.displayName')}<Input value={displayName} required maxLength={160} onChange={event => setDisplayName(event.currentTarget.value)} /></label>
      <Button type="submit" variant="outline" disabled={!displayName.trim() || displayName.trim() === user.displayName}>{t('admin.saveName')}</Button>
    </form>}
    {(!user.pending || user.pending.action === 'editLogin') && <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      ask('editLogin', 'admin.confirmLogin', {email: login.trim().toLowerCase()}, user.pending?.id);
    }}>
      <label className="grid gap-1 text-sm">{t('admin.loginId')}<Input type="email" autoComplete="off" value={login} required maxLength={254} readOnly={Boolean(user.pending)} onChange={event => setLogin(event.currentTarget.value)} /></label>
      <Button type="submit" variant="outline" disabled={!login.trim() || (!user.pending && login.trim().toLowerCase() === user.email)}>{t('admin.saveLogin')}</Button>
    </form>}
    {user.pending?.action === 'editLogin' ? null : user.pending?.action === 'resetPassword' ? <Button variant="outline" onClick={() => resetPassword(user)}>{t('admin.resetPassword')}</Button> : user.pending ? <div className="space-y-2">
      <p role="status">{t(user.pending.action === 'deactivate' ? 'admin.pendingDeactivation' : 'admin.pendingReactivation')}</p>
      <Button onClick={() => selectChange({body: {action: 'retry', id: user.pending!.id}, description: 'admin.confirmRetry'})}>{t('admin.retryAuth')}</Button>
    </div> : !own && <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <RoleSelect role={role} setRole={setRole} />
        <Button variant="outline" disabled={role === user.role || roleConflict} onClick={() => ask('role', 'admin.confirmRole', {role})}>{t('admin.changeRole')}</Button>
        <Button variant="outline" disabled={!user.email} onClick={() => resetPassword(user)}>{t('admin.resetPassword')}</Button>
        <Button variant="outline" className="ml-4 border-bad text-bad"
          onClick={() => user.status === 'Active' ? ask('deactivate', 'admin.confirmDeactivate') : ask('reactivate', 'admin.confirmReactivate')}>
          {t(user.status === 'Active' ? 'admin.deactivate' : 'admin.reactivate')}
        </Button>
      </div>
      {roleConflict && <p>{t('admin.assignmentsConflict')}</p>}
    </div>}
    <div className="space-y-2">
      <h3 className="font-semibold">{t('admin.assignments')}</h3>
      {user.assignments.length === 0 && <p>{t('admin.noAssignments')}</p>}
      {user.assignments.length > 0 && <ul className="divide-y divide-line">
        {user.assignments.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span><strong>{item.label}</strong> · {t(item.status === 'Active' ? 'admin.active' : 'admin.inactive')} · {formatDate(item.startsAt)}{item.endsAt ? ' – ' + formatDate(item.endsAt) : ''}</span>
          {!user.pending && item.status === 'Active' && <Button variant="outline" className="border-bad text-bad" onClick={() => ask('unassign', 'admin.confirmUnassign', {assignment: item.id, assignmentVersion: item.version})}>{t('admin.endAssignment')}</Button>}
        </li>)}
      </ul>}
      {!user.pending && canAssign && available.length > 0 && <div className="flex flex-wrap items-end gap-2">
        <CentreCombobox label={t('admin.centre')} value={centre} options={available} allLabel={t('admin.chooseCentre')} onChange={setCentre} />
        <Button disabled={!centre} onClick={() => ask('assign', 'admin.confirmAssign', {centre})}>{t('admin.addAssignment')}</Button>
      </div>}
    </div>
  </section>;
}

export function UserAdministration({call, actor, centres, onChanged}: {call?: AdministrationCall; actor: string; centres: Centre[]; onChanged?: () => void}) {
  const {t} = useI18n();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const [revision, refresh] = useState(0);
  const [directory, setDirectory] = useState<AdministrationDirectory>();
  const [loadFailure, setLoadFailure] = useState<MessageKey>();
  const [selected, setSelected] = useState<string>();
  const accountTrigger = useRef<HTMLButtonElement>(null);
  const [enrol, setEnrol] = useState(false);
  const [reset, setReset] = useState<AdministrationUser>();
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [receipt, setReceipt] = useState<{login: string; password: string}>();
  const [credentialRequest, setCredentialRequest] = useState<string>();
  const [resumingCreate, setResumingCreate] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ApplicationRole>('Teacher');
  const [change, setChange] = useState<Change>();
  const [message, setMessage] = useState<Message>();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  useEffect(() => {
    let current = true;
    setLoadFailure(undefined);
    setDirectory(undefined);
    if (!call) {
      setLoadFailure('admin.unavailable');
      return;
    }
    void call<AdministrationDirectory>({action: 'directory', search: filter, offset}).then(result => {
      if (current) setDirectory(result);
    }).catch(error => {
      if (current) setLoadFailure(error instanceof AdministrationError && error.code === 'forbidden' ? 'admin.forbidden' : 'admin.unavailable');
    });
    return () => { current = false; };
  }, [call, filter, offset, revision]);
  const user = directory?.users.find(item => item.id === selected);
  function searchUsers(event: FormEvent) {
    event.preventDefault();
    setOffset(0);
    setFilter(search.trim());
  }
  function closeCredentialForm() {
    setEnrol(false); setResumingCreate(false); setReset(undefined); setEmail(''); setDisplayName(''); setPassword(''); setCredentialRequest(undefined);
  }
  function prepareEnrolment(event: FormEvent) {
    event.preventDefault();
    if (!credentialRequest) return;
    if (reset) {
      setChange({body: {action: 'resetPassword', id: credentialRequest, subject: reset.id, version: reset.version, password},
        description: 'admin.confirmReset', detail: reset.email ?? '', login: reset.email ?? ''});
    } else if (enrol) {
      const login = email.trim().toLowerCase();
      setChange({body: {action: 'create', email: login, displayName, role, password, id: credentialRequest},
        description: 'admin.confirmCreate', detail: login + ' · ' + t(roleLabels[role]), login});
    }
  }
  async function confirm() {
    if (!call || !change || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(undefined);
    try {
      const response = await call<AdministrationResult>(change.body);
      const completed = response.state === 'complete';
      const key = completed ? response.replayed && change.login !== undefined ? 'admin.credentialsAlreadyIssued' : 'admin.saved' : response.state === 'retry' ? 'admin.authRetry' : 'admin.inviteReview';
      setMessage({key, error: !completed});
      if (response.state === 'retry' && (change.login !== undefined || change.body.action === 'editLogin')) return;
      setChange(undefined);
      if (completed && change.login && !response.replayed && typeof change.body.password === 'string') {
        setReceipt({login: change.login, password: change.body.password});
      }
      if (change.login !== undefined) closeCredentialForm();
      if (completed) onChanged?.();
      refresh(value => value + 1);
    } catch (error) {
      const code = error instanceof AdministrationError ? error.code : '';
      const key = code === 'assignments_conflict' ? 'admin.assignmentsConflict'
        : code === 'conflict' ? 'admin.conflict'
        : code === 'forbidden' ? 'admin.forbidden'
        : code === 'invalid_request' ? 'admin.invalid' : 'admin.unavailable';
      setMessage({key, error: true});
      if (key !== 'admin.unavailable') { setChange(undefined); if (change.login !== undefined) closeCredentialForm(); refresh(value => value + 1); }
    } finally { inFlight.current = false; setBusy(false); }
  }
  const activeCentres = (item: AdministrationUser) => [...new Set(item.assignments.filter(a => a.status === 'Active' && centres.some(c => c.id === a.centre)).map(a => a.centre))].map(id => centres.find(c => c.id === id)!).sort((a, b) => a.label.localeCompare(b.label, 'en', {numeric: true}));
  const columns: Column<AdministrationUser>[] = [
    {id: 'name', header: t('admin.displayName'), value: item => item.displayName ?? item.email},
    {id: 'email', header: t('admin.loginId'), value: item => item.email},
    {id: 'role', header: t('role.label'), value: item => t(roleLabels[item.role])},
    {id: 'status', header: t('admin.status'), value: item => t(item.status === 'Active' ? 'admin.active' : 'admin.inactive')},
    {id: 'centres', header: t('admin.activeCentres'), value: item => activeCentres(item).length},
    {id: 'centreNames', header: t('admin.centreNames'), value: item => activeCentres(item).map(c => c.label).join('\n'), cell: item => <CentreNames centres={activeCentres(item)} />},
    {id: 'action', header: t('common.action'), sortable: false, searchable: false, value: () => null,
      cell: item => <Button variant="outline" aria-haspopup="dialog" onClick={event => { accountTrigger.current = event.currentTarget; setSelected(item.id); }}>{t('admin.viewAccount')}</Button>},
  ];
  if (loadFailure) return <AsyncState state="error" errorMessage={t(loadFailure)} onRetry={() => refresh(value => value + 1)} />;
  return <div className="max-w-5xl space-y-4">
    {message && !change && !user && <p role={message.error ? 'alert' : 'status'}>{t(message.key)}</p>}
    <Button onClick={() => { closeCredentialForm(); setEnrol(true); setRole('Teacher'); setCredentialRequest(crypto.randomUUID()); }}>{t('admin.createAccount')}</Button>
    {directory?.pendingCreates?.map(item => <div key={item.id} className="flex flex-wrap items-center gap-2">
      <span>{item.displayName} · {item.email}</span>
      <Button variant="outline" onClick={() => {
        closeCredentialForm(); setEnrol(true); setResumingCreate(true); setRole(item.role); setEmail(item.email); setDisplayName(item.displayName); setCredentialRequest(item.id);
      }}>{t('admin.resumeCreation')}</Button>
    </div>)}
    {(enrol || reset) && <form onSubmit={prepareEnrolment} className="grid max-w-xl gap-3 rounded-lg border border-line bg-white p-4">
      {reset ? <p className="font-semibold">{reset.email}</p> : <>
        <label className="grid gap-1 text-sm">{t('admin.displayName')}<Input required maxLength={160} value={displayName} readOnly={resumingCreate} onChange={event => setDisplayName(event.currentTarget.value)} /></label>
        <label className="grid gap-1 text-sm">{t('admin.loginId')}<Input type="email" autoComplete="off" required maxLength={254} value={email} readOnly={resumingCreate} onChange={event => setEmail(event.currentTarget.value)} /></label>
        <RoleSelect role={role} setRole={setRole} disabled={resumingCreate} />
      </>}
      <PasswordField value={password} change={setPassword} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{t(reset ? 'admin.resetPassword' : 'admin.createAccount')}</Button>
        <Button variant="outline" type="button" onClick={closeCredentialForm}>{t('admin.cancel')}</Button>
      </div>
    </form>}
    <form onSubmit={searchUsers} className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-sm">{t('admin.searchEmail')}<Input type="search" value={search} maxLength={254} onChange={event => setSearch(event.currentTarget.value)} /></label>
      <Button type="submit" variant="outline">{t('admin.search')}</Button>
    </form>
    {!directory ? <AsyncState state="loading" /> : <>
      <div className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{t('admin.users')}</caption>
          <thead className="bg-brand-soft">
            <tr>{columns.map(column => <th scope="col" key={column.id} className="px-3 py-2 text-left">{column.header}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {directory.users.map(item => <tr key={item.id}>
              {columns.map(column => <td key={column.id} className="px-3 py-2">{column.cell?.(item) ?? column.value(item) ?? t('common.notRecorded')}</td>)}
            </tr>)}
            {!directory.users.length && <tr><td colSpan={columns.length} className="px-3 py-4">{t('admin.noUsers')}</td></tr>}
          </tbody>
        </table>
      </div>
      {(offset > 0 || directory.more) && <div className="flex gap-2">
        <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(value => value - pageSize)}>{t('admin.previous')}</Button>
        <Button variant="outline" disabled={!directory.more} onClick={() => setOffset(value => value + pageSize)}>{t('admin.next')}</Button>
      </div>}
      <Dialog open={Boolean(user)} onOpenChange={open => { if (!open && !change && !busy) setSelected(undefined); }}>
        {user && <DialogContent onCloseAutoFocus={event => { event.preventDefault(); accountTrigger.current?.focus(); }}>
          <DialogTitle>{t('admin.viewAccount')}</DialogTitle>
          <DialogDescription>{t('admin.manageAccountHelp')}</DialogDescription>
          {message && !change && <p role={message.error ? 'alert' : 'status'}>{t(message.key)}</p>}
          <AccountAccess key={user.id + ':' + user.version} user={user} own={user.id === actor} centres={centres} selectChange={setChange} resetPassword={subject => {
            closeCredentialForm(); setSelected(undefined); setReset(subject); setCredentialRequest(subject.pending?.id ?? crypto.randomUUID());
          }} />
        </DialogContent>}
      </Dialog>
    </>}
    {receipt && <CredentialReceipt {...receipt} onClose={() => setReceipt(undefined)} />}
    <Dialog open={Boolean(change)} onOpenChange={open => { if (!open && !busy) setChange(undefined); }}>
      {change && <DialogContent onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
        <DialogTitle>{t('admin.confirm')}</DialogTitle>
        <DialogDescription>{t(change.description)}</DialogDescription>
        {change.detail && <p className="break-words font-medium">{change.detail}</p>}
        {message?.error && <p role="alert">{t(message.key)}</p>}
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void confirm()}>{t(busy ? 'admin.working' : 'admin.confirm')}</Button>
          <Button variant="outline" disabled={busy} onClick={() => setChange(undefined)}>{t('admin.cancel')}</Button>
        </div>
      </DialogContent>}
    </Dialog>
  </div>;
}
