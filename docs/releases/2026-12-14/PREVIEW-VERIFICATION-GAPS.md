# PR52 verification-gap closure

Scope: tracker rows85,86,92–94,101–103 and the scoped combined-session rehearsal in row53. The owner authorized all-role protected Preview checks, fixing regressions, tracker updates and keeping PR52 open. Deferred requirements, main and Production remain outside this work.

## Deployment and change

Initial acceptance used protected deployment https://mass-cac-dashboard-ke1cfmu76-mass-data-dashboard.vercel.app/ at c36d58a0a235107720a1354b52e7e0cbac84ec58 (dpl_2GwwJJ65ZxUHH2szoddd8sirAKhz). Served release.json confirmed that commit, preview environment and Supabase nilzfsahxoxibvrwsqkd. The known build-time vercel.json dirty metadata remains recorded.

One presentation mismatch was found: grouped chart6.6 value labels remained11px while Overview uses14px. Commit b702929bfbde09785f7fcd9a41d6e588540402a3 updates only GroupedColumnChart value typography/vertical offset. Compact plots, values, axis labels and calculations remain unchanged. The fix is Ready at https://mass-cac-dashboard-5xksy5aw6-mass-data-dashboard.vercel.app/ (dpl_ECwbfnU5nmx9kyby2Zywde3pBK4R) and in the existing PR52 branch Preview.

Leadership and Cluster Officer verified the deployed charts'14px value labels,13px axes/category labels and compact viewBoxes380x153/380x164. Teacher correctly shows scoped empty states because its assigned centre has no eligible Grade5 Morarji outcomes. No outcomes or assignments were fabricated to populate its charts. Leadership/Teacher375px post-fix checks had no document/main overflow.

## Direct browser checks

| Tracker | Evidence |
| --- | --- |
| 85 | Leadership/CO Assessment entry opens with empty centre lookup, focus on dialog heading, unselected shift and disabled Open roster. Teacher centre is fixed text. This is entry-default validation, not a new saved Assessment mark. |
| 86 | Deployed compact-chart dimensions and typography verified as above; scoped Teacher empty state accepted. |
| 92 | Annual Donor Summary shows2026–2027. Downloaded filename is MASS-annual-donor-summary-2026-2027.csv. Overview keeps the approved year-only label; snapshot-date wording remains removed. Existing historical calculations were not changed or reinterpreted. |
| 93 | Leadership downloaded Attendance and Annual Donor CSVs. Headers exclude Edit/Delete/Action; they contain data columns. CO/Teacher have no CSV controls on checked Attendance/Morarji screens and no Admin/Donor navigation. Server data scope is unchanged; this does not claim readable authorized data cannot be copied externally. |
| 94 | Combined Monthly Meeting and Activity Day/Cultural Activity1 save/correction/reopen passed across all three roles. Both shifts and24 individual marks load together, with one register event per centre/date/type. |
| 101 | At375x812, all available page containers passed document/main overflow checks: Leadership9 pages, CO7, Teacher6. Tables retain contained scrolling. Teacher mobile menu opens/closes. Earlier390/768px evidence remains separately recorded. |
| 102 | Report Issues has navigation typography16px/600 and inactive muted colour, with active About separately highlighted. Approved form target, _blank and noopener noreferrer verified in mobile menu; no form submission. |
| 103 | Page icon points to favicon.svg; served asset was opened and visually inspected as the pictorial MASS mark without wordmark/NGO. |

## Synthetic combined-session rehearsal and cleanup

Only existing Synthetic Centre01 (10000000-0000-4000-8000-000000000001) and synthetic Preview accounts were used. The initial read-only baseline showed only Classroom marks on8/9 December and no Monthly Meeting/Activity Day marks on14 December. Attendance facts were200866. Feature-row hash was1655cc7b1ddd1e49c834446b9b9a762b.

Monthly Meeting and Activity Day require a complete P/A roster; Important Day alone permits unmarked participants to remain unknown. Leadership saved each combined session on14 December with24 marks across Morning/Evening. Leadership corrected Monthly Meeting; CO and Teacher each saved corrections to both types and reopened all24 persisted marks. The register showed exactly one Both shifts row for each type, not one row per shift/student. Repeated synthetic names were targeted within their shift rows. No existing Classroom record was edited.

The native date-fill interaction did not change the React-selected date before switching session type; subsequent UI and database reads established the actual test date as14 December. Evidence and cleanup use that verified date, not the initially attempted date. No programme behavior was changed to accommodate the automation.

Combined Monthly Meeting/Activity Day dialogs do not offer whole-event deletion. Cleanup therefore used the existing protected delete_attendance_record API after read-only inspection of the exact48 test IDs and row versions. An ephemeral script authenticated the verified Preview Leadership test account, asserted the Preview host/context and deleted only those48 disposable marks with an explicit verification-cleanup reason. It contained no credentials and was removed afterward. No raw SQL mutation, bypassed guard or schema change was used.

Read-only postflight confirms zero test marks, attendance count restored to200866 and unchanged gate hash1655cc7b1ddd1e49c834446b9b9a762b. Fourteen immutable per-shift session actions and guarded deletion history remain as approved. This scoped rehearsal closes row53's current combined-session acceptance; earlier Important Day save/reopen/correction/deletion evidence remains valid. It is not a blanket claim of fresh hosted saves for every other module or completion of every older resolved-item backlog row.

All test browser sessions were signed out, temporary viewport overrides reset and tabs closed. Both browser passes reported zero console errors. No account, permission, Auth, control-plane or feature-gate change occurred.

## Validation and handover

Local single-worker web tests passed 272/272; typecheck, static checks and build passed. Existing optional-canvas and chunk-size warnings remain. Frontend, portable-sql, Vercel and Preview Comments checks passed for b702929. Portable SQL validation ran in CI; no new migration was introduced.

Tracker F/G cells for the eight listed items and row53 were updated with scoped evidence; existing notes and owner-managed Vercel statuses were retained. Deferred rows50,89,91,99,104,107–109,113 were not implemented or marked complete. Google sign-in stays paused, coordinates off, external Morarji intake excluded and the Assessment all-centre backend deferred.

PR52 remains draft/open targeting staging. Main remains eeefb203e3cf385f04f5d34833addd3bd1553318 and staging remains f5bfc042fab94bac8bf5bfbbc69d557c5125c3f6. No merge, Production access or Production change occurred.
