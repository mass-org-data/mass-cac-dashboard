import {useI18n} from '../i18n/I18n';

const REPORT_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfzzUHlmR2MPi4Ku7DVp_zGMJvTu2_sLx1McUEnSk0GFqucWg/viewform';

export function ReportIssueLink() {
  const {t} = useI18n();
  return (
    <a href={REPORT_FORM_URL} target="_blank" rel="noopener noreferrer" aria-label={`${t('issueReport.link')} ${t('issueReport.newTab')}`}
      className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
      {t('issueReport.link')}
    </a>
  );
}
