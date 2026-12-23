# About guide and Report Issues feedback

## Scope

Branch `codex/preview-comments-dec15` starts from staging `e7ac78fa16d78caebd8726091c9bf0cc5cf3dca0`, including merged PR #54's all-centre student tables and scorecard cleanup. The owner requested importing and fixing the new Preview comments before implementing the separate auditor suggestions.

- `0xuYQnAiDsLy`, tracker row 117: reorganise About into a practical guide, starting with purpose, page contents, data-entry rules and interpretation.
- `6GNmqJQVBlsf`, tracker row 118: make the shared Report Issues link orange or light red.

Row 116 contains an existing unthreaded user note and was preserved. Exact comment text, screenshot flag, source screen/branch, timestamps and thread links were copied. The Vercel thread statuses remain Open and owner-managed. The five Auditor Suggestions rows 41–45 are not implemented in this branch.

## Result

About has four scannable sections: Purpose, Find the right page, Before you save, and Read the figures correctly. The page guide uses the existing navigation visibility rules: Teacher has no Visits, Admin or Annual Donor links; CO has Visits but no Admin or Annual Donor links. Access details and existing attendance, assessment, visit and export explanations remain available in expandable sections. No reporting rule or calculation changes. The guide explains that drafts require an explicit save and that closing a form may discard them; it does not implement the pending draft-protection suggestion.

Report Issues uses a readable orange foreground with orange hover/focus treatment on sign-in and expanded/collapsed/mobile navigation. Its approved Google Form URL, accessible label, 44px target, new-tab opening and `noopener noreferrer` remain unchanged. No form submission or automatic inclusion of student data.

English and Kannada guide copy are included. Kannada is machine-drafted and still requires fluent programme review; rendering checks do not constitute linguistic approval.

## Validation and release boundary

Focused About/ReportIssueLink/SideMenu tests passed 17/17, including role-correct guide links. Typecheck, lint, static checks, frontend 127/127 and build passed. The existing optional-canvas and build chunk-size warnings remain. Full React-suite results and protected Preview evidence will be appended after completion.

No database migration, hosted programme write, permission, Auth, feature-gate or Vercel configuration change. No staging/main merge or Production change is authorised by this branch release. Offline entry, Morarji redesign and the separate auditor suggestions remain on hold/pending. A new PR requires separate owner approval under the repository's instructions.

## Published branch verification

Functional commit `2906803be26675cd644ac726695c31b1da959ad6` is Ready at https://mass-cac-dashboard-5dklc68h6-mass-data-dashboard.vercel.app/ (`dpl_6ATE2A5oijSYzL71jP4cJ84TK52V`). Vercel metadata matches the branch and commit; GitHub's Vercel deployment status succeeded. No new PR CI run is claimed: this branch has no PR.

Full local React suite passed 280/280 (37 files). Existing frontend suite passed 127/127. The focused About/ReportIssueLink/SideMenu suite passed 17/17, including guide visibility for Leadership, CO and Teacher. Typecheck, lint, static checks and build passed. These are UI-only changes; no new SQL test or hosted migration was needed.

Direct protected-deployment sign-in-page inspection confirmed the orange Report Issues label and original form URL/new-tab accessible label. Vercel authentication works in the MASS Chrome profile. The new origin requires a fresh MASS sign-in; signed-in About/expanded and collapsed sidebar checks are pending the owner's sign-in. Tracker browser-verification boxes remain false until that acceptance is finished. No form response or programme record was submitted.

Read-only reconciliation inspected 80 staging threads and all 110 project threads across two pages, including recent replies. Only the two listed threads are new since the prior tracker round. No thread was resolved, reopened or replied to.

## Morarji filter removal — 16 December 2026

The owner separately requested removing Training students only while the Morarji redesign is on hold. Removed the checkbox and its page filter state; roster reads now explicitly pass the existing `p_training_only=false` option so all authorised CAC Grade 5 students appear, including Applied=No and Not recorded. Academic-year/centre scope, search, server paging, CSV authorisation and the existing Add CAC student / Applied → Appeared → Passed editing flow are preserved. Saves still require explicit action and retain version checks, discard protection and downstream-clear confirmation. No stored membership/outcome, reporting calculation, API contract, database, permission or gate change.

