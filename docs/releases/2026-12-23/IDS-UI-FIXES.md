# IDS interface fixes — 23 December 2026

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
