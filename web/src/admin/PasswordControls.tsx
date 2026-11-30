import {useRef, useState, type FormEvent} from 'react';
import {Button} from '../components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '../components/ui/dialog';
import {Input} from '../components/ui/input';
import {useI18n} from '../i18n/I18n';
import {AdministrationError, type AdministrationCall, type AdministrationResult} from './contracts';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-_';

export function generatePassword() {
  const bound = Math.floor(256 / alphabet.length) * alphabet.length;
  let password: string;
  do {
    password = '';
    while (password.length < 16) {
      for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
        if (byte < bound) password += alphabet[byte % alphabet.length];
        if (password.length === 16) break;
      }
    }
  } while (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^a-z0-9]/i.test(password));
  return password;
}

export function PasswordField({value, change, disabled}: {value: string; change: (value: string) => void; disabled?: boolean}) {
  const {t} = useI18n();
  return <div className="flex flex-wrap items-end gap-2">
    <label className="grid flex-1 gap-1 text-sm">{t('admin.newPassword')}
      <Input type="password" value={value} onChange={event => change(event.currentTarget.value)} minLength={8} maxLength={72} required autoComplete="new-password" disabled={disabled} />
    </label>
    <Button type="button" variant="outline" disabled={disabled} onClick={() => change(generatePassword())}>{t('admin.generatePassword')}</Button>
  </div>;
}

export function CredentialReceipt({login, password, onClose}: {login: string; password: string; onClose: () => void}) {
  const {t} = useI18n();
  const [copied, setCopied] = useState<'yes' | 'error'>();
  async function copy() {
    try {
      await navigator.clipboard.writeText(t('admin.loginId') + ': ' + login + '\n' + t('admin.newPassword') + ': ' + password);
      setCopied('yes');
    } catch { setCopied('error'); }
  }
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent>
      <DialogTitle>{t('admin.credentials')}</DialogTitle>
      <DialogDescription>{t('admin.credentialsHelp')}</DialogDescription>
      <dl className="grid gap-1 break-all text-sm">
        <dt className="font-semibold">{t('admin.loginId')}</dt><dd>{login}</dd>
        <dt className="font-semibold">{t('admin.newPassword')}</dt><dd className="font-mono">{password}</dd>
      </dl>
      {copied && <p role={copied === 'yes' ? 'status' : 'alert'}>{t(copied === 'yes' ? 'admin.copiedCredentials' : 'admin.copyFailed')}</p>}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void copy()}>{t('admin.copyCredentials')}</Button>
        <Button variant="outline" onClick={onClose}>{t('admin.done')}</Button>
      </div>
    </DialogContent>
  </Dialog>;
}

export function ChangePasswordDialog({call, onClose}: {call: AdministrationCall; onClose: () => void}) {
  const {t} = useI18n();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<'saved' | 'invalid' | 'error'>();
  const pending = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setNotice(undefined);
    try {
      const result = await call<AdministrationResult>({action: 'changePassword', currentPassword, password});
      if (result.state !== 'complete') throw new Error('Password change unavailable');
      setNotice('saved');
    } catch (error) {
      setNotice(error instanceof AdministrationError && error.code === 'invalid_current_password' ? 'invalid' : 'error');
    } finally {
      setCurrentPassword('');
      setPassword('');
      pending.current = false;
      setBusy(false);
    }
  }
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent>
      <DialogTitle>{t('admin.changePassword')}</DialogTitle>
      <DialogDescription>{t('admin.changePasswordHelp')}</DialogDescription>
      {notice === 'saved' ? <p role="status">{t('admin.passwordChanged')}</p> : <form className="grid gap-3" onSubmit={submit}>
        <label className="grid gap-1 text-sm">{t('admin.currentPassword')}
          <Input type="password" autoComplete="current-password" maxLength={1024} required value={currentPassword} disabled={busy} onChange={event => setCurrentPassword(event.currentTarget.value)} />
        </label>
        <label className="grid gap-1 text-sm">{t('admin.newPassword')}
          <Input type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} disabled={busy} onChange={event => setPassword(event.currentTarget.value)} />
        </label>
        {notice && <p role="alert">{t(notice === 'invalid' ? 'admin.invalidCurrentPassword' : 'admin.unavailable')}</p>}
        <Button type="submit" disabled={busy}>{t(busy ? 'admin.working' : 'admin.changePassword')}</Button>
      </form>}
      <Button variant="outline" disabled={busy} onClick={onClose}>{t('admin.done')}</Button>
    </DialogContent>
  </Dialog>;
}
