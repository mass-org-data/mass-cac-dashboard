import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {useI18n} from '../i18n/I18n';
import type {CentreScope} from '../session/controller';
import {AsyncState} from '../components/AsyncState';
import {UserAdministration} from './UserAdministration';
import {CatalogManagement} from './CatalogManagement';
import type {AdministrationCall, AdministrationCatalog} from './contracts';
import type {Rpc} from '../session/backend';
import {ActivityLedger} from '../activity/ActivityLedger';

type AdminTab = 'users' | 'centres' | 'donors' | 'years' | 'activity';

export function AdminPage({call, actor, centres, activityRpc}: {call?: AdministrationCall; actor: string; centres: CentreScope[]; activityRpc?: Rpc}) {
  const {t} = useI18n();
  const [tab, setTab] = useState<AdminTab>('users');
  const [canViewActivity, setCanViewActivity] = useState(false);
  const tabs: AdminTab[] = canViewActivity ? ['users', 'centres', 'donors', 'years', 'activity'] : ['users', 'centres', 'donors', 'years'];
  useEffect(() => {
    let current = true;
    setCanViewActivity(false);
    if (activityRpc) void activityRpc<{can_view: boolean}>('get_ids_activity_capabilities')
      .then(value => { if (current) setCanViewActivity(value.can_view === true); }).catch(() => { /* Older database: option stays hidden. */ });
    return () => { current = false; };
  }, [activityRpc, actor]);
  const [catalog, setCatalog] = useState<AdministrationCatalog>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const id = useId();
  const tabNodes = useRef<Array<HTMLButtonElement | null>>([]);
  const reload = () => { setCatalogLoading(true); setRevision(value => value + 1); };
  useEffect(() => {
    if (!call) return;
    let current = true;
    setLoadFailed(false);
    setCatalogLoading(true);
    void call<AdministrationCatalog>({action: 'catalog'}).then(result => {
      if (current) setCatalog(result);
    }).catch(() => { if (current) setLoadFailed(true); }).finally(() => { if (current) setCatalogLoading(false); });
    return () => { current = false; };
  }, [call, revision]);
  function navigate(event: KeyboardEvent, index: number) {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setTab(tabs[next]!);
    tabNodes.current[next]?.focus();
  }
  return <div className="space-y-4">
    <div role="tablist" aria-label={t('route.admin')} className="flex flex-wrap gap-1 border-b border-line">
      {tabs.map((item, index) => <button key={item} type="button" role="tab" id={id + item} aria-selected={item === tab}
        aria-controls={id + 'panel-' + item} tabIndex={item === tab ? 0 : -1} onClick={() => setTab(item)} onKeyDown={event => navigate(event, index)}
        ref={node => { tabNodes.current[index] = node; }}
        className={`min-h-11 rounded-t-md border-b-2 px-3 text-sm font-semibold ${tab === item ? 'border-brand text-brand' : 'border-transparent text-muted'}`}>
        {t(`admin.${item}`)}
      </button>)}
    </div>
    {tabs.map(item => <div key={item} id={id + 'panel-' + item} role="tabpanel" aria-labelledby={id + item} hidden={tab !== item}>
      {tab === item && (item === 'activity' ? (activityRpc ? <ActivityLedger rpc={activityRpc} /> : null) : item === 'users'
        ? <UserAdministration call={call} actor={actor} onChanged={reload} centres={(catalog?.centres ?? centres).filter(centre => centre.status !== 'Inactive')} />
        : call && catalog && !loadFailed
          ? <CatalogManagement key={item} tab={item} call={call} catalog={catalog} refreshing={catalogLoading} onSaved={reload} />
          : <AsyncState state={loadFailed || !call ? 'error' : 'loading'} errorMessage={t('admin.unavailable')} onRetry={reload} />)}
    </div>)}
  </div>;
}
