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
