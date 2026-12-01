# Historical activity and visits in the main reports

The owner requested that imported activity and visit evidence feed the dashboard cards, rather than being restricted to the historical disclosures.

## Reporting behaviour

- Overview 1.6 and the centre comparison use dated Activity Day ADP/ADA records together with imported monthly activity Yes/No responses. Present/Yes divided by known marks gives the rate. Unknown responses remain outside the denominator. The card identifies source months, included monthly responses and unknown blanks. Centre, donor, academic year, shift, grade and gender scopes are preserved. The annual donor activity card/table use the same combined calculation through the compatibility API.
- A dated activity register takes precedence over the same child's monthly centre/shift/subtype slot. The immutable monthly evidence retains its original month and never receives an invented event date.
- Visit cards 5.1–5.4, paged officer/centre tables 5.5–5.6 and the new 5.8 shift chart use one combined coverage report. It includes operational visits marked Completed and dated historical source entries. Labels say recorded visits; source counts distinguish completed dashboard records from historical entries whose completion status is unknown. Planned/cancelled operational visits stay outside achieved counts.
- Matching centre/officer/date/shift visit entries count once, with the operational record taking precedence. The target is two Morning plus two Evening; a selected shift evaluates that shift's target of two. The paged officer table respects the officer filter. Read access remains centre-scoped; historical assignments do not grant login or operational write authority.
- No observed records remain unknown. Known zero activity rates, shift counts or achieved-target counts display zero. Classroom low attendance remains a classroom-only measure.
- The existing visit log retains operational edit/delete/audit semantics. Historical detail remains source evidence. Saving or deleting a dashboard visit clears the service's coverage cache as well as the backend read cache.

## Validation and release

Local validation passed: 251 web tests; 127 frontend tests; typecheck; lint; syntax checks; build; high-severity audit threshold; portable PostgreSQL regression suite including a rollback-only rehearsal, historical/dated overlap, unknown-response exclusion, grade filtering, card/table agreement, anonymous denial, foreign-centre denial and private raw evidence. Three pre-existing moderate development dependency findings remain.

Migration: `20261201073922_historical_reporting_cards.sql`, with the activation seal inside the installation transaction. Existing API ACLs and feature gates are preserved. Preview installation and function-owner/search-path/ACL postflight passed. Provider migration versions are recorded by the hosted migration service; the SQL source filename identifies the reviewed payload.

Production reporting definitions were captured before installation in `supabase/rollbacks/20261201073922_historical_reporting_cards.sql`. Revert the frontend before restoring those definitions through a new reviewed migration; retain the original ledger entry. No facts or table structures are rewritten.

Production baseline: 107,529 attendance records; 2,374 assessments; 2,639 monthly activity rows; 255 historical visit entries; 11 dashboard visit records. October source evidence yields Aralimatti 102/124 = 82.3% activity engagement and Avaradi 109/136 = 80.1%. The two centres each have two Morning and two Evening October historical visit entries. Production postflight will compare the same fact counts and feature-gate snapshot, verify the deployed commit, and check these values in the signed-in dashboard.
