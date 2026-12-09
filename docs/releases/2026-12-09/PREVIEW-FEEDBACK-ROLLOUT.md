# Preview feedback rollout

Baseline: a56dd82, preserving the four December reporting/event fixes and confirmed UI feedback. No non-CAC registration is included. No merge or Production change is authorized.

## Feedback disposition

| Item | Disposition |
| --- | --- |
| 5tII6VOVO6Ho | Implemented: centre names plus active counts in both Admin tables; donor year retained. |
| jk-jlXM0J8vP | Implemented: Attendance 3.7 shows names without permanent IDs. |
| Visits layout (owner request) | Implemented: monthly and shift plots together, register last, references 5.5–5.9. |
| 9PiroKe7LNAF | Responsive header, bounded mobile menu/dialog/account dropdown; verify desktop and phone layouts. |
| h0_8e71ffP3r | Implemented: Report Issues matches sidebar styling; external target and draft remain unchanged. |
| 2BAgFBfBdomP | Implemented: pictorial original MASS logo viewport as self-contained SVG favicon. |
| Important Day (tracker row 97) | Separate capability-gated attendance release; reviewed Preview migration approval required. |
| 2LouMYyNp1VJ / D3-qxF58jv7Q | Deferred by owner: non-CAC registration and filters excluded. |
| Z2nP9uth1jok | Waiting for data-owner qualifiers; preserve both Masaraguppi identities/scopes. |
| er58kFdij03i | Google sign-in PR49 paused pending MASS Google Cloud access. |
| W1P9U10R6OPg | Discovery only: collection off. Need purpose, minimum precision, permitted viewers, retention and declined-permission path. |
| u4QeHFPzqVAX / x55GIQ6lq7ky | Previously verified Preview registration shifts and annual Visits; retain regression coverage. |
| GxnwVkt_oB3e / G7p2FhRf_0lx / DNZMLh40Qj2V | Existing period labels, export boundaries and combined events; regression verification. |
| z7hcYm1CAAXq / q9u_Z2WqaJtA / TEpSVXxzVEXJ | Existing account modal, compact Morarji charts and assessment defaults; regression verification. |
| Tracker 52–53 | Heading spacing previously verified. Hosted save/reopen rehearsal needs approved synthetic fixture; isolated database saves/conflicts covered. |

All other resolved tracker rows without complete browser evidence remain verification tasks rather than requests to restore superseded layouts, cohort data, month filters or permissions. No Vercel status is changed by this work.

## Acceptance

Current staging status: PR50 and PR51 merged in order and the protected staging Preview passed the three-role checks detailed in the final section of this record. Earlier branch snapshots below are retained for provenance.

Protected acceptance update (9 December): direct testing on PR51 at 39f556e verified Leadership's User/Donor centre names and matching active counts, unsaved Manage Account open/close, CO Visits plots and all-role Important Day save/reopen/correction/deletion. This closes the deployed Admin evidence gap below. Cleanup and the separate unresolved Teacher sign-in from retained #/visits are recorded in IMPORTANT-DAY-ATTENDANCE.md. Broad integrated rehearsal remains open; no Vercel thread status, main or Production change occurred.

Evidence will distinguish component/isolated SQL checks, exact-build browser checks against Preview APIs, and protected deployed-browser checks. Unperformed hosted writes remain explicitly pending.

## Interface release evidence — 9 December

PR50 is open against staging at beef7d25e0ea32e36424c74197d68ff7910fba43. Protected Preview: https://mass-cac-dashboard-1sp2j6mcq-mass-data-dashboard.vercel.app/. GitHub frontend, portable-sql, Vercel and Preview Comments checks passed; mergeability is CLEAN. No merge performed.

Typecheck, lint, static checks, 127 frontend tests, 30 targeted web checks and build passed. Preview-backed local Chromium passed Leadership and Cluster Officer Visits chart pairing, register ordering and no page/main overflow at widths 375, 390 and 768. Leadership, Cluster Officer and Teacher passed the mobile menu and unsaved attendance dialog checks with no page errors. No programme records were saved.

Admin columns passed component tests including donor-year changes, zero-centre rows, duplicate assignments and alphabetic names. A local-origin signed-in Admin browser check could not load the directory; protected deployed Admin browser acceptance remains pending and is not marked verified.

