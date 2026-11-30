# Department and cell group attendance desks

The department detail route `/gatherings/groups/[departmentId]` and cell group detail route `/gatherings/groups/cell/[groupId]` now separate attendance history from attendance entry.

- **Attendance** contains the existing named meeting records register (search, date/status filters, sorting, paging and exports) and the separately reported headcount register. Entry actions have moved to Check-in.
- **Check-in** contains a shared `GroupCheckIn` desk with a compact People / Headcount switch inside its header. The meeting date controls named records, guest entries, headcounts and the summary alongside it. The summary stacks below the roster on mobile.
- People uses the existing group member roster and bulk meeting endpoint, with explicit Edit attendance, Present / Absent / Late / Excused status, optional notes, selection and save. Existing records can be updated by selecting those members again. Guest entry uses the existing guest-name attendance contract; it does not create a church visitor or member.
- Headcount reuses the shared inline headcount form and validation, including explicit editing of existing totals. Named attendance and headcounts remain independent.
- Drafts survive method and outer-tab switches. Changing the meeting date prompts through the app discard modal before resetting drafts. Failed roster batches remain selected for retry. Leaving the page uses the existing unsaved-change guard.
- Existing department-head/cell-leader ownership, archive and attendance grants still govern writes. Cell group financial-only access does not enable member queries or named check-in. Existing `?tab=reported` links resolve to Check-in with Headcount selected.
- Existing glass tokens, app typography, dark surfaces and selected primary color are shared with the event/service desk. No API/schema or deployment changes are required by this extension.

## Verified result

- Production build, TypeScript, scoped ESLint and the UI contract audit passed.
- Web unit suite: 927 passed; one existing conditional sibling-backend check skipped in the isolated checkout.
- 21 browser regressions passed: 390/1440px in light/dark with a custom violet primary color, plus 320/1280px records/legacy-link cases. Coverage includes member and guest saves, displayed saved status, separate headcounts, date/discard confirmation, draft retention, records search/filter/reset, empty states, read-only grants and financial-only query boundaries.
- Inspected the rendered desktop/mobile roster, headcount form and guest dialog. Fixed detail-page form gutters, duplicate headcount heading and guest required-marker placement found during review.
- Evidence uses mocked records. [Department desktop](evidence/group-check-in-2026-11-30/group-check-in-department-light-1440.png), [department mobile dark](evidence/group-check-in-2026-11-30/group-check-in-department-dark-390.png), [cell group desktop dark](evidence/group-check-in-2026-11-30/group-check-in-cell-dark-1440.png), [cell group mobile](evidence/group-check-in-2026-11-30/group-check-in-cell-light-390.png), [headcount mobile dark](evidence/group-check-in-2026-11-30/group-headcount-cell-dark-390.png), [guest dialog mobile dark](evidence/group-check-in-2026-11-30/group-guest-cell-dark-390.png).

The exact application source was built and exercised in an isolated installation with a separate output directory and filesystem build caching disabled to stay within local storage limits. Repository CI/build/release settings are unchanged.
