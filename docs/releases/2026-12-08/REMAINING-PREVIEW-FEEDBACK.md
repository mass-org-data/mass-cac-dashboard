# Remaining Vercel feedback on Preview

Baseline `c56559b` includes the verified CSV, combined-shift attendance, and student-level reports.

| Tracker | Preview behavior |
| --- | --- |
| 85 · `TEpSVXxzVEXJ` | Assessment entry starts with an empty centre lookup for Leadership and Cluster Officers. Teachers see their single eligible centre as text. New entry requires a centre, shift and date. |
| 87–88 · `BMpw4MfxIklW`, `z7hcYm1CAAXq` | User and donor rows show distinct active-centre counts. Manage Account opens a modal with existing controls and assignment history. |
| 83, 86 · `6nf8gtVaKhRa`, `q9u_Z2WqaJtA` | Morarji shows outcome badges with one Edit action. The CAC Add dialog records an application explicitly. Both year charts use shorter plots. |
| 90 · `u4QeHFPzqVAX` | Add Student derives Morning for Grades 1–4 and Evening for Grades 5–10. The registration migration enforces the same rule on new requests through both APIs. |
| 92 · `GxnwVkt_oB3e` | Overview labels the student snapshot with its year and date. Annual Donor Summary displays the full academic year and includes both years in its CSV filename. |

## Decisions still needed

- Visits `x55GIQ6lq7ky`: Aashini to confirm the academic-year view and monthly chart before implementation.
- Masaraguppi `Z2nP9uth1jok`: the data owner must identify the verified qualifier for each centre UUID before labels change.
- Google sign-in `er58kFdij03i`: separate branch and PR with a Preview-only activation and account acceptance.
- Visit location `W1P9U10R6OPg`: the current `Permissions-Policy` sets `geolocation=()`. A mobile-sized Chromium check returned denied using that policy. The proposed next decision should cover visit verification purpose, the minimum acceptable precision, who may see it, retention, and a save path when permission is declined. No coordinates were collected.
- Non-CAC Morarji `D3-qxF58jv7Q`: the client must confirm eligibility, intake fields and management roles before intake design. The CAC application button uses the existing outcome API.

Row 52 tracks accessible section headings. Row 53 tracks the save, reopen and role-access rehearsal. Hosted writes require separate Preview approval. Keep the tracker and Vercel threads aligned using verified evidence and owner-managed status changes.