Updated the existing roster test to require the unfiltered initial query and absence of the checkbox. Focused Morarji UI/service suite passed 10/10, including CAC selection and explicit Applied save, correction confirmation, conflict handling, year selection, disabled writes and discard protection. Typecheck and build passed; full-suite and deployment results follow when available. The About/link fixes stay on this same unmerged Preview branch; main and Production remain untouched.

## Signed-in branch acceptance — 16 December 2026

This supersedes the pending-sign-in/full-suite statements above. Functional commit `b3e2c9be56901fbef615e79fed7492c2a873f974` is Ready at https://mass-cac-dashboard-4wy65uhxf-mass-data-dashboard.vercel.app/ (`dpl_7imzRipzHNEBkKSFJQmhsnT7KcGw`). Vercel metadata identifies the exact branch and commit, and its GitHub deployment status succeeded. Full local React suite passed 280/280 (37 files); Morarji focused suite 10/10, typecheck, lint, static checks and build passed. The unchanged frontend suite had already passed 127/127 for this branch. No PR CI run is claimed.

The owner signed in as Preview Leadership in the dedicated tab. Direct protected-deployment checks:

- Morarji 6.8: no Training students only checkbox; 150 authorised Grade 5 students, with Not recorded and known outcome rows present. The header retains Export CSV and Add CAC student. Existing status editing and CAC selection dialogs opened and were closed without changing or saving anything; existing memberships showed Already added. This is read-only acceptance, not a new outcome-save rehearsal.
- About: Purpose, Find the right page, Before you save and Read the figures correctly appear in order. The access disclosure showed the verified Leadership role and 92 centres. Page links carry their matching descriptions; the guide's Overview link navigated correctly. Entry steps, interpretation text and rule/export disclosures remain present. No fresh hosted CO/Teacher or phone test is claimed; three-role guide visibility passed component tests.
- Report Issues: orange label/flag on sign-in, Morarji and About; collapsed sidebar retained the orange flag, accessible Report Issues label and approved form URL. The expanded menu was restored. No form was submitted. Existing component tests retain the new-tab and noopener/noreferrer contract.
- Kannada: new guide headings/body rendered after switching language; English was restored. This is technical rendering evidence, not fluent language approval.

Tracker F/G cells for rows 117–118 were updated with this scoped acceptance; existing notes and Open thread statuses were preserved. No Vercel thread action, database/Auth/configuration/gate change or hosted programme write occurred. About was left open in English with expanded navigation and no editing dialog. Staging remains `e7ac78fa16d78caebd8726091c9bf0cc5cf3dca0`, main remains `eeefb203e3cf385f04f5d34833addd3bd1553318`; no merge or Production change.

## Submitted for staging review — 16 December 2026

