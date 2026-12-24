import {useEffect, useState} from 'react';
import type {Rpc} from '../session/backend';
import {useI18n} from '../i18n/I18n';

export interface ActivityReport {
  total: number;
  daily: Array<{day: string; active_users: number}>;
  rows: Array<{day: string; user_id: string; section: string; used: boolean; added: number; edited: number}>;
}
export const istDay = (time = Date.now()) => new Date(time + 330 * 60_000).toISOString().slice(0, 10);
const tomorrow = (day: string) => new Date(Date.parse(day + 'T00:00:00Z') + 86400_000).toISOString().slice(0, 10);

/** Access is server-allowlisted and sharing remains off. Never query this from Overview. */
export function ActivityLedger({rpc}: {rpc: Rpc}) {
  const {t} = useI18n();
  const [day, setDay] = useState(istDay);
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<ActivityReport>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    setResult(undefined); setFailed(false);
    void rpc<ActivityReport>('read_ids_activity', {p_from: day, p_until: tomorrow(day), p_offset: offset})
      .then(value => { if (current) setResult(value); }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [rpc, day, offset, revision]);
  return <section className="space-y-4" aria-label={t('activity.title')}>
    <p className="text-sm text-muted">{t('activity.explanation')}</p>
    <div className="flex flex-wrap items-end gap-3">
      <label>{t('activity.day')}<input type="date" value={day} max={istDay()} className="block min-h-11 rounded border border-line p-2" onChange={event => { if (event.target.value) { setDay(event.target.value); setOffset(0); } }} /></label>
      <button type="button" className="min-h-11 rounded border border-line px-3" onClick={() => setRevision(v => v + 1)}>{t('activity.refresh')}</button>
    </div>
    {failed ? <p role="alert">{t('activity.error')}</p> : !result ? <p role="status">{t('activity.loading')}</p> : <>
      <p className="text-xl font-semibold">{t('activity.daily')}: {result.daily.find(row => row.day === day)?.active_users ?? 0}</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="pb-2 text-left">{t('activity.title')}</caption>
        <thead><tr>{(['account', 'section', 'used', 'added', 'edited'] as const).map(key => <th key={key} scope="col" className="p-2">{t(`activity.${key}`)}</th>)}</tr></thead>
        <tbody>{result.rows.map(row => <tr key={`${row.day}|${row.user_id}|${row.section}`} className="border-t border-line">
          <td className="p-2 font-mono">{row.user_id}</td><td className="p-2">{row.section}</td><td className="p-2">{row.used ? '✓' : '—'}</td><td className="p-2">{row.added}</td><td className="p-2">{row.edited}</td>
        </tr>)}</tbody>
      </table></div>
      {!result.rows.length ? <p>{t('activity.empty')}</p> : null}
      <div className="flex gap-3"><button type="button" disabled={offset === 0} className="min-h-11 rounded border px-3 disabled:opacity-50" onClick={() => setOffset(v => Math.max(0, v - 50))}>{t('activity.previous')}</button>
        <button type="button" disabled={offset + 50 >= result.total} className="min-h-11 rounded border px-3 disabled:opacity-50" onClick={() => setOffset(v => v + 50)}>{t('activity.next')}</button></div>
    </>}
  </section>;
}
