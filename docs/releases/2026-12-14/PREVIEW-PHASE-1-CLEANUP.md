# Preview Phase 1 reporting cleanup

Functional commit: 037e1b09daa17554ae978bf03802f8e1fd6da30c. Branch: codex/preview-feedback-phase-1, based on staging f5bfc04. Draft PR: https://github.com/mass-org-data/mass-cac-dashboard/pull/52, targeting staging, unmerged.

Protected Preview: https://mass-cac-dashboard-qlr6umrup-mass-data-dashboard.vercel.app/ (dpl_7obwnF5wMnAvr41kLkut6b36qwMX). Vercel is Ready. Served release.json confirmed the functional commit, preview environment and Supabase nilzfsahxoxibvrwsqkd. It retains the previously documented build-time vercel.json difference (dirty:true); no pristine hosted checkout claim is made.

## Approved scope

Tracker rows105,106,110–112,114–115: rename sidebar Programme to Views, remove the Overview snapshot/date phrase while retaining the academic year, remove the marked Assessment introductory/methodology/register helper text and reduce section gaps from 24px to 16px, remove Visits introductory/correction helper paragraphs, and separate all twelve monthly chart labels with a 45-degree angle and Sep abbreviation. Other chart label layouts are unchanged. The explanations remain in a collapsed Assessment and visit details section on About; enrolment counting basis remains in About coverage. English and Kannada wording are updated.

Assessment 4.8 still requires one authorized centre. The Assessment backend expansion (row113) and Morarji requests (rows107–109) remain deferred. No SQL, Auth, permission, data, API contract, feature-gate, Vercel configuration or hosted database change occurred. No programme writes were needed for acceptance.

## Validation

Node24.18.0. Typecheck, lint, static module checks and build passed. The first parallel web run had timing failures plus two obsolete text assertions; the assertions were corrected for the approved text removal/relocation. The single-worker rerun passed 272/272 tests, and the final focused Assessment/About/Visits run passed 34/34. Saved reports are ignored under web/perf-results. GitHub frontend and portable-sql checks and Vercel deployment/Preview Comments checks passed for 037e1b0. No new low-value tests were added; existing UI expectations were updated. Initial build reports the existing chunk-size warning.

## Direct protected-deployment browser evidence

Checks began 10 December. A workspace-credit interruption stopped the last Teacher checks; they resumed and completed 14 December on the same functional deployment. No local origin fixture or mocked programme responses were used.

| Role | Result |
| --- | --- |
| Leadership | Views sidebar label, year-only student-total hint, removed Assessment helper paragraphs and compact section layout passed. The existing table4.8 select-centre prompt remained, confirming backend scope was not expanded. About disclosure opens and retains assessment/visit rules. Visits has twelve readable labels; desktop and 390px screenshots show separated labels with no page overflow. |
| Cluster Officer | Views, year-only hint, removed Assessment/Visits text and About disclosure passed. Twelve angled Visits labels at desktop and 390px, without page overflow. No Admin/Annual Donor navigation. |
| Teacher | Signed in successfully from retained Visits and landed on Overview on 10 December. After the interruption, fresh sign-in on 14 December confirmed student total24 with 2026–2027 and no snapshot wording. Assessment introductory/banner/register text is absent; About disclosure opens with reporting rules retained. At390px neither main nor document has horizontal overflow. Visits/Admin/Annual Donor links remain absent. |

The resumed browser error log contained zero errors. Teacher signed out, temporary viewport override was reset and the test tab closed. All checks were read-only. Earlier branch sessions were explicitly switched using sign-out; no staff or student accounts were changed.

## Handover

Tracker verification checkboxes and notes were updated for the seven Phase1 rows only. Existing notes, Vercel statuses, unrelated rows and deferred work were preserved. Vercel threads are owner-managed and were not resolved/reopened. Sheet readback verifies IDs, values and wrapped notes; Google-rendered visual review remains unavailable without Google sign-in.

Main remains eeefb203e3cf385f04f5d34833addd3bd1553318 and staging remains f5bfc042fab94bac8bf5bfbbc69d557c5125c3f6. No merge or Production action occurred. PR52 remains draft/open for review.
