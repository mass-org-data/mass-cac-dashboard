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

## Complete comment reconciliation and follow-up — 14 December

The owner requested another comparison of all Vercel comments with the tracker and continuation in the same Preview. Read-only Vercel connector inspection returned 108 threads across all branches: 29 unresolved and 79 resolved, with no further pagination. Every thread ID was already present in the sheet. There were no newly untracked threads and no new product requests since the previous Phase1 implementation.

Normalized conversation comparison found eleven missing text fragments in existing rows: eight historical replies and three fuller original comments. These were appended to Additional comments in rows42,48–51,54,72,76,78–79,84, with original UTC timestamps and explicit historical labels. No duplicate rows were added. Root comments, existing notes, checkboxes, native table and Vercel statuses were preserved by this reconciliation.

The same protected functional Preview at037e1b0 passed additional signed-in, read-only checks: Leadership Administration loads, Manage Account opens as a dialog and closes with Escape; Annual Donor Summary has engagement/score cards and corresponding centre-table columns plus academic-year identification; Leadership Assessment entry opens with an empty centre lookup, heading focus and disabled Open roster; Teacher Assessment entry fixes its centre as text; Teacher Attendance3.7 shows ten name rows without secondary student-ID spans. No programme records were changed. Both sessions signed out and the temporary tab closed; browser error count was zero. Rows42,49,88,100 now have scoped verified evidence; row85 received the new notes without overstating a fresh CO check.

There is no additional runtime fix to publish from the newly imported conversation context: its requests are already implemented or superseded by approved behavior. The existing explicit deferrals remain: Assessment all-centre backend expansion, Morarji redesign/non-CAC registration/training attendance, Google OAuth, visit coordinates, and data-owner Masaraguppi qualifiers. No programme rules were invented to unblock them. No Vercel threads were resolved/reopened, no merge was performed, and main/Production stayed untouched. Only this evidence record is added to the existing PR52 branch.
