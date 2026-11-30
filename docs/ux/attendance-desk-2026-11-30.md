# Event and service attendance desks

Implements the approved attendance preview: a compact People / Headcount segmented control inside the working panel header, with one persistent attendance details panel alongside it. On phones, the details panel follows the working panel. It replaces the former full-width method selector and separate metric cards. Existing Inter Tight/Fraunces typography, glass materials, neutral dark palette and workspace primary-color tokens remain authoritative.

The event and service desks use the same layout, visitor roster and arrival renderer. The switch preserves each method's draft and uses accessible tab semantics with labelled icons; visual treatment matches the table/card switch. Mobile controls have 44px minimum height. Named check-ins and reported headcounts remain independent.

Visitors come from the existing visitor register, with server search and pagination, existing read permissions and active gathering branch filtering. Converted/archived visitors are excluded. Add new visitor requires the existing create grant and opens VisitorFormDialog with the gathering's branch initially selected. The existing form owns validation, discard confirmation and save errors. A successful visitor save returns to the searchable visitor list; checking in is a separate, explicit action. Selecting visitors does not create members or event registrations. Selections survive search, page and method changes; context changes use the existing discard modal. Partial service failures and failed event batches retain unconfirmed selections.

The event API accepts optional visitorIds on the existing protected bulk check-in endpoint alongside memberIds. It validates IDs and batch size, checks every visitor against church, branch, archive and conversion scope before recording anyone, preserves visitor identity and relies on database uniqueness for retry protection. The original member-only contract is retained. No schema migration is required. The backend change must accompany the web release before using event visitor check-in.

Validation uses an isolated installation with the currently released dependency versions, API unit tests, web unit tests, and mocked browser flows. Browser checks cover desktop/mobile in light/dark modes, a non-default workspace accent, visitor creation without automatic attendance, existing visitor check-in, saved headcount updates, retained drafts and permission gates. No real visitors, attendance, messages or hosted settings are modified by validation.

## Verified result

- Web and API production builds passed; TypeScript and scoped ESLint checks passed.
- Web: 927 tests passed, with one existing conditional check skipped because the isolated checkout has no sibling backend source tree.
- API: 155 event/DTO tests and 105 attendance/headcount regression tests passed.
- Browser: 39 attendance regression checks passed, plus a targeted desktop visual recheck. Coverage includes 320/390px phones, 1280/1440px desktop layouts, light/dark themes, a custom violet primary color, existing/new visitors, retry handling, independent totals, read-only grants, discard confirmation, pagination and sticky roster headings.
- Screenshots use mocked records: [service desktop](evidence/attendance-desk-2026-11-30/service-desktop-light.png), [service mobile](evidence/attendance-desk-2026-11-30/service-mobile-dark.png), [event desktop](evidence/attendance-desk-2026-11-30/event-desktop-dark.png), [event mobile](evidence/attendance-desk-2026-11-30/event-mobile-light.png), [visitor form](evidence/attendance-desk-2026-11-30/visitor-form-mobile-dark.png).

The isolated validation checkout disables filesystem build caching and uses a separate output directory to stay within the local temporary-storage quota. Repository build configuration, CI and release gates are unchanged.
