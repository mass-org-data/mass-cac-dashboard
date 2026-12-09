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

Protected acceptance update (9 December): direct testing on PR51 at 39f556e verified Leadership's User/Donor centre names and matching active counts, unsaved Manage Account open/close, CO Visits plots and all-role Important Day save/reopen/correction/deletion. This closes the deployed Admin evidence gap below. Cleanup and the separate unresolved Teacher sign-in from retained #/visits are recorded in IMPORTANT-DAY-ATTENDANCE.md. Broad integrated rehearsal remains open; no Vercel thread status, main or Production change occurred.

Evidence will distinguish component/isolated SQL checks, exact-build browser checks against Preview APIs, and protected deployed-browser checks. Unperformed hosted writes remain explicitly pending.

## Interface release evidence — 9 December

PR50 is open against staging at beef7d25e0ea32e36424c74197d68ff7910fba43. Protected Preview: https://mass-cac-dashboard-1sp2j6mcq-mass-data-dashboard.vercel.app/. GitHub frontend, portable-sql, Vercel and Preview Comments checks passed; mergeability is CLEAN. No merge performed.

Typecheck, lint, static checks, 127 frontend tests, 30 targeted web checks and build passed. Preview-backed local Chromium passed Leadership and Cluster Officer Visits chart pairing, register ordering and no page/main overflow at widths 375, 390 and 768. Leadership, Cluster Officer and Teacher passed the mobile menu and unsaved attendance dialog checks with no page errors. No programme records were saved.

Admin columns passed component tests including donor-year changes, zero-centre rows, duplicate assignments and alphabetic names. A local-origin signed-in Admin browser check could not load the directory; protected deployed Admin browser acceptance remains pending and is not marked verified.

Protected release.json returned HTTP200 with the expected commit and Preview project nilzfsahxoxibvrwsqkd. It reports a build-time tracked difference for vercel.json; this is recorded rather than claiming a pristine hosted checkout. The local interface build and protected release identity were checked separately.

Important Day SQL checks remain isolated until approved installation. Docker and Python are unavailable in this Windows environment, so Docker-backed integration suites and Python-driven activation/provider rehearsal cannot be claimed here; GitHub CI supplies the interface release checks.
