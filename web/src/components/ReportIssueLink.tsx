import {Flag} from 'lucide-react';
import {useI18n} from '../i18n/I18n';
import {cn} from '../lib/utils';

const REPORT_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfzzUHlmR2MPi4Ku7DVp_zGMJvTu2_sLx1McUEnSk0GFqucWg/viewform';

export function ReportIssueLink({sidebar}: {sidebar?: 'expanded' | 'collapsed'}) {
  const {t} = useI18n();
  const label = t('issueReport.link');
  const collapsed = sidebar === 'collapsed';
  return (
    <a href={REPORT_FORM_URL} target="_blank" rel="noopener noreferrer" aria-label={`${label} ${t('issueReport.newTab')}`}
      title={collapsed ? label : undefined}
      className={cn('min-h-11 items-center text-orange-700 hover:bg-orange-50 hover:text-orange-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700',
        sidebar ? 'flex gap-3 rounded-xl px-3 py-2 text-base font-semibold' : 'inline-flex rounded-sm text-sm font-medium underline underline-offset-2',
        collapsed && 'md:justify-center md:px-0')}>
      {sidebar ? <Flag aria-hidden="true" className="size-5 shrink-0" /> : null}
      <span className={cn(collapsed && 'md:sr-only')}>{label}</span>
    </a>
  );
}