Protected release.json returned HTTP200 with the expected commit and Preview project nilzfsahxoxibvrwsqkd. It reports a build-time tracked difference for vercel.json; this is recorded rather than claiming a pristine hosted checkout. The local interface build and protected release identity were checked separately.

Important Day SQL checks remain isolated until approved installation. Docker and Python are unavailable in this Windows environment, so Docker-backed integration suites and Python-driven activation/provider rehearsal cannot be claimed here; GitHub CI supplies the interface release checks.

## Staging merges and signed-in acceptance — 9 December

This section supersedes earlier open-PR and pending acceptance snapshots for the flows listed here. The owner explicitly approved merging PR50, then PR51 into staging.

| PR | Reviewed head | Staging merge |
| --- | --- | --- |
| [#50](https://github.com/mass-org-data/mass-cac-dashboard/pull/50) | beef7d25e0ea32e36424c74197d68ff7910fba43 | b2e4ad6c7663e8af834dc0302a3c74c14adecb1f |
| [#51](https://github.com/mass-org-data/mass-cac-dashboard/pull/51) | bf1c5a95213bbb7ec5a6cea6f34d2c1fa0350591 | 451a65686890f3ae6c6f740a6ec981ca77399c7a |

Both merged through merge commits in that order; no squash/rebase or main merge occurred. The final staging tree equals PR51's reviewed head. Both heads had passing frontend, portable-sql and Vercel checks. CI triggers only for pull requests and main pushes, so no new frontend/portable-sql run was expected on the staging merge commit.

### Deployment identity

Stable staging URL: https://preview-mass-cac-dashboard.vercel.app/. Immutable deployment: https://mass-cac-dashboard-kqw112snd-mass-data-dashboard.vercel.app/ (dpl_CRaS7LgQCaNCAq7aAGhnSLp7rmLQ). Vercel reports Ready with staging commit 451a65686890f3ae6c6f740a6ec981ca77399c7a. The served release.json independently confirmed that commit, preview environment and Supabase nilzfsahxoxibvrwsqkd. It continues to report dirty:true for the known build-time vercel.json difference; this is not evidence of a pristine hosted checkout.

Vercel Preview Comments is red because it reports twelve unresolved feedback threads and 55 resolved. The deployment is Ready; no Vercel threads were resolved/reopened by the agent.

### Direct signed-in staging checks

| Role | Verified behavior |
| --- | --- |
| Leadership | Signed in; Overview showed no Unavailable cards or alerts; User Management (five rows) and Donor Management (eight rows) exposed Centre names alongside counts. Visits sections were ordered 5.5 monthly plot, 5.6 shift plot, 5.7 officer table, 5.8 coverage, 5.9 log. Important Day opened both shifts, celebration name and 24 students with zero marks on the empty synthetic date. |
| Cluster Officer | Signed in with no Admin/Annual Donor links; Visits and Overview loaded without alerts or Unavailable cards. Morarji charts/roster headings loaded. Important Day opened both shifts, celebration name and 24 students with zero marks. |
| Teacher | Signed in immediately after CO signed out on Visits; URL safely changed to Overview and Visits/Admin/Donor links were absent. Overview had no Unavailable cards or alerts. A direct Visits URL returned to Overview. Attendance entry locked Synthetic Centre 01 and Important Day loaded both shifts with 24 students/zero marks. Morarji loaded, a full reload retained the session, and About/Report Issues loaded. |

All Important Day forms were cancelled without saving; no programme records were written in this staging smoke check. Earlier branch-Preview lifecycle evidence remains the save/reopen/correction/deletion evidence and was not repeated here. All test accounts were signed out, the temporary browser tab closed and browser error log count was zero. The sign-in and sidebar Report Issues destinations were preserved.

Read-only Preview database postflight: canonical migration 20261209084207 appears once; zero Important Day marks; attendance fact count 200866; eighteen immutable Important Day actions retained. Gate-row hash is unchanged at 1655cc7b1ddd1e49c834446b9b9a762b. No hosted migration, Auth, permission, control-plane or gate change was made during these merges/checks.

Main remained eeefb203e3cf385f04f5d34833addd3bd1553318. Production was neither accessed nor changed. Google sign-in remains paused, non-CAC registration excluded and coordinates off. This records the listed staging smoke checks, not completion of every remaining tracker rehearsal or deferred requirement.
