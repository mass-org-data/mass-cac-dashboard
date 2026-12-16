# Academic-year Visits on Preview

Feedback `x55GIQ6lq7ky` replaces the Visits month filter with the selected academic year. The page defaults to the year containing today, retains centre, officer and shift filters, and shows recorded visits across elapsed months. An April–March bar chart follows the scorecards. Months without evidence and future months retain unknown values.

The existing scoped monthly coverage API remains authoritative for historical/dashboard deduplication and source counts. Monthly requests run through a two-request queue. Centre coverage includes the month, and scorecard 5.4 counts centre-months meeting their monthly target. The officer target sums monthly targets across elapsed months. Visits from different months cannot satisfy a monthly target together. The visit log and historical disclosure use the selected year and filters. Saves and deletions refresh the annual view.

This frontend release reuses the installed APIs and requires no database migration or Auth configuration change. It includes the previously verified Preview work at `ba5edea`. Production deployment is outside this release.
