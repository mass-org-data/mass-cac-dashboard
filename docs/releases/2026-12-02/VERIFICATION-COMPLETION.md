# Verification follow-up: confirmed class schedule

The owner confirmed that Aralimatti and Avaradi have classes Monday-Friday, Saturdays are activities, and April-June 2026 had no classes. April-September visit records do not exist. Missing joining dates use the owner's confirmed 1 June 2026 date; no documentary evidence was supplied. Morarji pass results do not exist. Teacher verification cases were removed from the requested scope.

## Reporting change

`20261202152253_confirmed_weekday_low_attendance.sql` supplies the missing schedule to `reviewed_chart_metrics`' below-15 classroom-day classification, only for these two named centres in academic year 2026-27. Explicit calendar entries override the fallback. Saturdays/Sundays and April-June are not classroom days. A missing required weekday mark keeps that student unclassified. Other centres and later years retain the existing unknown-calendar behavior.

The migration does not rewrite historical Saturday P/A marks as Activity Day facts, invent activity subtypes, alter attendance percentages or change other report fields. The Attendance page's recorded-day bands remain separate from the Overview's calendar-completeness classification.

Preview installed the patch under provider receipt `20261202152627`; Production under `20261202152736`, both named `confirmed_weekday_low_attendance`. The provider receipts reference the canonical source file above. Both stored function definitions have MD5 `1be76d3d6a8559533aae266394939106` (previously `943f35e50235316d591463cf5f8a2bf9`). Owner, signature, security-definer flag, fixed search path, ACL, staff-session check and activation guard are preserved. Feature gates are unchanged; Production student deletion remains disabled.

The first attempt included the broad repository seal and was rejected by automatic approval review. The successful materially narrower installation replaced only this already-guarded reporting function, retaining its existing seal and permissions. No broad reseal was run.

## Evidence

The complete isolated portable PostgreSQL suite passed, including 1,440 independent calculation parity cases. New cases cover rollback, unrelated-centre behavior, weekday completeness, weekend exclusion, one missing weekday, explicit non-class exceptions, anonymous denial, and equality of every report field outside `bands`. Lint, syntax checks and frontend tests passed. Hosted read-only RPC checks use an existing governed Leadership subject with the authenticated database role; they do not constitute an end-to-end account login test.

| Centre | Month | Classified | Unknown | Below 15 classroom days |
| --- | --- | ---: | ---: | ---: |
| Aralimatti | July | 31 | 1 | 5 |
| Aralimatti | August | 31 | 1 | 9 |
| Aralimatti | September | 31 | 1 | 7 |
| Aralimatti | October | 31 | 1 | 7 |
| Avaradi | July | 34 | 0 | 3 |
| Avaradi | August | 17 | 17 | 0 |
| Avaradi | September | 34 | 0 | 4 |
| Avaradi | October | 33 | 1 | 2 |

An independent SQL calculation agrees with all eight scoped API results. November has no complete student records in either centre; the current Overview uses November and must remain unavailable, not show zero or silently fall back to October. Signed-in Leadership browser checks confirmed the incomplete-November message, October Aralimatti attendance 83.4%, preserved historical register rows, and the Annual Donor page's lack of a reporting cutoff control.

Read-only Production evidence also confirms zero April-September visit rows in both operational and imported history; F1/F2 score counts 31/31 for Aralimatti and 34/34 for Avaradi; zero F3/F4 scores; two historical 2025-26 Morarji memberships per centre with no known pass outcomes; and no detailed training-attendance destination.

## Verification status discipline

Keep numeric matches distinct from verified missing data and verified product limitations. The existing 1,259/1,347 numeric match rate is 93.5%, not 100%. Confirmed unknown attendance remains unknown. Historical October cutoff controls and detailed Morarji training attendance remain product limitations, not resolved capabilities. The remaining live Cluster Officer sign-in/UI case cannot be certified from the Leadership browser or database role simulation.

Rollback: install `supabase/rollbacks/20261202152253_confirmed_weekday_low_attendance.sql` as a separately reviewed migration. It restores the previous join and preserves source facts and the forward migration receipt.
