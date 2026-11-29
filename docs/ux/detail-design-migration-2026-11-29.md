# Supplied detail design migration — 29 November 2026

The supplied React reference is saved in `references/detail-design-2026-11-29.txt`. Its paper frame, bordered identity header, grouped actions, horizontal ellipsis menu, field grids, section rules, tabs, light/dark surfaces and compact reader-dialog presentation are integrated into the existing app. The app's typography and font-size scale and selected accent remain authoritative. Reference-only demo controls, fake metrics, fixture actions, audit drawer and remote font import are not shipped as product features.

## Updated pages

| Page | Route | Integration |
|---|---|---|
| Member | `/people/members/[memberId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Visitor | `/people/visitors/[visitorId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Family / household | `/people/families/[familyId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Service | `/gatherings/attendance/services/[serviceId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Event | `/gatherings/events/[eventId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Department | `/gatherings/groups/[deptId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Cell group | `/gatherings/groups/cell/[groupId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Asset | `/operations/assets/[assetId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Sermon | `/library/sermons/[sermonId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Form definition | `/library/forms/[formId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Team member / staff profile | `/admin/team/[profileId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Role / permission matrix | `/admin/permissions/[roleName]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| Branch / location | `/admin/locations/[branchId]` | Shared DetailPage route frame, identity header, section/field/tab presentation; existing domain content and actions retained. |
| My profile | `/settings/profile` | Shared frame/header around existing independent profile/settings editors. |
| Church identity/settings | `/admin/church` | Shared frame/header around existing independent profile/settings editors. |

## Updated related detail surfaces

- Appointment detail: shared focus-trapped dialog presentation, participant/schedule/location/notes content retained.
- Notification detail: same reader presentation, with existing successful-owned-fetch-before-read behavior, load/read retry states and related-record/delete controls.
- Form submission detail: read-only answer/attachment/rejection viewer presentation, with schema labels and parent-owned review actions.
- Media asset preview: image/audio/video/document preview dialog; existing visibility/delete workflow retained.
- Member risk/engagement explanation: reader host around existing normalized-factor disclosure and score bars.
- Pending member and visitor registration review: matching dialog chrome around the existing correction and approval/rejection workflow.
- Inbox conversation reader: matching inline reader surface, preserving split desktop/mobile conversation behavior.

Generated report documents retain the reference's stated print/document exception. Their physical document canvas and PDF/export behavior are unchanged. Authentication, public forms, registries, create/edit forms, support and navigation sheets are outside this detail-presentation migration. Nested edit/fill routes explicitly bypass the detail frame.

## Parent routes affected by shared reader/review changes

| Parent page | Updated area |
|---|---|
| `/connect/appointments` | Appointment detail reader |
| `/notifications` | Notification detail reader |
| Global workspace notification bell | The same notification detail reader when opened from any workspace page; the underlying page body is unchanged |
| `/library/forms/submissions` | Submission answer/attachment reader; also used inside the form detail route listed above |
| `/library/media` | Media preview reader |
| `/people/pastoral/risk` | Risk/engagement explanation reader |
| `/people/pastoral/engagement` | The same scoring explanation reader |
| `/people/members` | Pending-registration review chrome |
| `/people/visitors` | Pending-registration review chrome |
| `/connect/inbox` | Inline conversation reader surface |

These are 9 additional parent routes, alongside the 15 detail/settings routes above. Shared default presentations outside detail contexts remain unchanged.

## Shared implementation

- `components/details/detail-page.tsx`: DetailPage, DetailRouteLayout, DetailHeader, DetailMetrics, DetailField, typed DetailActions and DetailDialogContent; real Link and Radix primitives preserve navigation, keyboard/focus and menu/dialog behavior.
- `components/details/detail-context.tsx`: detail-only presentation context for existing metadata primitives.
- `app/detail-pages.css`: scoped reference surfaces, borders, spacing, tabs and compact dialogs. The existing 90% workspace remains the width owner.
- DataList/FieldRow reuse semantic description lists within detail contexts; other consumers retain their prior presentation.
- GatheringWorkspace composes the shared header and keeps Overview/People, capacity, and specialised attendance/registration/tier content.

## Behavior corrections included

- Secondary/destructive detail actions use a horizontal-dot menu and existing named confirmations; first two contextual actions remain visible.
- Event default People panel chooses an accessible tab, and ticket tiers are neither requested nor displayed without the ticket-read grant.
- Family roster records without a linked member ID no longer generate invalid member-detail URLs.
- Visitor history failures expose Retry rather than appearing as an empty history.
- Member giving chart uses the recent six-month period instead of hard-coded Jan–Jun 2026. Mixed currencies are not displayed as a single-currency aggregate or chart.
- Branch details now use a full-width contact/location field section and three summaries based on real API attributes, with no invented weekly-gathering count.
- Role details use searchable permission-switch rows, inherited/protected disabled states, a horizontal-dot reset action and a sticky draft bar with mobile dock clearance. Other role-creation contexts retain their matrix.
- Detail summary values render their final formatted numbers without capturing intermediate count-up values.
- Team profile has one page-level h1; its inline profile column remains part of the page, not a drawer.

## Verification

- Final production build (including TypeScript), scoped ESLint, whitespace checks and UI contract audit passed.
- Unit suite: 922 tests in 97 files passed.
- 31 distinct browser scenarios passed across the completed runs. The main visual/workflow run passed 25 cases; after correcting two fixture assertions and stale notification copy assertions, a targeted final-build run passed all eight selected cases, including a new bookmark failure/retry check. The final bookmark handler uses the original non-throwing mutation API; the page presentation is unchanged from the captured production build.
- 98 captures: all 15 detail/settings routes at 390px and 1440px in light/dark (60), five compact readers in those four modes (20), member/visitor pending reviews (8), inbox reader (4), alternate accent (2), permission draft bar (4). Notification behavior additionally passed at 320px.
- Preview gallery: http://127.0.0.1:3116/updated/ . Captures and source/check provenance are saved under `evidence/detail-design-2026-11-29/`.
- Fixture testing performs no live business mutations. Backend code, database schema and hosted deployment are unchanged. Report-document print bodies retain their documented exception.


## Follow-up — metric tags and gathering tabs

Removed scope tags such as API aggregate and Record attribute from shared metric cards. Removed the service/event Preparation tab, local checklist UI/storage hook and preparation/readiness summary. The event capacity panel remains; service details use the available width when there is no capacity panel.

Follow-up validation: TypeScript and scoped ESLint passed; all four browser scenarios passed, producing 12 refreshed branch/service/event captures at 390px/1440px in light/dark. The local review gallery has been refreshed.

### Content audit, visitor Kanban and neutral dark palette

The follow-up audit removed nonfunctional segment creation and care reach-out actions, implementation captions and obsolete drawer instructions. The visitor pipeline and follow-up now default to their shared Kanban board. Dark mode uses shared neutral charcoal foundations throughout the shell, detail pages, forms, tables and portals, preserving the selected primary color. See [the complete follow-up audit](content-cleanup-2026-11-29.md) for affected surfaces and validation evidence.
