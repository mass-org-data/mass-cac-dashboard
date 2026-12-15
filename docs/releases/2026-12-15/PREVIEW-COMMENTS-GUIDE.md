# About guide and Report Issues feedback

## Scope

Branch `codex/preview-comments-dec15` starts from staging `e7ac78fa16d78caebd8726091c9bf0cc5cf3dca0`, including merged PR #54's all-centre student tables and scorecard cleanup. The owner requested importing and fixing the new Preview comments before implementing the separate auditor suggestions.

- `0xuYQnAiDsLy`, tracker row 117: reorganise About into a practical guide, starting with purpose, page contents, data-entry rules and interpretation.
- `6GNmqJQVBlsf`, tracker row 118: make the shared Report Issues link orange or light red.

Row 116 contains an existing unthreaded user note and was preserved. Exact comment text, screenshot flag, source screen/branch, timestamps and thread links were copied. The Vercel thread statuses remain Open and owner-managed. The five Auditor Suggestions rows 41–45 are not implemented in this branch.

## Result

About has four scannable sections: Purpose, Find the right page, Before you save, and Read the figures correctly. The page guide uses the existing navigation visibility rules: Teacher has no Visits, Admin or Annual Donor links; CO has Visits but no Admin or Annual Donor links. Access details and existing attendance, assessment, visit and export explanations remain available in expandable sections. No reporting rule or calculation changes. The guide explains that drafts require an explicit save and that closing a form may discard them; it does not implement the pending draft-protection suggestion.

Report Issues uses a readable orange foreground with orange hover/focus treatment on sign-in and expanded/collapsed/mobile navigation. Its approved Google Form URL, accessible label, 44px target, new-tab opening and `noopener noreferrer` remain unchanged. No form submission or automatic inclusion of student data.

English and Kannada guide copy are included. Kannada is machine-drafted and still requires fluent programme review; rendering checks do not constitute linguistic approval.

## Validation and release boundary

Focused About/ReportIssueLink/SideMenu tests passed 17/17, including role-correct guide links. Typecheck, lint, static checks, frontend 127/127 and build passed. The existing optional-canvas and build chunk-size warnings remain. Full React-suite results and protected Preview evidence will be appended after completion.

No database migration, hosted programme write, permission, Auth, feature-gate or Vercel configuration change. No staging/main merge or Production change is authorised by this branch release. Offline entry, Morarji redesign and the separate auditor suggestions remain on hold/pending. A new PR requires separate owner approval under the repository's instructions.