The owner explicitly approved opening a PR for all three UI changes and checking CI while leaving it open. Draft PR [#55](https://github.com/mass-org-data/mass-cac-dashboard/pull/55) targets `staging` from `codex/preview-comments-dec15`. The latest accepted functional source is `b3e2c9b`; later commits only record evidence and PR handover. GitHub PR checks and Vercel deployment status are authoritative for the current review head. Earlier no-PR statements are superseded; no merge, main or Production change is authorised or performed.

## Staging merge and acceptance — 16 December 2026

The owner subsequently approved the merge. PR [#55](https://github.com/mass-org-data/mass-cac-dashboard/pull/55) merged into `staging` at `10fe4970ba526206fdad1fcae096da06f1fa9d21` at 05:50:45 UTC (11:20:45 IST). Its tree matches reviewed head `601f7e76dadc27575481628f2a3b55a2fafcb080`, whose frontend and portable-sql checks passed in Actions run `49729271987`; Vercel deployment and Preview Comments checks also passed. Earlier draft/open/unmerged statements above are superseded. No separate staging-push frontend/SQL run is claimed.

The merged deployment is Ready at https://mass-cac-dashboard-ju2ll3dhx-mass-data-dashboard.vercel.app/. On https://preview-mass-cac-dashboard.vercel.app/, direct browser inspection of `/release.json` confirmed the exact merge commit, Preview environment, React-only interface and Preview Supabase `nilzfsahxoxibvrwsqkd`. The existing build-time `vercel.json` dirty flag remains in release metadata.

Fresh signed-in Leadership checks on the staging alias passed:

- About displays Purpose, Find the right page, Before you save and Read the figures correctly in order. The reporting-rules disclosure retains the classroom attendance formula, historical Leave handling, exclusions, April–March academic year, F1–F4 rounds, maximum score and unknown-value interpretation.
- Report Issues appears orange below About in expanded navigation and retains its orange flag, accessible new-tab label and approved Google Form destination when collapsed. Expanded navigation was restored. No form was submitted.
- Morarji 6.8 omits Training students only and shows 1–10 of 150 authorised Grade 5 rows, including Not recorded and known outcomes. Export CSV, Add CAC student and row Edit actions remain visible. No roster additions, outcome corrections or other programme saves/deletions were performed.

The browser was left on staging About in English with expanded navigation and no editing dialog. This staging pass covers Leadership desktop display and navigation only: it does not repeat branch Add/Edit dialog checks, signed-out link checks, CO/Teacher, mobile or Kannada acceptance, and does not claim console-log inspection. Earlier branch and component evidence retains its stated scope; fluent Kannada approval remains outstanding.

Only documentation is changed by this handover. Main remains `eeefb203e3cf385f04f5d34833addd3bd1553318`. Production, hosted database/data, Auth/configuration, permissions and feature gates remain untouched. Vercel thread statuses are owner-managed; separate auditor suggestions, offline entry and Morarji redesign remain deferred. No tracker changes are included in this documentation update.

## PR #58 Production deployment and Leadership acceptance — 16 December 2026

### Release identity and checks

The owner approved bringing staging into main. PR [#58](https://github.com/mass-org-data/mass-cac-dashboard/pull/58) merged staging head `7fc02ebe54013c7e03160f5ea6fcf39e332ca030` into main at `67f4f868af63092ed45fdd1cf0130cc29705f125` at 11:16:25 UTC (16:46:25 IST). It includes the reviewed interface, attendance, reporting, auditor and guide/link changes from staging and preserves the Vercel Analytics integration already on main. Earlier no-main/no-Production statements in this record are historical snapshots superseded by this explicitly approved release.

Fresh frontend and portable-sql checks passed on the combined PR merge result (Actions `49783649781`) and on main (`49783874843`). The Vercel Preview build passed. Preview Comments remained red solely for seventeen unresolved owner-managed feedback threads; no Vercel thread was resolved or reopened.

The public Production domain initially still served an earlier Analytics branch build. Automatic approval review rejected a separate manual Production deployment until the owner explicitly approved deploying exactly `67f4f86` while leaving the database and held assessments untouched. The subsequent authorised deployment is Ready:

- Deployment: `dpl_6dbqQu8KsAyxdgaEEuZyDULfqtJ5`.
- Immutable URL: https://mass-cac-dashboard-jq4xjgj2z-mass-data-dashboard.vercel.app/.
- Production alias: https://mass-cac-dashboard.vercel.app/.
- Served `/release.json`: commit `67f4f868af63092ed45fdd1cf0130cc29705f125`, environment `production`, React UI and Supabase `pbkwpfdpdtelmvbkzgvx`.
- The known build-time `vercel.json` dirty flag remains in release metadata.

### Public and signed-in acceptance

Public checks passed: the sign-in page loads, Report Issues is orange and points to the approved Google Form with `_blank` and `noopener noreferrer`, and the pictorial MASS favicon returns HTTP 200 as SVG. No form was submitted.

The owner supplied a signed-in Production Leadership session. Direct checks on the public Production alias passed:

- Overview: scorecards and grade/gender/shift/attendance charts loaded without service-unavailable messages. Missing scheduled-day coverage remains an explained unknown rather than an invented low-attendance value. Repeated academic-year scorecard labels are absent.
- About: Purpose, Find the right page, Before you save and Read the figures correctly appear in order, with reporting-rule disclosures present. Report Issues retains its orange flag in collapsed navigation and its accessible new-tab label and approved destination. Expanded navigation was restored.
- Morarji 6.8: Training students only is absent; the authorised Grade 5 roster shows 1–10 of 408, including Not recorded outcomes. Export CSV and Add CAC student remain present. No membership or outcome was saved.
- Visits: academic-year, centre and shift filters remain, with no month filter. Annual totals and monthly/shift charts loaded; sections are 5.5 monthly chart, 5.6 shift chart, 5.7 officer table, 5.8 coverage table and 5.9 visit log after historical disclosure.
- Administration: User and Donor Management loaded Centre names alongside Active centres; donors use the selected 2026–2027 academic year. Manage Account opened with assignment/history details, including an account with no centre assignments, and closed without changes.
- Assessments: Start assessment entry opens with blank centre, shift and date. Continue is disabled until required selections are supplied. The form was cancelled without opening a roster or saving.
- Attendance: the existing Classroom form loaded a roster with sixteen students and zero marks selected. Session options remain Classroom, Holiday, Monthly Meeting and Activity Day; Important Day is correctly unavailable without backend support. Save remained disabled and the form was cancelled without saving.

The browser was left signed in on Production About in English, with expanded navigation and no editing dialog. These are Leadership display/navigation and no-save form checks only. They do not establish fresh Production CO/Teacher, mobile, Kannada, CSV-download, correction/deletion or console-log acceptance. Earlier Preview lifecycle evidence retains its own scope.

### Pending backend support and unchanged data

Read-only ledger inspection confirmed four reviewed migrations remain absent from Production:

1. `20261207170408_student_reports_and_combined_events.sql`.
2. `20261208063235_enforce_registration_grade_shift.sql`.
3. `20261209084207_important_day_attendance.sql`.
4. `20261214105241_all_centre_student_reports.sql`.

The files are now in main, but neither merging nor deploying frontend assets installs them. Capability checks hide unsupported student-report, combined-session and Important Day functionality. Full Preview feature parity requires separate approval for Production migration deployment with activation seal, canonical ledger entries and postflight verification. No backend grade/shift-enforcement parity is claimed from this frontend release.

Production's CSP still permits Preview toolbar hosts including `vercel.live`. This pre-existing configuration is unchanged between pre-release main `b5db8c8` and `67f4f86`; the strict-policy check did not pass. No security-header fix is claimed or included in this release.

No database migration, programme save/correction/deletion, Auth configuration, permission grant or feature-gate change was performed during this deployment or acceptance. The separately reviewed assessment-import work is independent: the 5,245 held rows remain untouched pending clarification. Vercel thread statuses and deferred offline entry, Google OAuth and non-CAC/Morarji redesign remain unchanged. This handover records the completed release through a staging-only documentation commit; it does not authorise further main, Production or database changes.

## Production migrations and three-role student-table acceptance — 17 December 2026

### Approved installation

The owner subsequently approved applying all four pending reviewed migrations to Production `pbkwpfdpdtelmvbkzgvx`, then checking student-level tables as Leadership, Cluster Officer and Teacher while preserving the held assessment rows. This supersedes the preceding pending-backend statements; the frontend remains PR #58's deployed `67f4f868af63092ed45fdd1cf0130cc29705f125` at https://mass-cac-dashboard.vercel.app/.

| Order | Canonical migration | Reviewed SHA-256, canonical LF |
| --- | --- | --- |
| 1 | `20261207170408_student_reports_and_combined_events.sql` | `ed826b128e2fd22e3269069314e25ca21773a37ae908f4991fd7d423785eef2b` |
| 2 | `20261208063235_enforce_registration_grade_shift.sql` | `580680bcb682a010a90b17e7009b9614368f4f24f6af4d44674c4c24f9501b7f` |
| 3 | `20261209084207_important_day_attendance.sql` | `785328dd78e500bb719b31017424e8b6b69214ff38375707233343ceffdd4708` |
| 4 | `20261214105241_all_centre_student_reports.sql` | `b28207c574263052e7099518876245a1e16213258d235e578670bb7b8d4711bf` |

Preflight confirmed these versions and APIs were absent from Production, with 75 existing ledger entries. Canonical statements matched the already reviewed Preview versions. A combined dry run included all four migration bodies, activation seals and canonical ledger inserts, with preservation guards, then rolled back. Independent readback confirmed the original 75 entries, no new API/table/Important Day codes and all sixteen original fingerprints restored.

The same reviewed changes were then installed in order, using one transaction per migration. Each transaction included its activation seal and canonical `supabase_migrations.schema_migrations` entry; counts advanced to 76, 77, 78 and 79. No provider alias or duplicate ledger entry was added. Postflight confirmed all four stored canonical statements and all four seals exactly match the reviewed files. Do not replay them.

### Security and preservation evidence

- All sixteen captured fingerprints matched after installation: children, private profiles, enrolments, assessment results, attendance records, CAC sessions, Morarji outcomes, academic profiles, staff, application users, user-centre assignments, operational access, centres, year-specific donors, import receipts and activation features. This checks existing stored rows and gate values; the reviewed Important Day lookup codes and new empty journal are intentional migration additions.
- New APIs are owned by `mass_core_owner`, use fixed `pg_catalog` search paths and grant execution to authenticated users while denying anon/service_role. The combined-session wrappers retain security-invoker mode; reviewed student-report and Important Day functions retain their reviewed security-definer mode. No staff scope grant or Auth configuration was changed.
- Children, enrolments, private profiles, attendance, assessment results and the new Important Day journal retain enabled and forced RLS. The grade-to-shift registration guard is present, and backend capabilities advertise student reports, all-centre reporting and Important Day support. Important Day journal/mark counts were both zero at migration postflight.
- Student deletion remained disabled throughout. The final read-only check after all role sessions found 2,465 assessment results and unchanged sorted-row fingerprint `c1740b372c9ea16d42bfeb1798b6c36d`; all four migration entries remain installed. The 5,245 held source rows were neither imported nor corrected.

### Fresh signed-in Production checks

The owner signed into each real Production role in the same dedicated verification tab. These are browser checks against the deployed frontend and live backend, without mocked responses or programme writes.

| Role and tested scope | Attendance 3.7 | Assessment 4.8 | Student profiles 2.5 | Morarji 6.8 |
| --- | ---: | ---: | ---: | ---: |
| Leadership, programme centres | 2,654 rows | 2,654 rows | 2,654 rows | 408 Grade 5 students |
| Cluster Officer, Sample - Kirti and Sample - Mass | 26 rows | 26 rows | 26 rows | 2 Grade 5 students |
| Teacher, Sample - Kirti only | 19 rows | 19 rows | 19 rows | 1 Grade 5 student |

Counts are the visible table results for those accounts and selected periods/scopes, not population totals to add across roles.

- Leadership: both new student tables display a Centre column with All centres selected. Ten-row paging returned different records. Attendance narrowed to Alagwadi's 38 rows and centre sorting passed; Assessment centre-name search returned the same 38 scoped rows. No-match searches retained their search controls, and clearing recovered the full results in Attendance, Assessment and Profiles. Profiles paging passed. Morarji loaded all 408 authorised Grade 5 students without the training-only checkbox and retained the session after reload; Morarji paging/search was not repeated in that Leadership pass.
- Cluster Officer: the centre picker exposed only All centres and the two assigned sample centres, excluding the Leadership test centre Alagwadi. Attendance and Assessment page-two rows stayed within those assignments. Both tables and Profiles passed paging, no-match search and recovery. Narrowing Attendance or searching Assessment/Profiles for Sample - Kirti returned 19 rows. Morarji's two rows belonged to assigned centres; student-ID search returned one match, no-match search retained controls and clearing recovered both. Admin/donor navigation and CSV controls were absent on checked pages.
- Teacher: no centre selector is exposed on the checked pages. All nineteen rows across both pages of Attendance, Assessment and Profiles were checked and belonged to Sample - Kirti. Searches for Sample - Mass returned zero rows; clearing recovered nineteen. Morarji showed one scoped Grade 5 student, returned zero for the known other-centre synthetic student ID and recovered after clearing. Visits, Admin, donor navigation and CSV controls were absent. The expanded all-centre APIs did not broaden this account's visible scope.

Leadership and CO signed out to switch roles. The final Teacher verification tab was closed; confirmed Teacher sign-out is not claimed. Filters/searches were cleared after the checks. No entry, membership, outcome, correction or deletion was saved, and no CSV was downloaded. Browser-control timeouts affected optional final About/session-cleanup actions; they do not establish an application failure or a successful console-log check.

### Acceptance limits and documentation boundary

This completes the three-role student-table read/display, paging, search and visible-scope checks. It does not claim fresh Production Important Day or combined-session save/reopen/correction/deletion tests, direct foreign-centre RPC denial, mobile/Kannada acceptance or browser-console acceptance. Existing reviewed SQL/security and Preview lifecycle evidence retain their separate scope; no broader write rehearsal is implied.

The Production CSP issue remains unchanged, as do Vercel thread statuses and deferred offline entry, Google OAuth and non-CAC/Morarji redesign. This update only records the completed migration and acceptance work in staging documentation. It makes no further main, deployment, Production data, gate or held-assessment changes.
