# IDS interface fixes — 23 December 2026

## Current release status

PR [#59](https://github.com/mass-org-data/mass-cac-dashboard/pull/59) merged the fixes into staging; PR [#60](https://github.com/mass-org-data/mass-cac-dashboard/pull/60) subsequently released staging to main and Production at `4c4c2ef606601391398cb5f7f501abbdc20b682b`. The three-role Preview checks and the scoped Production Leadership All centres/Teacher checks below are complete. The final presentation is **text colouring across applicable rows with normal zebra backgrounds**. Earlier branch-only, open-PR, coloured-background, pending-acceptance and main/Production-untouched statements remain historical snapshots, superseded where stated by the later acceptance sections. The current documentation-only follow-up targets staging and changes no Production data or held assessment rows.

Branch: `codex/ids-ui-fixes-dec23`, created from remote staging `1fa0d42`. The separate historical-visit provenance branch and unrelated edits in the primary checkout are excluded.

## Implemented changes

- Shared `MetricBands` helper applies the requested red, orange, light-green and dark-green bands to whole assessment/student-performance rows and student-attendance rows based on present days. It also covers centre/register average-score columns in Assessments, Overview and Annual Donor Summary. It preserves visible numbers, sorting, calculations and requests. Missing, non-finite, negative or out-of-scale scores remain uncoloured; recorded zero is red. Fractional scores use the next band's lower boundary (9, 16, 21) without rounding the underlying observation. Attendance uses integer **present days**, never attendance percentages, absent/leave days or aggregate centre person-days. Scores with a different maximum are not treated as /25 scores.
- Attendance form keeps shift/date side by side on narrow screens, uses full-width rows for longer session/centre fields, and retains the desktop two-column structure. Date inputs can shrink within the grid. Smaller mobile table padding leaves room for adjacent 44px P/A controls. Wide rosters remain within their own scroll area. Saves, corrections, deletion, drafts, session types and scope are unchanged.
- Report Issues uses the navigation theme's muted text, brand hover/active background and visible brand focus treatment. Its URL, accessible label, expanded/collapsed behavior, new tab and `noopener noreferrer` are unchanged.
- Centre-to-donor assignment still uses the authoritative centre/academic-year relationship and existing protected Administration API. Donor selection is disabled until a centre is chosen. Submission rejects centres/donors that are no longer active. Catalogue editing is disabled while save-triggered readback is pending so another edit cannot start with the previous version. Existing assignments, inactive historical donors, zero-centre donor rows and selected-year reporting remain supported.
- Enter Marks lookup clears the selected centre ID when the user types a new query; Continue stays disabled until an actual authorised option is selected. Reopening search replaces the displayed label rather than appending to it. Options render inside the dialog's scroll area; keyboard highlighting scrolls only the option list. Escape first closes the lookup. Teacher's single assigned centre remains read-only. Server validation and centre/date association remain unchanged.
- Visits 5.5 measures available card width instead of limiting the SVG to 448px. Its plot height and label sizes remain stable during resize. Morarji 6.6 distributes year groups over the actual plot width instead of using fixed offsets that leave groups bunched on the left. Dense plots scroll inside their card on small screens. Existing compact height, values, axes, legend, unknown/zero semantics, filters and queries are preserved.

## Causes and limits

The lookup had two concrete problems: a changed search string could leave the old selected ID valid, and an absolutely positioned option list could be clipped by the modal scroll container. A wrapping label also included the interactive options; the input now has a separate associated label.

The donor backend already enforces centre/year uniqueness and versioned, audited writes. No database persistence defect was reproduced. The verified UI gaps were that an old catalogue remained editable while refreshed assignments were loading, and donor selection could precede centre selection and then be overwritten when the centre changed. The new guards address those paths. A separate hosted-data discrepancy would need its centre, academic year and expected donor identified.

Chart 5.5 combined a fixed 380-unit viewBox with `max-w-md`. Chart 6.6 computed a minimum overall width but positioned groups using an unrelated fixed group width. Both now use container-based geometry without changing the reporting data.

## Verification

- Full React suite: 313/313 passed with `--maxWorkers=2`. A subsequent focused run, including one additional inactive-donor regression, passed 65/65. An unrestricted concurrent run hit widespread 5-second test timeouts; limiting workers passed without increasing assertion/test timeouts.
- Frontend suite: 127/127 passed. Lint, static checks, web typecheck and production build passed. Existing optional-canvas and large-bundle warnings remain.
- Portable SQL suite passed, including 1,440 calculation parity cases, the Administration catalogue/credential security tests, centre/year assignments, Morarji, Important Day and scoped all-centre student APIs. No SQL change was required.
- Isolated headless Chrome fixtures passed at 320, 390, 768 and 1360px: chart width, readable label scale, changed values, no page overflow, aligned shift/date and P/A controls, 44px controls, and centre selection for Leadership, Cluster Officer and Teacher fixtures. Teacher cannot choose another centre. Donor assignment save/reopen produced one versioned request and showed the saved donor. No browser console/page errors. Run with `npm run test:ui-feedback:browser` and an installed Playwright browser or `MASS_CHROMIUM_EXECUTABLE`.
- Real hosted Preview acceptance is not claimed by these synthetic browser checks. No hosted programme records were written, and no schema, Auth, feature gate, Vercel configuration, main/Production or held assessment data was changed. No PR merge or Vercel-thread status change.

## Published Preview

Functional commit `ac16b33549db04d102022859a55e275788f4c144` is pushed. Vercel reports deployment `dpl_C6rqLZDFspBBmpihjt18b9X1YtnX` Ready at https://mass-cac-dashboard-jd76rin2i-mass-data-dashboard.vercel.app/ and GitHub's Vercel status is successful. Deployment metadata matches the feature branch and functional commit. No PR is open for this work; no new PR workflow CI result is claimed. Protected signed-in hosted acceptance remains pending. The following documentation-only commit records this evidence without changing the deployed functional tree.


## Whole-row formatting follow-up

The owner clarified that bands must cover the complete row across the application. `DataTable` now accepts a row-style callback; coloured rows replace zebra striping rather than competing with it. All Assessment tables (4.6 centre averages, 4.7 saved-register averages and 4.8 student scores) use their own score value. Enter Marks also colours each student's draft row immediately as marks change, retaining validation-error highlighting. Overview and Annual Donor Summary retain score-based formatting across the entire row. Student attendance 3.7 colours the entire row using present days. Cell-only badges were removed.

The owner explicitly confirmed that Attendance centre summaries and session-register tables remain neutral because their totals count marks/students rather than days per student. No thresholds were invented for those different units. Missing/invalid values remain neutral. Dark-green rows preserve readable inherited text, metadata and edit buttons; white marks inputs retain their own readable foreground.

Follow-up verification: full React suite 315/315; web typecheck and build passed. The Chrome fixture suite passed all existing responsive/role checks plus whole-row backgrounds, white text including metadata on dark green, neutral missing values and contained tables at 320px and 1360px. No hosted data/schema, permissions, gates, main or Production change. Published to the same feature branch; protected signed-in hosted acceptance is still separate from these synthetic checks.

## Text-colour clarification — supersedes row backgrounds

The owner's latest direction changes the letters rather than the row fill. Conditional formatting now applies red, orange, readable lighter green and dark green to text across each applicable row, retaining the standard white/paper zebra backgrounds. Metadata, edit buttons and marks inputs inherit the row's text colour. Existing validation-error highlighting remains separate. Band thresholds, table coverage, unknown-value treatment and the agreement to keep Attendance centre/session summaries neutral are unchanged.

Full React suite passed 315/315, web typecheck and build passed. Chrome fixtures passed responsive/role checks and confirmed unchanged background striping, inherited text colours, neutral missing records and at least 4.5:1 foreground/background contrast for all four bands at mobile and desktop widths. No data, schema, permissions, feature gates, main, Production or Vercel-thread status changes.

## Staging merge and hosted acceptance — 23 December 2026

The owner approved merging PR #59 into staging and verifying all three roles. GitHub recorded the merge at 11:05:33 UTC on 23 December, creating `46254a830edbe61a3457208f431e3bf71b66ec1a` from feature head `cd1a9e4667b2d05525021190a4d0a995b2b3a804`. The merge tree equals that tested head. The pre-merge checks passed: `frontend` and `portable-sql` in [CI run 51315708881](https://github.com/mass-org-data/mass-cac-dashboard/actions/runs/51315708881), Vercel and Vercel Preview Comments. No new post-merge staging Actions run is implied by those results.

Vercel reported `dpl_3PiyPkKynmKuFbem85MJ7TXQXnf9` Ready at https://mass-cac-dashboard-g0zmbulr8-mass-data-dashboard.vercel.app/. Protected reads of this deployment and https://preview-mass-cac-dashboard.vercel.app/ returned release metadata identifying the exact merge and Preview Supabase `nilzfsahxoxibvrwsqkd`.

### Signed-in results

Fresh Leadership, Cluster Officer and Teacher sessions used the existing Preview test accounts. No private student identities or credentials are included in this record.

| Area | Hosted evidence |
| --- | --- |
| Sign-in, navigation and reporting link | All three roles signed in with the correct role label and navigation. Report Issues retained the navigation theme, approved destination, new-tab opening and `noopener noreferrer`. Administration remained Leadership-only; Visits remained unavailable to Teacher. |
| Assessment centre lookup and form context | Leadership/CO started with a blank centre lookup; no-match searches disabled Continue and selecting an authorised option restored valid context. Teacher's assigned centre remained read-only. Shift/date requirements and form cancellation passed. No assessment was saved. |
| Leadership assessment empty state | All four inspected exam rounds had no visible assessment table rows in that Leadership account's scope. This verifies empty-state handling, **not populated saved-score rendering for Leadership**. No records were created to fill the gap. |
| CO saved assessments | F3 showed 9 centre rows and 10 register rows with recorded averages, plus 10 student rows including 8 recorded scores. Text-band classes and normal row backgrounds passed. |
| Teacher saved assessments | F1 showed 1 centre row and 4 register rows with recorded averages, plus 10 student rows including 7 recorded scores. Text-band classes and normal row backgrounds passed within Teacher scope. |
| Student Attendance | Each role displayed 10 visible student rows. Recorded present-day values numbered 9 for Leadership, 10 for CO and 10 for Teacher; applicable text bands passed. Missing values and Attendance centre/session summary rows remained neutral. These are visible-page counts, not database totals. |
| Mobile Attendance form | At 320px, shift/date stayed on one row and the dialog/page had no horizontal overflow. Teacher had no editable centre selector. Forms were cancelled. |
| Donor assignment | Leadership opened Donor Management and the assignment modal. Donor selection was disabled until a centre was chosen; existing assignment display and the unchanged-value disabled-save guard passed. The modal was cancelled; no hosted donor save/reopen lifecycle is claimed. |
| Charts | Visits 5.5 and Morarji 6.6 filled the available plot width with stable label scale for Leadership/CO. Teacher's Morarji chart showed its scoped empty state; Visits stayed hidden. A retained Visits URL rendered Teacher's authorised Overview. |

No page errors or failed application responses occurred during the complete three-role pass. These were read/display and cancelled-draft checks, not a console-log audit, hosted write lifecycle rehearsal or fresh direct foreign-centre RPC denial suite. Full boundary, text-contrast and donor save/reopen evidence remains the separate local synthetic coverage above. The verification harness blocked programme mutation requests and Production requests; browser contexts were closed after checks, without claiming an explicit sign-out lifecycle test.

### Release boundary and documentation follow-up

No programme record, held assessment row, database schema, Auth configuration, permission, feature gate or Vercel thread status changed. Main remained `67f4f868af63092ed45fdd1cf0130cc29705f125`; Production was untouched. No additional migration was required for these interface fixes. Offline entry, Google sign-in and non-CAC/Morarji redesign remain deferred.

The owner subsequently authorised updating this record and `AGENTS.md`, then committing and pushing those two documentation files directly to staging. The accepted functional Preview is the merge deployment above; the ensuing documentation-only commit does not constitute another signed-in acceptance run.

## PR #60 Production release and acceptance — 23 December 2026

### Merge, CI and deployed identity

The owner explicitly approved merging staging into main and required checking the previous Overview Unavailable incident before release. PR [#60](https://github.com/mass-org-data/mass-cac-dashboard/pull/60) merged staging `19d6e8bd954837b348ab9013c5ececc78da855a9` into main at `4c4c2ef606601391398cb5f7f501abbdc20b682b` on 23 December at 11:48:53 UTC.

Release PR [CI run 51324173255](https://github.com/mass-org-data/mass-cac-dashboard/actions/runs/51324173255) and main [CI run 51324818335](https://github.com/mass-org-data/mass-cac-dashboard/actions/runs/51324818335) passed both `frontend` and `portable-sql`. Vercel's deployment check passed. The separate Preview Comments check remained red with 17 unresolved owner-managed threads; no thread was resolved/reopened and no check override was used. Do not describe every review/status indicator as green.

Production deployment `dpl_3o26jfH8h7cvC6bfQ8KR8V1K7gTk` is Ready at https://mass-cac-dashboard-ae99ryr5z-mass-data-dashboard.vercel.app/. The public alias https://mass-cac-dashboard.vercel.app/ returned HTTP 200 release metadata identifying the exact main merge, environment `production`, mode `live` and Production Supabase `pbkwpfdpdtelmvbkzgvx`. Staging remained at `19d6e8b` during the release.

### Database compatibility and previous timeout

The staging-to-main diff contained no SQL migration, Edge Function, API contract, runtime configuration, Auth, feature-gate or Vercel configuration change. Read-only Production catalogue/ledger checks confirmed the Overview hash-join fix `20261203120000_daily_coverage_hash_join.sql` and the already-installed migrations `20261207170408`, `20261208063235`, `20261209084207` and `20261214105241`. The required reporting, student-table and Administration functions were present. No migration was applied or replayed for this release.

The prior incident cancelled all-centre Overview reads at the `authenticated` role's 8-second statement timeout. Before merging, the optimized daily-coverage step was run against Production data in a read-only transaction with the same transaction-local 8-second limit: 2,680 current enrolments, 1,379.5ms compute time. This benchmark covers the formerly expensive step, **not the complete authenticated Overview API call**. The installed `reviewed_chart_metrics` definition still contained the materialized scope/classroom-mark join; its fingerprint remained `2f5a1c060056ef74488c181cab5919d4` after deployment. The role timeout was not raised. Reviewed reads stayed enabled and student deletion stayed disabled.

### Production browser checks

| Scope | Observed result |
| --- | --- |
| Leadership All centres | After the owner signed in, verified Leadership, Programme centres, All donors, All centres and academic year 2026–2027. Loaded 92 centres, 2,654 students, 1,560 girls, 1,094 boys, 30.5% scoring above 20 in F2 and a 20.4/25 average exam score. The grade/gender/shift/monthly charts and centre comparison populated. |
| Fresh all-centre reload | Refreshed the page to repeat the previously failing scope. Once loaded there were zero Unavailable cards, zero busy sections, four chart SVGs and ten visible centre-comparison rows. No captured console errors. The earlier all-centre timeout did not recur in this check. |
| Missing coverage | The low-attendance card's dash retained its explicit December scheduled-day coverage explanation. It is an unknown-data state, not an Unavailable/service error. No attendance was inferred or created to fill it. |
| Teacher Overview | The existing Teacher session was refreshed after deployment. The assigned scope showed 19 students with populated cards/charts, zero Unavailable cards and no captured error logs. The centre comparison used coloured text on its normal white background. |
| Teacher Attendance | Read-only inspection showed 6 saved-register rows and 1 centre-summary row without conditional bands. The visible ten-row student page had 6 recorded values text-banded. Restricted centre/navigation scope remained intact. |
| Teacher Assessments | The centre table had 1 text-banded row and the saved register had 6 text-banded rows. The inspected ten-row student-score pages contained Not recorded values and remained neutral. Do not claim a populated student-score palette check from these Production pages; separate local/Preview evidence covers recorded-score boundaries. |

These checks used real signed-in Production sessions and UI reads only. No programme save, correction, deletion, import or donor assignment was submitted. They do not constitute a fresh direct foreign-centre RPC denial suite or a new CO Production browser check. The earlier three-role Preview acceptance and Leadership Preview assessment empty-state record retain their own scope; they must not be relabelled as three-role Production acceptance.

### Preserved state and documentation handover

No Production programme data, held assessment rows, database schema, permission, Auth configuration or feature gate was changed. Student deletion remains disabled. Offline entry, Google sign-in and non-CAC/Morarji redesign remain deferred, and Vercel thread statuses remain owner-managed.

The owner authorised this Production handover to be added to `AGENTS.md` and this record, then committed and pushed to staging only. That documentation commit must not update main, promote another Production deployment or alter Production/held data. The accepted Production application commit remains `4c4c2ef606601391398cb5f7f501abbdc20b682b`.
