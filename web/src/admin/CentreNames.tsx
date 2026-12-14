import {useI18n} from '../i18n/I18n';
export function CentreNames({centres}: {centres: Array<{id: string; label: string}>}) {
  const {t} = useI18n();
  if (!centres.length) return <>—</>;
  return <div className="min-w-40 max-w-72 whitespace-normal break-words">
    <p className="font-semibold">{t('audit.centreCount', {count: centres.length})}</p>
    <ul>{centres.slice(0, 2).map(centre => <li key={centre.id}>{centre.label}</li>)}</ul>
    {centres.length > 2 && <details><summary className="min-h-11 cursor-pointer py-2 font-semibold text-brand-dark">{t('audit.showAll', {count: centres.length})}</summary><ul>{centres.slice(2).map(centre => <li key={centre.id}>{centre.label}</li>)}</ul></details>}
  </div>;
}
