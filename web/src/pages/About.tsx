import type {ProgrammeContext} from '../session/controller';
import {useI18n} from '../i18n/I18n';
import {itemsFor, unavailableReasonKey} from '../app/SideMenu';
import type {Route} from '../app/route';
import type {MessageKey} from '../i18n/en';

const section = 'rounded-lg border border-line bg-white p-4 shadow-sm';
const pageNotes: Record<Route, MessageKey> = {
  overview: 'about.guideOverview', profiles: 'about.guideProfiles', attendance: 'about.guideAttendance',
  assessments: 'about.guideAssessments', visits: 'about.guideVisits', morarji: 'about.guideMorarji',
  donors: 'about.guideDonors', admin: 'about.guideAdmin', about: 'about.intro',
};

// The simple general About page of the live application: access, reporting rules and data coverage.
// It states the approved rules in plain words and shows only what the server has verified for this account.
export function About({context, role}: {context: ProgrammeContext; role: string}) {
  const {t} = useI18n();
  const access = [{name: role, centres: context.centres.length}];
  const pages = itemsFor(role, context.capabilities).filter(page => page.id !== 'about' && !unavailableReasonKey(role, page.id, context.capabilities));
  return (
    <div className="space-y-4">
      <section aria-labelledby="about-purpose" className={section}>
        <h2 id="about-purpose" className="mb-2 text-lg font-semibold">{t('about.purposeTitle')}</h2>
        <p className="max-w-3xl text-sm">{t('about.purposeBody')}</p>
        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t('about.accessTitle')}</summary>
          <p>{t('about.accessBody')}</p>
          <ul aria-label={t('about.verifiedRoles')} className="mt-3 space-y-1 text-sm">
            {access.map(row => (
              <li key={row.name}><strong>{row.name}</strong> ({t('about.active')}): {row.centres} {t(row.centres === 1 ? 'about.centre' : 'about.centres')}</li>
            ))}
          </ul>
        </details>
      </section>
      <section aria-labelledby="about-pages" className={section}>
        <h2 id="about-pages" className="mb-3 text-lg font-semibold">{t('about.pagesTitle')}</h2>
        <dl className="grid gap-3 md:grid-cols-2">
          {pages.map(page => <div key={page.id} className="min-w-0 rounded-md bg-paper p-3">
            <dt className="font-semibold"><a className="inline-flex min-h-11 items-center text-brand-dark underline underline-offset-2" href={`#/${page.id}`}>{t(page.labelKey)}</a></dt>
            <dd className="text-sm text-muted">{t(pageNotes[page.id])}</dd>
          </div>)}
        </dl>
      </section>
      <section aria-labelledby="about-entry" className={section}>
        <h2 id="about-entry" className="mb-3 text-lg font-semibold">{t('about.entryTitle')}</h2>
        <ol className="max-w-3xl list-decimal space-y-3 pl-5 text-sm">
          <li>{t('about.entryContext')}</li>
          <li>{t('about.entryKnown')}</li>
          <li>{t('about.entrySave')}</li>
          <li>{t('about.entryCorrect')}</li>
        </ol>
      </section>
      <section aria-labelledby="about-interpret" className={section}>
        <h2 id="about-interpret" className="mb-3 text-lg font-semibold">{t('about.interpretTitle')}</h2>
        <ul className="max-w-3xl list-disc space-y-3 pl-5 text-sm">
          <li>{t('about.interpretFilters')}</li>
          <li>{t('about.coverageBody')}</li>
          <li>{t('about.enrolmentBasis')}</li>
        </ul>
        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t('about.rulesTitle')}</summary>
          <div className="max-w-3xl space-y-3 pt-2">
            <p>{t('about.rulesBody')}</p>
            <p><strong>{t('assessment.ruleLead')}</strong> {t('assessment.ruleBody')}</p>
            <p>{t('assessment.registerFootnote')}</p>
          </div>
        </details>
        {role !== 'Teacher' ? <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t('about.visitDetails')}</summary>
          <div className="max-w-3xl space-y-3 pt-2"><p>{t('visit.intro', {heading: t('visit.officerVisits')})}</p><p>{t('visit.footnote')}</p></div>
        </details> : null}
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t('about.exportsTitle')}</summary>
          <p className="max-w-3xl pt-2">{t(context.capabilities?.export === true ? 'about.exportsBody' : 'about.exportsLeadershipOnly')}</p>
        </details>
      </section>
    </div>
  );
}
