# Overview 1.6 and 1.7: zero and unknown values

The owner requested that real calculated zeroes display as `0`, while unavailable observations remain `—`.

- 1.6 retains the approved Activity Day attendance rate. Recorded ADA marks with no ADP produce `0.0%`; no ADP/ADA denominator produces `—` with an explicit missing-data explanation. Imported monthly activity responses remain a separate dataset and are not silently converted into dated attendance.
- 1.7 replaces the hard-coded unavailable state with the existing server's below-15-day classification. It uses the latest month with eligible classroom attendance within the selected year and scope, identified from the monthly attendance series (including a real 0% month). The card identifies the month, classified population and unknown population. No classifiable records remain `—`; a classified count of zero displays `0`.
- The monthly classification request preserves centre/donor scope and operational shift/grade/gender filters. It never applies the monthly threshold to cumulative annual attendance. Late responses are discarded when the selection changes.
- Report cache keys now include the reporting window. The older-backend monthly trend fallback clears the annual window before requesting each month.
- No Supabase schema, facts, grants, roles, feature gates or calculation definitions change.

## Evidence

Read-only Production inspection on 1 December 2026 found zero Activity Day attendance records and zero scheduled-class calendar entries in 2026–27. Consequently both cards are legitimately unknown for that year until their required data is recorded; ordinary classroom marks do not prove complete scheduled-day coverage. The signed-in Production browser showed the existing hard-coded 1.7 state and 1.6's misleading “0 out of 0” hint before the fix.

Local validation: web typecheck; 247 web tests; 127 frontend tests; lint; syntax checks; build; and diff whitespace checks passed. Regression cases cover recorded zero engagement, absent Activity Day data, classified zero low-attendance students, unclassifiable records, latest recorded month with a 0% rate, and annual/monthly cache and fallback separation.

The release audit flagged the existing development-only `cross-spawn` 7.0.6 dependency. The lockfile updates it to 7.1.2 within ESLint's declared range; the high-severity audit gate now passes (three existing moderate findings remain). Runtime dependencies are unchanged.

Release branch: `fix/overview-missing-zero`, based on the current Production release `f4d0e9d` and the latest staging release-record commit `050718a`. Rollback is a frontend commit revert; no database rollback is required.
