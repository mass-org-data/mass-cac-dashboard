# Accepted auditor suggestions — implementation review

Source: [Auditor Suggestions](https://docs.google.com/spreadsheets/d/17wm6AJPVK_asYDVm4tDC-rDQ1UkViyLbKKX3fY3HMKI/edit?gid=81214026#gid=81214026), read 14 December 2026. 32 Accepted, 4 Declined and 4 Hold decisions. Row numbers below refer to that tab. Only Accepted items were changed; existing working behaviour is retained.

Branch: `codex/accepted-auditor-suggestions`, based on staging `9a9324970fe1d06c568953c918cd84925beefd10`. The supplied preview alias serves staging. These changes are local and have not been published or merged. An automatic approval review rejected the public GitHub push because public publication was not explicitly authorised; no alternative publishing route was attempted.

| Sheet row | Accepted suggestion | Implementation / remaining limit |
| --- | --- | --- |
| 2 | Overview periods | Academic year shown on every card; low attendance identifies its month and the score threshold identifies F2. |
| 3 | Low attendance clarity | Both views explicitly explain their existing difference: Overview below 15 days with complete scheduled coverage, Attendance below 10 recorded days. Missing data is not absence. No threshold or calculation changed. A single common threshold would need a programme decision. |
| 4 | Teacher Overview centre | The sole assigned centre is displayed as fixed text. |
| 5 | Overview number alignment | Shared scorecard value row no longer moves downward with long hint text. |
| 6 | Profile edit focus | Focus goes to the heading while the profile loads, rather than Delete. |
| 7 | Profile field requirements | Required/optional labels reflect the existing validation; generated/read-only context stays read-only. |
| 8 | Conditional Class 10 question | PENDING: the accepted wording explicitly requires confirmation with MASS. No applicability rule was supplied, so visibility and stored results remain unchanged. |
| 10 | Safe student deletion | Typed-name and associated-record warnings preserved; no deletion API or gate changed. |
| 12 | Attendance register position | Register moved directly below the scorecards; its existing references, paging and action are retained. |
| 13 | Attendance context | A persistent session summary shows centre, type, shift and date while the body scrolls. |
| 14 | Attendance Save / Cancel | Controls sit outside the scrolling body. |
| 15 | Disabled Save explanation | Remaining-student count or the applicable existing validation message is visible. |
| 16 | Teacher Attendance centre | Assigned centre appears as fixed text in the editor and filter area. |
| 18 | Assessment action | Enter Marks moved to the top of the page. |
| 19 | Assessment context | Heading, round and centre/shift/date summary remain outside the scrolling roster body. |
| 20 | Inline marks validation | Immediate inline feedback only for Leadership, as edited by the owner. Existing score limits and server validation remain for every role. |
| 22 | Plain assessment messages | Retest copy explains editing the existing result and asking Leadership; uniqueness rules unchanged. |
| 24 | Visit centre selector | Dialog focuses its heading so the centre dropdown does not open automatically. |
| 25 | Compact visit details | Feedback and next action expand in their cells. Original sort/search/CSV values preserved. |
| 26 | Visit actions | Routine Record action retains its original placement (moving it was on Hold). Destructive action remains distinct, styled red and confirmed separately. |
| 28 | Morarji membership / restrictions | Eligible list displays Already added or a read-only/access explanation instead of empty cells. Existing Select behaviour is preserved; the held Add workflow redesign was not implemented. |
| 29 | Morarji unsaved changes | Cancel, Close and Escape confirm before discarding changed outcomes. Saving remains protected. |
| 30 | Morarji outcome sequence | Applied → Appeared → Passed and Not Recorded, plus downstream-clear confirmation, preserved. |
| 31 | Unavailable Morarji actions | Read-only records explain that Leadership can check eligibility/access. No new programme feature or gate introduced. |
| 32 | Donor scorecard alignment | Shared scorecard layout used. |
| 33 | Donor periods | Each card carries academic-year context. |
| 34 | Donor methodology | Detailed calculation notes available in an expandable section; centre-mean hint shortened. |
| 35 | Donor table / CSV access | Compact table and existing Leadership-only export gates preserved. |
| 36 | Admin centre lists | User and Donor rows show count, first two centres and Show All disclosure. |
| 37 | Admin secondary actions | Centre/Donor editing remains visible; secondary actions in More Actions disclosure. |
| 38 | Admin names | Wrapping and bounded minimum widths for centre, donor and assigned staff names. |
| 39 | Admin destructive actions | Deactivation and ending assignments visually distinguished from routine editing; existing confirmation and authorization preserved. |

Held: rows 23, 27, 40, 41. Declined: rows 9, 11, 17, 21. Decisions and user text in the spreadsheet have not been edited.

No database, Auth, permission, API contract, feature-gate, Production, Vercel configuration or Vercel comment-status change. No hosted programme record was saved, edited or deleted.

## Validation

- React web suite: 274 tests passed (37 files), including new Morarji discard-confirmation and Leadership inline-mark tests.
- Existing frontend suite: 127 tests passed.
- TypeScript, lint, static module checks and build passed.
- Known build chunk-size warning remains.
- Local Chromium visual run could not launch: `/usr/bin/chromium` exists but its underlying executable is absent. No desktop/mobile visual acceptance is claimed.
- Hosted preview visual / save acceptance pending publication. Broad all-role/Kannada/save verification is on Hold in the owner's review table; no claim of fresh hosted save or permission verification is made.
- New Kannada copy is machine-drafted and needs fluent review, as the repository's existing policy requires.


## Publication and staging acceptance — 14 December 2026

This supersedes the earlier local-only/publication-blocked status. The owner explicitly approved public publication, deployed checks and a staging merge. Git command-line publication lacked credentials, so the authenticated GitHub connector published the same reviewed source tree (only one blank line in AGENTS.md differed from local). PR #53 merged into staging at 5836a0b2c4eafbbd951335222ff7a06668d1a198; reviewed head 3fded2b8240c7ad4d2a9460f6e4d37c25f2812fc. Frontend, portable-sql, Vercel and Preview Comments checks passed. The branch deployment was Ready at https://mass-cac-dashboard-d61ojv9ln-mass-data-dashboard.vercel.app/.

Direct browser checks on https://preview-mass-cac-dashboard.vercel.app/ reused the existing Cluster Officer session. Served release.json confirmed the exact merge SHA, preview environment and Preview Supabase nilzfsahxoxibvrwsqkd. The known build-time vercel.json dirty flag remains. Overview numbers aligned and reporting periods were present; Attendance register precedes charts, session summary and Save/Cancel stay visible with an independently scrolling body, and remaining-student wording is present. Edit Student focused the heading rather than Delete. Enter Marks is at the Assessment page top. Visit dialog focused the heading and the centre list stayed closed. Morarji Cancel prompted for changed outcomes; declining discard retained Not Recorded, then accepting discard closed without saving. No programme writes were made. These checks used the CO desktop session; no fresh hosted Leadership, Teacher, phone, Kannada or save/reopen acceptance is claimed. Browser logs included extension metadata errors, so no blanket zero-console-error claim is made.

The Vercel fetch helper was blocked because it could create a temporary share link. No share link was created; read-only release verification used the existing browser session instead. Production, hosted data, database schema, Auth, permissions, gates, Vercel settings and owner-managed comment statuses remain unchanged. Class 10 applicability still awaits MASS confirmation. This documentation-only acceptance update does not change runtime code.
