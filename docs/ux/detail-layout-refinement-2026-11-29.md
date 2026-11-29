# Detail layout refinement — 29 November 2026

The fifteen record and settings pages were reviewed individually against the existing browser captures at 390px and 1440px, then refined around their actual content. The app's existing fonts and type scale, selected accent, neutral dark palette, permissions, queries, mutations, confirmation flows and routes remain authoritative.

## Shared changes

The record header now separates record type, title, supporting description and status badges. Contextual metadata has its own ruled footer, and primary actions have a clear position. Mobile actions wrap without squeezing the identity block. Empty action groups are hidden.

The redundant outer bordered container and its padding have been removed. Information cards now use consistent section spacing and ruled label/value groups. Tab navigation now has a continuous bottom rail, a persistent selected underline in the workspace primary color, visible keyboard focus and 44px targets. It scrolls horizontally on narrow screens, while table/card and pending-registration segmented switches retain their separate treatment. Description columns and optional sidebars respond to the available screen width; singleton overview cards no longer occupy half an otherwise empty row. Standalone visitor-history and permission sections stretch to the page edges rather than shrinking to their text width.

Summary cards form a compact metric band rather than separate tall mobile cards. Three-item summaries use two columns plus a full-width final item on mobile; four-item summaries use two balanced rows. Desktop summaries retain three or four columns. Numbers, dates and text wrap within their cells.

## Individual page changes

| Page | Route | Refinement |
|---|---|---|
| Member | `/people/members/[memberId]` | Clear profile identity, compact giving/attendance/membership summary, grouped contact and location cards, notes and custom fields kept in the overview. Arbitrary custom fields no longer clutter the header. Restricted giving is labelled rather than displayed as zero. |
| Visitor | `/people/visitors/[visitorId]` | Contact and custom fields form one column while follow-up/assignment occupies the other on desktop. The page no longer compresses three panels into narrow equal columns. Visit rows wrap dates and tags on mobile. Existing status-change confirmation remains. |
| Household | `/people/families/[familyId]` | Roster receives the main reading width; the factual household overview occupies a responsive rail. Decorative generic prose is removed. Summary information uses the shared metric band. |
| Service | `/gatherings/attendance/services/[serviceId]` | Real schedule, recurrence and permission-authorized giving are visible in Overview. People is reserved for named attendance and headcounts. The header shows recurrence, and the attendance summary remains immediately visible. Generic filler guidance is removed. |
| Event | `/gatherings/events/[eventId]` | Separated identity/status/schedule metadata, compact registration/attendance summaries, balanced schedule and capacity columns, consistent main and nested tabs. Registration, ticket and check-in permissions are preserved. |
| Department | `/gatherings/groups/[deptId]` | Compact team summaries, separated description prose, structured leadership/branch/status/date fields and consistent roster/attendance navigation. |
| Cell group | `/gatherings/groups/cell/[groupId]` | Compact membership/meeting summaries and a full-width overview when there is only one content panel. A second panel creates two columns only when present. Existing meeting-giving and attendance views remain. |
| Asset | `/operations/assets/[assetId]` | The page opens on Overview, which separates Identification & custody from Purchase & valuation. Descriptions and notes have full-width reading sections. Asset images use a contained rather than cropped presentation. QR content has its own card. Timeline, loans, maintenance and depreciation retain their authorized views. |
| Sermon | `/library/sermons/[sermonId]` | Clear message identity and metadata, contained media panel, a wide summary reading column and responsive factual record rail. Existing playback, saving, edit and management actions remain. |
| Form definition | `/library/forms/[formId]` | Compact answer/question/limit summary; unlimited responses are labelled explicitly. Questions wrap rather than truncate. Response settings have a proper headed section alongside the question list. The submissions register retains full width. |
| Team member | `/admin/team/[profileId]` | Responsive profile rail and account workspace, compact secondary identity, wrapping contact values and a two-column account field grid instead of one long stack. Role and security tabs retain existing behavior. |
| Role | `/admin/permissions/[roleName]` | Clear role identity and state, accurately labelled available permissions, compact permission/draft summary, shared section hierarchy and readable empty draft labels. Search, protected permissions, reset confirmation and sticky save/discard bar remain. |
| Branch | `/admin/locations/[branchId]` | Contact channels, physical location and branch metadata are separate headed sections. Email and phone are actionable. Duplicate values are removed from the main record body; the summary retains actual member count, headquarters scope and update date. |
| My profile | `/settings/profile` | Personal information, account context and security navigation have consistent bounded cards with balanced responsive columns. Existing independent profile/photo save flows remain. |
| Church settings | `/admin/church` | Uses a concise Church settings title. Removed redundant General Settings heading and outer nested card. Church identity/contact, email and preferences have distinct consistent section cards, retaining their independent save and confirmation behavior. |

## Solid light-theme follow-up

The light theme now uses one white foundation for canvas, cards, forms, register headers, controls and popovers. Cream detail/grouping washes, translucent navigation, grain and decorative app-panel gradients are removed. White panels use neutral borders and spacing for separation. Brand actions, selected states, charts, images and semantic badges retain their meaning. Dark foundations remain unchanged.

Church settings also keep each independently saved form in a complete card, with its section title inside the card and its own footer. This prevents form presentation rules from pulling headings away from their fields.

## Validation

- Production build, TypeScript, scoped lint and UI-contract audit passed; the UI audit reports no issues.
- All 922 unit checks passed. All 44 browser scenarios passed, followed by 12 targeted presentation rechecks after the final section-width and reading-layout corrections.
- All 15 detail/settings pages were captured at 390px and 1440px in light and dark modes. Additional record-content and keyboard-tab checks passed at 320px and 1440px.
- The solid-white audit checked all 88 workspace routes at both viewport widths (176 route/viewport checks), plus authentication, public forms, help/documents and shared modal/menu/date/select surfaces.
- Reader dialogs, pending-registration reviews, inbox, role draft controls, alternate primary accent and independently authorized service giving passed their checks.
- 124 final captures and 60 baseline captures are saved with `verification.json`, source hashes, `checked-pages.json` and the final production-build log under `evidence/detail-layout-refinement-2026-11-29/`.

The [before-and-after gallery](http://127.0.0.1:3116/refined/) has page, viewport and theme selectors. A [self-contained copy](evidence/detail-layout-refinement-2026-11-29/index.html) is saved with the captures.

The browser fixtures isolate review from live records and reject unintended business writes. The production build uses an isolated source snapshot to prevent an independently running development server from overwriting its build files; all changed UI files were verified byte-for-byte against the workspace before saving the final evidence. Backend code, database records, permissions and hosted deployments were not changed.
