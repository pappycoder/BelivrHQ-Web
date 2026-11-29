# Detail and register content cleanup

Reviewed the authenticated page sources and shared components for demo records, technical captions, placeholder capabilities, hard-coded metric values, empty actions and toast-only actions. The TypeScript syntax inventory covers 389 TSX sources and 23,919 text/string nodes; keyword matches are triaged rather than removed blindly. The prior detail inventory covers the 13 routed records, two profile/settings detail surfaces and ancillary readers. This review also covers register rendering, configurable fields and module actions.

| Surface | Finding | Change |
| --- | --- | --- |
| People / Segments | New segment opened a rule-description form whose only result was a toast; no saved segment or rule execution existed. | Removed the button, dialog, rule controls and associated tour step. Retained real permission-scoped summaries and register links. |
| Segment cards | Preview badge, “live · not stored”, rule chips and “page-capped” implementation wording; title implied saved lists. | Removed the preview/rule decoration; renamed the heading “People at a glance.” Explained the recent-member count as covering the 100 most recent members. |
| Care calendar | Reach out only displayed “Care prompt drafted” without creating a draft or contacting anyone. | Removed the action. Retained real dates, member links and recorded acknowledgement status. |
| Risk register | Reach out only displayed a fixed suggestion. | Removed the action. Kept the working scoring reader and recalculation. |
| Event detail / ticket tiers | “Legacy tiers board” and backend implementation wording. | Replaced with plain empty-state and deletion-limit wording. Kept the actual ticket-tier management workflow. |
| Member detail | “Recent giving from loaded records”; ledger heading implied complete history despite a limited response. | Renamed the chart “Recent giving” with an explicit earlier-gifts limitation; renamed the ledger “Giving history”. |
| Member / visitor / family tours | Claimed names opened side previews, although the UI now navigates to detail pages. | Corrected tours to describe direct detail navigation. |
| Shared search / calendar tour | Developer-oriented “loaded records” wording. | Used “current records” / “current calendar results” while preserving scope limitations. |

Also checked the declared visitor, pastoral, sermon, event, giving, form and asset routes against the backend controllers. Existing CRUD, scoring and ticket-management actions have source handlers; there is no saved-segment controller. This is a source-contract check, with browser behavior verified using isolated fixtures. The backend remains unchanged.

The remaining source matches are real provider attribution, integration webhook setup, internal route identifiers or identifiers used only in implementation. They are not demo detail content. Real empty states, permission names in the role editor, record identifiers, browser-saved views/report presets, form-builder previews and supplied historical reference documents remain because they correspond to working behavior or reference material. No fixture data is introduced into production components.

## Visitor Kanban follow-up

At the user's follow-up request, the visitor pipeline now offers Kanban, Table and Cards, with Kanban selected initially. The existing follow-up page also defaults to its Kanban view. A shared `VisitorKanbanBoard` renders both surfaces, using the existing stages and drag/drop behavior. Pipeline search, stage/archive filters, sorting and server pagination remain authoritative; the board explicitly says it groups the guests on the current page. Guest names navigate directly to detail pages, and pipeline card menus retain their existing actions.

Stage changes use the existing visitor update endpoint and shared confirmation modal. Cancel performs no write. Read-only and archived pipeline views cannot move cards. Data refresh follows the existing query invalidation. A saved view can still intentionally choose another layout.

## Verification

See `evidence/content-cleanup-2026-11-29/` and `test/browser/content-cleanup.e2e.ts` for the source inventory and browser checks. The checks exercise all 15 detail surfaces, cleaned segment/care/risk pages, the pipeline's default layout, explicit status confirmation/cancellation, Table/Cards switching, direct record links and the shared follow-up board at 390px and 1440px in light/dark themes. Browser data and writes are isolated fixtures; no live records are changed.

## Neutral dark palette

At the user's subsequent request, replaced the brown Paper foundations with a shared neutral dark palette: #121212 canvas, #1c1c1c cards, #242424 popovers, #333333 borders and neutral gray text. Global, workspace, Paper and detail tokens reference the same foundations, so tables, form controls, dialogs, menus and navigation inherit neutral surfaces. The authentication story panel also uses neutral foundations in dark mode. Light mode geometry, fonts and selected primary/semantic accent colors are preserved. `neutral-dark-theme.e2e.ts` checks desktop/mobile surfaces, modal fields and a custom selected accent.

Production build, scoped lint, TypeScript and UI-contract audit passed. Browser verification covered 70 distinct checks: the 69-case sweep completed with 68 passing and one stale giving-menu label assertion; that assertion was corrected to use the existing record-specific accessible label and its focused rerun passed. A separate visitor drag-and-drop confirmation/cancellation check also passed. All 15 detail surfaces were checked in four viewport/theme combinations; all 36 register routes were captured on desktop and mobile. The refreshed gallery contains 195 browser captures, including neutral dark modal/page forms and the selected-accent checks. See `verification.json` for the complete results and resolved assertion.

### Solid dark backgrounds

Disabled the shared shell grain pseudo-element in dark mode (`content: none`, `display: none`, `background-image: none`). Four browser checks passed at 390px and 1440px: dark backgrounds are solid #121212 and light mode keeps its existing texture. Refreshed the pipeline captures; other gallery captures precede this texture-only follow-up.
