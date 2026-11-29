# Implementation prompt: unified record-detail pages for BelivrHQ

You are working in the existing BelivrHQ application. Build and migrate a unified, reusable record-detail page system using the audit embedded below. This is an implementation task: inspect the current source, preserve working business behavior, implement the shared presentation system, migrate every in-scope record-detail route, and verify the result. Do not stop after creating an example component or migrating only one module.

## Objective and exact scope

We already standardized registries and create/edit forms. Detail pages now need an equally consistent, beautiful, professional paper design. Use **one reusable DetailPage shell**, with shared detail primitives and a small number of compositional layout presets. A compact DetailDialog host may reuse the same body primitives for existing dialog details. These are presentation hosts, not separate domain implementations.

The shell must accommodate simple records, people profiles, families, department/cell workspaces, events/services, assets, media-rich sermons, form definitions with submissions, and staff/permission workspaces. Retain specialised content through explicit slots. A single reusable component means one consistent visual and interaction contract; it does not mean every domain must have identical tabs or a giant conditional component that knows every API.

**Required routed consumers (13):**

1. `/people/members/[memberId]`
2. `/people/visitors/[visitorId]`
3. `/people/families/[familyId]`
4. `/gatherings/attendance/services/[serviceId]`
5. `/gatherings/events/[eventId]`
6. `/gatherings/groups/[deptId]`
7. `/gatherings/groups/cell/[groupId]`
8. `/operations/assets/[assetId]`
9. `/library/sermons/[sermonId]`
10. `/library/forms/[formId]`
11. `/admin/team/[profileId]`
12. `/admin/permissions/[roleName]`
13. `/admin/locations/[branchId]`

**Singleton/hybrid consumers:** `/settings/profile` and `/admin/church`. Bring their detail framing into the system while preserving existing reusable editors and independent save boundaries.

**Additional surface families:** appointment detail, notification detail, submission detail, media preview, inbox conversation, pending registration review, member risk/engagement explanation, generated report preview. Use shared primitives where appropriate, explicitly document each decision, and preserve established presentations and workflow boundaries. Reports retain their document/print body; inbox retains its conversation reader; intake remains a review/editor workflow. Do not silently create new routes, change recipient/source semantics or replace transactional screens with read-only cards.

**Out of scope:** authentication layouts; registration/public fill forms; create/edit route redesign; dashboards/aggregate analytics; list/register redesign; support/navigation sheets; payment/subscription flows; public help/legal articles. Do not restyle these through global selectors intended for record details.

## Repository and change discipline

- Read applicable AGENTS instructions and relevant installed framework guidance first. Work from current local files, including the user's accepted uncommitted changes. Audit describes the code as of 29 November 2026; resolve any later changes by rereading source.
- Frontend repository: `BelivrHQ-Web`. Backend is on `fix/registry-actions-and-pastor-appointments` from `main`; do not merge backend changes into another branch or change branch ownership as a side effect of this UI task.
- Preserve existing endpoints, payloads, query keys/invalidation, scopes, grants, plan checks, domain formatters and mutation semantics. Keep presentation changes local to frontend unless a separately identified requirement truly needs backend work.
- Do not reset or remove unrelated work, run a live migration, modify actual business records, send messages, charge payments, commit/push or deploy as part of preview/testing.
- Separate verified current behavior, a proposed design, and an existing issue. Do not claim that every observed frontend permission difference is a confirmed backend vulnerability. Verify hook and endpoint policies before drawing that conclusion.

## Visual direction: restrained professional paper design

Create a polished editorial record workspace that feels native to the main app:

- Keep the application's **existing fonts and font sizes**. Body/control text inherits Inter Tight/Inter and record display headings use the existing Fraunces display tokens. Reuse the current typography scale; do not introduce a second font family, import remote fonts, shrink dense content to fit, or independently increase the app's base size.
- Respect the existing **90% desktop workspace width** and equal gutters. Use the existing main layout as the width owner; avoid a nested 90% container that compounds the gutters. The record should use available width and collapse fluidly on tablets/phones. Supporting columns may be bounded; the main workspace must remain fluid.
- Light mode: warm paper canvas, subtly elevated paper cards, fine neutral rules, clear ink hierarchy, restrained shadow. Dark mode: corresponding semantic dark canvas/surfaces/rules/ink, readable secondary text and native controls. Do not force cream/white into dark-mode interactive surfaces.
- All primary buttons, active tabs, selected controls, focus rings and selected-state indicators derive from the user's **selected primary color**. Keep destructive/error and status colors semantic; not every badge should become the primary color. Retain an accessible foreground for every configured accent.
- Use the existing spacing scale consistently: compact navigation row, deliberate identity/header area, one summary band where useful, one clear section or tab hierarchy, consistent card padding and gaps. Define spacing once through shared primitives/tokens.
- Prefer a coherent main paper workspace over repeated nested cards. Group related fields with clear headings and thin separators. Avoid redundant labels, duplicate metrics, marketing filler, decorative gradients as the main organising device, and oversized artwork that pushes useful content down.
- Identity belongs at the top: optional avatar/icon, title, concise subtitle, status/branch/type badges and key metadata. Do not show every optional field as a hero badge. Missing images use shared fallback behavior.
- Place one or two true primary contextual actions visibly. Put secondary and destructive actions in an accessible **horizontal three-dot menu**; keep ordering predictable and destructive actions separated. Back navigation, tour access and action placement must be identical across presets.
- Metadata labels and values share the same alignment rule. Numeric/currency tables may align right, with right-aligned headers and cells. Text wraps safely; long names, IDs, emails, filenames and coordinates cannot widen the page.
- Supporting columns are optional inline page regions, not record drawers. Sticky positioning starts below the real header and stops working when columns stack. Avoid fixed heights that hide content.
- On mobile, identity and actions wrap naturally, content becomes a single readable column, tabs wrap or scroll accessibly according to one documented rule, tables own their horizontal overflow, and footer/actions remain clear of the bottom dock, support launcher and safe areas. Aim for 44px touch targets without changing the inherited text scale.
- The print/export document preview is an intentional exception: preserve physical paper geometry and document colors where they are part of print/PDF parity, while theming surrounding app controls.

Provide a reference preview of the shared system using representative sample records before bulk migration. Show a simple identity record, a complex tabbed workspace, a media-rich record, a permissions/editor hybrid and one compact detail dialog. Preview desktop/mobile and light/dark, then use the same components for actual route migration. Do not leave the preview as a disconnected design demo.

## Component architecture and responsibilities

Use existing components before creating overlapping replacements. Suggested vocabulary (rename to match repository conventions):

- `DetailPage`: frame, main-record states, navigation, header, optional summaries, layout regions, tabs and slot composition.
- `DetailHeader`: identity, accessible heading, subtitle, badges, meta, primary actions and horizontal-dot overflow.
- `DetailNavigation`: existing back link, tour integration and consistent spacing; extend rather than duplicate unnecessarily.
- `DetailSection`: title/eyebrow/description/actions and one shared paper body treatment; reuse/extend SectionCard.
- `DetailFieldList` / `DetailField`: semantic `dl/dt/dd`, typed rendering, wrapping, explicit empty handling and alignment. Unify existing DataList/FieldRow/DataRow/InfoRow variants behind shared primitives where practical.
- `DetailMetrics`: optional summary band using existing StatCard typography, including data scope and independent pending/error states.
- `DetailTabs`: wrapping/overflow strategy, URL support, aliases and per-panel access/lifecycle policy; reuse RecordTabs and UrlTabs.
- `DetailActions`: explicit primary/secondary/destructive intent, authorization result, disabled/pending state, confirmation and href/onSelect semantics. Never trigger a mutation by merely rendering an action.
- `DetailState`: consistent skeleton, forbidden, missing record, transient error/retry, empty relation and unavailable section states.
- Optional `DetailDialog`: focus-trapped compact host for existing dialog families, using body primitives, consistent header/footer and accessible scrolling. It must not change an existing registry with a detail page back into a drawer.
- Specialised domain content remains in existing components: GroupMemberRoster, AttendanceWorkspace, GeneralAttendancePanel, CellGroupGivingPanel, AssetTimeline, PermissionMatrixEditor, ConversationThread, SubmissionsRegister, audio/video/QR/document bodies and form editors.

An illustrative contract, to be refined after inspecting current types:

```tsx
type DetailAction = {
  id: string;
  label: string;
  intent?: 'primary' | 'secondary' | 'destructive';
  visible: boolean;
  disabled?: boolean;
  pending?: boolean;
  confirmation?: { title: string; description: string };
} & (
  | { href: string; onSelect?: never }
  | { href?: never; onSelect: () => void | Promise<void> }
);

type DetailMetric = {
  id: string;
  label: string;
  value: React.ReactNode;
  state: 'loading' | 'ready' | 'error' | 'unavailable';
  scope?: string; // e.g. loaded records, all-time API aggregate, chosen period
  help?: string;
};

type DetailTab = {
  id: string;
  label: string;
  visible: boolean;
  access: 'allowed' | 'restricted' | 'pending';
  render: () => React.ReactNode;
  mountPolicy?: 'active' | 'preserve-draft';
};
```

Do not put all hooks or permission strings into a single generic shell. Domain adapters resolve record identity, route IDs, grants, ownership, actions and content. The shell renders those contracts. Avoid runtime inference based on a pathname, entity name, arbitrary DTO keys or button-label text. Stable IDs drive logic; human labels remain presentation.

Use a few compositional presets, not a component per entity: plain full-width detail, main content with supporting column, identity/profile column with workspace, and specialised workspace content. Presets must reuse the same header/actions/sections/tabs/states. Avoid dozens of boolean props such as isSermon/isFamily/isEvent. Add explicit slots only when an audited case requires them.

## Behavior that must survive migration

### Navigation and tabs

- Registry rows and name links open existing detail routes immediately; no inspector or record drawer. Preserve real links, keyboard Enter, modified click and action/selection event isolation.
- Keep module-specific route parameter identity. Do not interchange visitor record `id` and `visitorId`, member `memberId`, family `familyId`, asset `id`, form `id`, or group IDs without adapters.
- Preserve return paths and useful register search/filter state where supported; use safe internal links and a deterministic back destination for a direct deep link.
- URL-addressable tabs preserve other query parameters, browser back/forward and existing `reported → attendance` aliases. Nested tab groups need distinct names; do not make three nested panels compete for `tab`.
- Choose the first valid permitted tab when the requested/default tab is missing or forbidden. Preserve intentionally visible locked Members/Meeting giving tabs with access explanations on cell groups.
- Keep edits/drafts when switching tabs if intended; avoid querying denied panels and keep active-only fetching for cell giving. A shared shell must not force-mount every specialised panel indiscriminately.

### Queries, states, metrics and formatting

- Initial pending state is not forbidden. Distinguish 404/missing record, 403/denied access, transient network/server failure and genuinely empty content. Provide accurate retry/back actions.
- Show usable main content if an independent secondary query fails. Keep that panel's error/retry local. Never show a query failure, unavailable permission or still-loading result as an authoritative zero or “No records”.
- Each metric states whether it is an API aggregate, all loaded records, a preview subset or a selected period. Do not sum different currencies. Do not use the first record's currency for a mixed ledger. Do not invent totals the API has not provided.
- Replace the member's hard-coded Jan–Jun 2026 presentation with a deliberately defined, data-aware period if chart correction is included; do not relabel arbitrary loaded history as a complete period. Document data completeness and add meaningful coverage.
- Use existing date-only/timezone-safe formatters and money/status/role label helpers. Recurrence is explicit, including weekly, one-time, multi-day, optional date windows and next occurrences. A recurring gathering meeting today is not Past merely because its first occurrence passed.
- Dynamic fields require explicit display mapping: strings, multiline notes, booleans, zero, null/missing, arrays/chips, dates, currencies, attachments, related records and safe media. Display 0 and false correctly. Never stringify an object to `[object Object]` or auto-expose private DTO fields.

### Permissions and mutations

- Backend authorization remains authoritative. Keep UI gating and hook request enabling consistent; do not fetch a restricted panel and merely hide the response.
- Preserve own-department/head and own-cell-leader constraints, linked member identity, church/branch scope, financial-only access, staff_roles plan behavior, assignable roles, Admin HQ self-change protection, protected church-admin permissions, global-template additive-only restrictions and locked super_admin permissions.
- Preserve the latest restored sermon archive/restore/delete and giving edit/delete behavior. Detail migration must not remove recently added register actions or alter their server contracts.
- Preserve the account-menu rule that Plan & Billing is church-admin-only. The audit records a separate notification billing-link policy difference: verify and explicitly resolve policy only within the agreed scope; do not silently broaden access.
- Use existing named confirmation modals, modal dirty/discard handling and reusable create/edit forms. Confirmations use app fonts, dark-mode tokens and selected accent. No browser confirm/alert UI for ordinary app actions.
- Disable duplicate submission, keep pending labels, retain failures for retry and refresh the right query caches. Archive, deactivate, soft delete, purge, restore, remove relationship and convert are distinct actions; do not treat them as synonyms.
- On deletion/purge of the current record, navigate to its valid parent register when appropriate. A failed mutation must not navigate away or show success.
- Existing form errors remain closeable three-second toasts where that is the app contract; do not reintroduce generic “saving details” text. Inline field validation, durable load-error recovery and domain permission explanations are distinct from transient form submission errors.
- No mutation on mount, preview, render or tab switch, except explicitly preserved domain behavior such as notification mark-read after owned detail has successfully loaded. Notification fetch failure must not mark it read.
- Personal gathering preparation checks remain account/record-scoped local-browser data, with honest storage failure handling. They must never imply attendance or team preparation was saved to the server.

### Media and specialised bodies

- Sermons keep audio, supported embed or direct video, original/download links, safe playback URL helpers, bookmarks, related series and separate media-edit workflow.
- Assets keep status/condition, permission-specific timeline/maintenance/loans, QR generation confirmation and yearly depreciation table. Extract page-neutral content from the drawer-named component without restoring drawers.
- Forms keep ordered schema, required/type labels, share eligibility, existing public token security, confirmed token regeneration, submissions/attachments/review, and published member-fill route.
- Staff and roles keep permission provenance/effective permission matrices, read-only variants, inline editors and bottom action/discard behavior.
- Inbox keeps conversation grouping, sender/recipient semantics, selected-message fallback on thread error, truncation note, mobile return and existing compose/reply draft flow.
- Intake keeps correction/review and approve/reject confirmations. A preview cannot accidentally accept a registration.
- Risk/engagement factors are normalized indicators, not probabilities or newly invented predictions.

## Migration sequence and required outputs

1. Reconcile the embedded audit with current files. Produce a route-to-preset matrix and list every specialised body, action, tab and permission contract. Explicitly record pages with no standalone route and decide whether they reuse body primitives or the compact host.
2. Implement the shared shell/primitives and theme/responsive rules with representative reference previews. Keep business hooks in their adapters. Reuse existing form/table/confirmation systems.
3. Migrate simple identity details: Branch, Visitor, Family. Verify field and action parity, then Member with histories/notes.
4. Migrate Department and Cell group, including ownership, URL aliases, roster/removal, named/reported separation and financial-only roles.
5. Integrate Service and Event workspace chrome. Preserve their nested domain panels, recurrence, capacity and local preparation behavior; resolve permission-dependent tab defaults.
6. Integrate Asset and Sermon specialised bodies, then Form definition and submissions.
7. Integrate Team member and Role matrix, preserving inline editor state, locked/protected permissions and fixed-bar clearance; then singleton My profile and Church framing.
8. Align existing compact detail readers where suitable, document justified exceptions, remove only genuinely unused presentation duplication and keep navigation/support sheets outside scope.
9. Verify every migrated route and relevant variant using fixtures, desktop/mobile, light/dark and selected accents. Inspect actual captures after each module; do not claim visual completion based only on build success.
10. Deliver the component API, route/preset migration map, screenshots/gallery, verification report and concise remaining limitations. No commits, pushes or deployment without explicit instruction.

## Verification and acceptance criteria

- Every one of the 13 routed record details uses the shared shell, or a clearly documented specialised preset that composes that same shell. Both singleton hybrids have a documented integration. Every additional family has an explicit migrate/reuse/exception decision.
- Field/action parity is checked against the embedded audit and current source, including optional/dynamic data, statuses, links, date/currency semantics, archives and owned-role variants.
- Browser coverage: desktop around 1440px, laptop around 1280px, phone around 390px and narrow phone around 320px; light and dark; default and at least one other configured primary accent. Use representative combinations efficiently, but inspect every migrated route in desktop and mobile and both themes.
- Check long titles/emails/filenames/notes; missing photos and broken images; zero/null/false; no related records; large rosters; media unavailable; archived/missing/forbidden records; initial pending; main and isolated subquery errors; mutation pending/failure/success; tab deep links, invalid tab and browser history.
- Include branch/HQ, own/other group, finance-only, read-only, missing read/update/delete, locked role, church-admin protections and plan-restricted staff-role scenarios. Assert protected APIs are not requested when denied; mock writes and prove confirmation occurs before requests.
- Test mobile header/actions/tabs, safe-area and dock clearance, sticky supporting regions, keyboard navigation/focus visibility, accessible names, dialog focus trap/return, single meaningful h1 per routed detail, semantic fields, scoped table overflow and no nested scroll trap.
- Confirm horizontal dots everywhere in the new action system and consistent action ordering. No extra menu wrapper, hidden primary action, overlapping controls or accidental row navigation from menu/checkbox clicks.
- Add meaningful unit tests for shared state/tab/action/renderer contracts and browser regressions for real workflows. Do not add assertion-only tests mirroring CSS or implementation text. Run applicable TypeScript, scoped lint, existing UI-contract audit, production build and appropriate regression suites. Do not repeat heavy checks after passing unless changes or findings justify it.
- Keep screenshots and factual test results. Source audit, fixture browser evidence and live authorization validation are different forms of evidence: label them accurately.

## Embedded audit: current inventory and variations

The following inventory is part of this prompt, not an instruction to invent currently absent features. The audit's risks identify migration decisions and verification needs. Preserve current domain behavior unless an explicit requirement above calls for a correction, and explain any deliberate difference.

# Detail-page audit — 29 November 2026

Source-level audit of current local frontend, including uncommitted changes; not a fresh live browser or backend authorization audit. No application implementation changed.

Coverage: 104 app page entry files enumerated; **13 routed record-detail pages**, **2 singleton detail/editor hybrids**, and **8 additional detail/reader/review surface families**. Additional component variants are listed within their parent family. These counts describe frontend surfaces, not database entity counts.

## Scope and boundaries

Included every dynamic record-detail route under the Paper app and its delegated content. Also included details displayed through dialogs, embedded readers, singleton profile/church pages and document previews. Registry-only modules do not gain a fictional detail page in this inventory. Authentication pages, create/edit/fill workflows, dashboards, aggregate analytics, register/filter pages, check-in desks and documentation/legal content are not record-detail pages. Their current presentations must not be accidentally migrated by a broad route matcher. Existing create/edit forms remain governed by the form system.

Public `/help/[slug]` and `/[legalPage]` are article/document detail routes, not authenticated business-record pages. `/forms/public/[publicToken]`, `/register/public/[token]`, `/library/forms/[formId]/fill`, payment completion and subscription routes are transactional/form flows. Keep their own branding, authentication and layout contracts.

## Reuse families

| Family | Consumers | Shared opportunity |
|---|---|---|
| Identity record | Member, Visitor, Family, Branch | Shared avatar/icon, identity, badges, metadata and related records. |
| Membership workspace | Department, Cell group | Shared header/tabs and embedded rosters/attendance; domain permission adapters. |
| Gathering workspace | Service, Event | Shared schedule/recurrence, capacity, people and optional personal preparation. |
| Asset workspace | Asset | Timeline, QR, histories and depreciation slots. |
| Content record | Sermon, Form definition | Media/description or questions/submissions, sharing and related-content slots. |
| Access workspace | Team member, Role | Identity and permission/security/matrix content; explicit inline-edit/dirty behavior. |
| Singleton account/settings | My profile, Church identity | Use same visual primitives around existing reusable form editors. |
| Compact or document reader | Appointment, Notification, Submission, Media, Inbox, Intake, Scoring, Report | Reuse body primitives selectively; preserve presentation and workflow semantics. |

## Complete routed inventory

### 1. Member — `/people/members/[memberId]`

**Layout:** Back navigation; identity card; three summary cards; tabbed content; two-column overview.

**Identity and summary:** Photo/initials, full name, active/inactive/suspended/transferred status, Archived badge, member-since date, city, first three custom-field badges.

**Fields and metrics:** Email; phone; WhatsApp; birthday; address; city/state; status; member since; all custom fields; pastoral notes. Metrics: number of loaded gifts and their sum, loaded attendance count and most recent check-in, membership year and created date.

**Navigation/tabs:** Overview & notes (default); Giving (permission gated); Attendance. Uses local Radix tabs rather than URL tabs.

**Embedded content and relations:** Giving history table (amount/currency, date, status), six-month giving chart; attendance history table (gathering, check-in date, source); inline note composer with dirty guard.

**Actions:** Email; Call; Edit modal; Archive/Restore with confirmation; Deactivate via DeleteMemberDialog; Save note.

**Permission/ownership contracts:** members:all:update for edit/archive/restore/note; members:all:delete for Deactivate; giving:records:read for giving query/tab. Attendance history hook is enabled by member ID without a separate frontend attendance grant check.

**Variations and states:** Active/archived; photo/no photo; optional contact/custom fields; giving denied/empty/populated; notes empty/present/dirty; history loading/error/retry.

**Migration risks/decisions:** Giving trend is explicitly Jan–Jun 2026 and titled Giving across 2026. Sum uses currency of first returned gift; verify mixed-currency handling. Loaded history counts must not be relabelled all-time totals. Main record has missing/error separation; summary cards do not independently expose every history error.

**Sources:** `src/app/(paper)/people/members/[memberId]/page.tsx`, `src/app/(paper)/people/members/[memberId]/member-detail.tsx`

### 2. Visitor — `/people/visitors/[visitorId]`

**Layout:** Back navigation; identity card; three-column section grid; full-width visit history.

**Identity and summary:** Initials avatar, full name, follow-up status, linked converted-member badge, first-visit date and branch.

**Fields and metrics:** Email; phone; WhatsApp; gender; follow-up status; assigned staff; branch; registered date; notes; dynamic custom fields. Follow-up options: New, Contacted, Scheduled, Interested, Converted, Dropped off.

**Navigation/tabs:** No tabs.

**Embedded content and relations:** Visit history (up to 50 requested records): service/event name, category, check-in date; total from response metadata; converted member link.

**Actions:** Email; Call; Edit; Convert to member if not converted; Delete; confirmed inline follow-up status update.

**Permission/ownership contracts:** visitors:list:update OR visitors:update; analogous delete alternatives; attendance:records:read gates visit-history display and hook request.

**Variations and states:** Converted/unconverted; assigned/unassigned; optional contacts/notes/custom data; follow-up statuses; attendance permission/loading/empty/populated.

**Migration risks/decisions:** Visit-history error currently falls through to the no-visits branch rather than a dedicated error panel. Preserve opaque visitor record ID versus visitorId distinctions. Do not replace conversion workflow with generic editing.

**Sources:** `src/app/(paper)/people/visitors/[visitorId]/page.tsx`

### 3. Family / household — `/people/families/[familyId]`

**Layout:** Back navigation; household hero; three metric cards; main roster plus sticky 300px supporting column.

**Identity and summary:** Home icon, family name, Archived badge, number of people and head-of-household summary.

**Fields and metrics:** Family name; head; member count; active/archived status; created date. Metrics: people together, linked records, created date.

**Navigation/tabs:** No tabs.

**Embedded content and relations:** Embedded unified family roster: member identity, relationship, head marker, member detail links, Remove action. Supporting household notes/summary and care guidance.

**Actions:** Edit family; Add member; Delete when not archived; Remove family member through a named confirmation dialog.

**Permission/ownership contracts:** families:update for edit/add/remove; families:delete for Delete.

**Variations and states:** Head assigned/missing; active/archived; roster empty/populated; linked/unlinked member records; loading/query failure/not found.

**Migration risks/decisions:** Roster builds member-detail href from member.memberId; guard missing member IDs rather than generating a route ending in undefined. Head and relationship semantics must survive generic roster composition.

**Sources:** `src/app/(paper)/people/families/[familyId]/page.tsx`

### 4. Service — `/gatherings/attendance/services/[serviceId]`

**Layout:** Back navigation; shared gathering hero; top-level workspace tabs; sticky 290px next-steps panel; People content has another attendance workspace and a 320px schedule/giving column.

**Identity and summary:** Service name/type, recurrence-derived date/day/window and times; Paused and Archived badges.

**Fields and metrics:** Category; Repeats; Day; optional start/end window; Start; End; Branch-tied/Church-wide; Added. Overview metrics: all-time attendanceCount and loaded recent named check-ins.

**Navigation/tabs:** Overview (default), People, Preparation. People contains Named check-ins and permission-gated Reported totals. Top-level workspace tabs are local state.

**Embedded content and relations:** Named attendance previews first 12 loaded records: person/avatar, guest/member, date/source, category; overflow message. GeneralAttendancePanel for reported counts. Giving total, gift count, four top category amounts and proportional bars; link to full ledger.

**Actions:** Open the desk in next-steps panel and attendance section; personal preparation checklist.

**Permission/ownership contracts:** attendance:checkin:create for desk; giving:records:read independently gates giving query/panel; useCanViewGeneralAttendance(service) for reported counts. Existing hooks own attendance read gates.

**Variations and states:** Weekly/one_time/multi_day; paused/active/archived; start/end optional; named attendance separate from headcounts; giving denied/empty/loading/populated; private browser checklist storage failure.

**Migration risks/decisions:** Do not combine named attendance with reported totals. Preparation tasks are personal browser data, not server/team completion. Nested tab state needs namespacing; avoid losing direct links or showing misleading zero totals on failed subqueries.

**Sources:** `src/app/(paper)/gatherings/attendance/services/[serviceId]/page.tsx`, `src/components/gatherings/gathering-workspace.tsx`

### 5. Event — `/gatherings/events/[eventId]`

**Layout:** Gathering hero with optional capacity meter; Overview/People/Preparation and sticky next-steps panel; nested registrations/attendance/tiers in People.

**Identity and summary:** Title, mapped event type, Upcoming/Past, branch, Archived; schedule with recurrence/next occurrence; venue; description; capacity/registered/remaining places; Free entry or price/ticketed badge.

**Fields and metrics:** Start/end date and time; recurrence; next occurrence; location; description; capacity; registration count. Metrics: Registered, Attended, Walk-ins, No-shows derived from permitted registration/attendance query results.

**Navigation/tabs:** Top level Overview, People, Preparation. People: Registrations, Attendance, Tiers when paid. Attendance: named and reported. Nested default is registrations even when that trigger is hidden.

**Embedded content and relations:** Registration rows: member, tier, quantity, payment status, check-in state, ticket code. Attendance rows: person/walk-in, category, timestamp. Tier cards: name, price, description, capacity. GeneralAttendancePanel. Personal preparation checklist.

**Actions:** Check-in desk; Tiers management when ticketed; Edit if not archived; Review preparation.

**Permission/ownership contracts:** events:registrations:read; events:checkin:read; events:checkin:create; events:tickets:read for Tiers management link; events:update for Edit. useEventTiers itself is enabled by event ID and the paid-event tier panel has no matching ticket-read condition.

**Variations and states:** Free/paid; one-time/weekly/multi-day; current recurrence versus historical start; capacity set/unlimited; active/archived; each permission combination; no registrations/attendance/tiers.

**Migration risks/decisions:** Resolve first accessible nested tab rather than assuming registrations. Audit tier endpoint/panel authorization parity before migration; not an assertion of a backend exposure. Stats are derived from loaded results, not an independent authoritative aggregate. Preserve recurrence-aware Upcoming status and personal-only preparation.

**Sources:** `src/app/(paper)/gatherings/events/[eventId]/page.tsx`, `src/components/gatherings/gathering-workspace.tsx`

### 6. Department — `/gatherings/groups/[deptId]`

**Layout:** PageHeader with back action in header; description/badges; three summaries; URL tabs; full-width content.

**Identity and summary:** Department name/description, branch, Archived, Your department. Metrics: member count, roster leader/assistant count, department head.

**Fields and metrics:** Description; Head; Branch; Status; Created; Updated.

**Navigation/tabs:** Overview (default); Members; Attendance. URL tab aliases reported → attendance. Attendance has individual and permitted general totals.

**Embedded content and relations:** GroupMemberRoster with search/sort/paging/export and confirmed individual/bulk removal; branch-scoped add-member picker with member/leader/assistant_leader role; DepartmentAttendancePanel; GeneralAttendancePanel.

**Actions:** Back; Edit department; Add member; Remove member(s); record meeting attendance/reported totals through their panels.

**Permission/ownership contracts:** departments:update plus ownership for restricted department heads; linked profile.memberId must match headMemberId; archived departments cannot be managed. General attendance uses separate reported-count permission helper.

**Variations and states:** Own/other department; staff versus department head; archived; head missing; empty roster; named/reported attendance; tab alias compatibility.

**Migration risks/decisions:** Primary query error and absent department share one could-not-be-loaded EmptyState with Retry, unlike other detail pages. Keep ownership rules and parent/leader editor scope outside generic presentation.

**Sources:** `src/app/(paper)/gatherings/groups/[deptId]/page.tsx`, `src/components/departments/department-detail-content.tsx`

### 7. Cell group — `/gatherings/groups/cell/[groupId]`

**Layout:** PageHeader; permission-gated three metrics; URL tabs; active-panel-only mounting; overview can show nearby groups.

**Identity and summary:** Group name, leader or missing-leader fallback, meeting day/time, branch, Archived, Your group. Metrics: members, meetings held, average attendance.

**Fields and metrics:** Leader; Branch; Meeting day; Time; Coordinates; Added. Nearby groups show name and distance, limited to five.

**Navigation/tabs:** Overview; Members (visible even if inaccessible); Attendance when details or reported-count access; Meeting giving (visible with access explanation). URL alias reported → attendance.

**Embedded content and relations:** GroupMemberRoster; meeting-date selector with named MeetingAttendanceTable; general headcounts; separate CellGroupGivingPanel; nearby group detail links.

**Actions:** Back; Edit group; Add member; Remove individual/bulk; Record Attendance; meeting giving actions delegated to panel.

**Permission/ownership contracts:** cell_groups:details:read for roster/summary/named attendance requests; cell_groups:create for member management plus ownership; cell_groups:update for edit plus ownership; cell_groups:own:read identifies restricted leaders; cell_groups:giving:read independent of roster; reported totals separately gated.

**Variations and states:** Own/other group; leader/staff/finance-only; archived; missing coordinates or leader; attendance summary failure/retry; members and giving access messages; giving queried only on its active panel.

**Migration risks/decisions:** Keep roster and financial permissions independent, active-panel request boundaries, old tab alias, date state, and locked leader/branch edit semantics for own-group leaders.

**Sources:** `src/app/(paper)/gatherings/groups/cell/[groupId]/page.tsx`

### 8. Asset — `/operations/assets/[assetId]`

**Layout:** Back/Edit navigation; page presentation of legacy-named AssetDetailDrawer; asset hero; URL tabs in page mode. No drawer is opened by the registry.

**Identity and summary:** Boxes icon, name, asset tag, brand/model, status, condition; next scheduled/in-progress maintenance date/type where permitted.

**Fields and metrics:** Image; Category; Department; Branch; Custodian; Serial number; Storage location; Purchase date; Purchase price; Current value; Depreciation method; Description; Notes.

**Navigation/tabs:** Timeline first if loans or maintenance readable; Overview; QR; Maintenance if permitted; Loans if permitted; Depreciation. Page uses URL tabs; legacy drawer mode remains in component implementation.

**Embedded content and relations:** AssetTimeline combines permitted loans/maintenance. QR image/data. Maintenance: type/status/scheduled/completed/cost/performed by. Loans: borrower/status/loan/expected/actual return dates. Depreciation summary purchase/depreciated/current and yearly Opening/Depreciation/Closing table.

**Actions:** Edit asset page; confirmed Generate/Refresh QR. Loan/maintenance management primarily lives in separate registers/forms, not this read-only history.

**Permission/ownership contracts:** assets:list:update for Edit; assets:list:create for QR generation; assets:maintenance:read and assets:loans:read for history queries/tabs; remaining queries retain existing hook/API policies.

**Variations and states:** Loan-only/maintenance-only/both/neither; optional image/brand/model; QR absent/loading; independent subquery errors; no depreciation; status/condition variations; page versus dormant drawer presentation.

**Migration risks/decisions:** Rename/extract page-neutral detail content without reintroducing drawer entry points. Default tab must be accessible when history grants change. Keep QR generation confirmation and per-panel recovery.

**Sources:** `src/app/(paper)/operations/assets/[assetId]/page.tsx`, `src/components/assets/asset-detail-drawer.tsx`

### 9. Sermon — `/library/sermons/[sermonId]`

**Layout:** Back navigation; accented identity/media card; Summary plus 320px Details column; optional related-series list.

**Identity and summary:** Title, series link, preached date, branch, Archived, speaker, scripture, duration and tags.

**Fields and metrics:** Summary/description; Preached; Speaker; Scripture; Series; Length; In the archive since. Audio URL and video source are separately handled.

**Navigation/tabs:** No tabs.

**Embedded content and relations:** Native audio player; supported embedded-video iframe or native video player; original video/download-audio links; up to six queried related sermons excluding current record, shown only with series.

**Actions:** Save/unsave bookmark; Edit page; confirmed Archive/Restore/Delete; copy audio link; media download/open; related sermon/series links. Delete returns to sermon register.

**Permission/ownership contracts:** sermons:update for Edit/archive/restore; sermons:delete for Delete; bookmarks retain existing hook policy.

**Variations and states:** Audio only/video only/both/neither; supported embed versus direct video; summary missing; series missing/no siblings; bookmarked/unbookmarked; archived; duration unknown.

**Migration risks/decisions:** Preserve independent audio/video workflow, safe URL helpers, native controls and related-record navigation. Existing heading differs slightly from DetailHeading; do not remove domain-specific playback to fit metadata-only cards.

**Sources:** `src/app/(paper)/library/sermons/[sermonId]/page.tsx`, `src/components/sermons/use-sermon-management.tsx`

### 10. Form definition — `/library/forms/[formId]`

**Layout:** Back navigation; status/action-heavy hero; three metrics; embedded submissions register; questions and metadata underneath.

**Identity and summary:** Title/description, Draft/Published/Closed status, Public/Members only, Archived and branch badges.

**Fields and metrics:** Answers count; question count; unique-response indicator; submission limit/no cap; ordered fields with type and required marker; unique field; submission limit; template flag; created date.

**Navigation/tabs:** No page tabs; submissions register owns its filters/views.

**Embedded content and relations:** SubmissionsRegister with source/status/sort/search/paging, review/edit/approve/reject and answer details/attachments; form fields catalogue; live public URL only if eligible.

**Actions:** Copy public link; Open live form; Share (also copies link); Change form status; confirmed New link that invalidates old link; Open/fill as member; Edit in builder.

**Permission/ownership contracts:** forms:list:update for management; published + forms:list:read for member fill; hasLivePublicFormLink determines share availability; submission child retains independent read/review grants.

**Variations and states:** Draft/published/closed; public/private; archived; token active/inactive; capped/unlimited; unique responses; no fields/submissions; form/template.

**Migration risks/decisions:** Keep share-link eligibility and regeneration confirmation; do not leak tokens into generic telemetry or reset links during rendering. Preserve full submission/review workflow rather than flattening answers into the parent metadata.

**Sources:** `src/app/(paper)/library/forms/[formId]/page.tsx`, `src/components/forms/submissions-register.tsx`

### 11. Team member / staff profile — `/admin/team/[profileId]`

**Layout:** Back navigation; fixed 280px profile summary column plus main tab workspace, stacking on mobile; uses legacy Card/DataRow styling inside tabs.

**Identity and summary:** Avatar from profile/linked member with fallback, full name, roles, account status, HQ indicator; sidebar Email/Phone/Branch/Church/Joined.

**Fields and metrics:** Account: Profile ID, User ID, First/Last Name, Email, Phone, Branch, Status, Created, Last Updated. Linked member: name/ID/contact/gender/date of birth/address/status. Security: MFA, account status, Last Sign In.

**Navigation/tabs:** Account Info (default); Role & Permissions; Security. URL tabs, force-mounted hidden panels preserve edit state.

**Embedded content and relations:** Inline account editor; linked-member profile link; assignable-role selector; effective permission matrix with permission provenance and dynamic action columns; Admin HQ access switch.

**Actions:** Edit/Save/Cancel account data; change/save assigned roles; toggle Admin HQ immediately with rollback on error.

**Permission/ownership contracts:** profiles:update for account; roles:update for role management; profiles:update + church_settings:update and target must not be self for HQ switch; staff_roles plan feature controls multi-role selection.

**Variations and states:** Linked member absent/present; image failures; single/multiple roles; role management denied; plan restrictions; self/other target; HQ/non-HQ; active/inactive; MFA on/off; unsaved account/role state.

**Migration risks/decisions:** An inline summary column is not a record drawer and remains allowed. Keep permission provenance, self-protection, role assignability, and plan-dependent selection; do not turn the matrix into generic editable booleans.

**Sources:** `src/app/(paper)/admin/team/[profileId]/page.tsx`, `src/components/users/user-detail-sidebar.tsx`, `src/components/users/user-detail-content.tsx`

### 12. Role / permission matrix — `/admin/permissions/[roleName]`

**Layout:** Back link and plain heading/description; four summary cards; matrix card; optional reset section; fixed dirty-state action bar.

**Identity and summary:** Resolved role label/description; Locked, Custom, Customized or Default badges.

**Fields and metrics:** Granted count; available permissions/surfaces count; session added count; session removed count. Matrix groups resources and permission actions.

**Navigation/tabs:** No page tabs.

**Embedded content and relations:** PermissionMatrixEditor; ResetRoleDialog; existing modal discard guard. Saves an explicit selected permission-ID set.

**Actions:** Toggle permission; Save permissions; Discard; Reset to global defaults with confirmation.

**Permission/ownership contracts:** roles:read; roles:update; super_admin locked; church_admin mandatory PROTECTED_ADMIN_PERMISSIONS cannot be removed; global templates additive-only; church-owned custom roles allow revocation.

**Variations and states:** Locked/platform; read-only viewer; global default/customized/custom; protected permission; dirty/clean/saving; available-permissions secondary query.

**Migration risks/decisions:** This is a detail/editor hybrid. Shared shell must accept an editable-workspace body and bottom-action slot. Preserve all safety semantics and do not copy fixed positioning that collides with mobile dock/support.

**Sources:** `src/app/(paper)/admin/permissions/[roleName]/page.tsx`, `src/components/roles/permission-matrix-editor.tsx`

### 13. Branch / location — `/admin/locations/[branchId]`

**Layout:** Back navigation with Edit and overflow management; identity/address hero with member count; two equal contact/record sections.

**Identity and summary:** Initials avatar, branch name, Headquarters and Archived badges, full address, assigned-member count.

**Fields and metrics:** Email; Phone; City; State; Country; Members assigned; Role (Headquarters/church-wide access or gathering place); Opened; Last changed. Street address is shown in hero.

**Navigation/tabs:** No tabs.

**Embedded content and relations:** BranchFormDialog and ArchiveConfirmDialog; no embedded member roster despite member count.

**Actions:** Edit; Archive active branch; Restore archived branch; Delete forever only when archived. Archive/restore/purge share named confirmation with the matching mutation.

**Permission/ownership contracts:** branches:update for Edit/Restore; branches:delete for Archive/Delete forever; backend branch scope remains authoritative.

**Variations and states:** Headquarters/regular; active/archived; address/contact missing; no members; loading;404; other API errors.

**Migration risks/decisions:** Uses PageQueryError for non404 failures rather than RecordQueryError. Preserve archive-versus-permanent-delete distinction. No explicit detail-page redirect after purge in current source; specify navigation after successful removal.

**Sources:** `src/app/(paper)/admin/locations/[branchId]/page.tsx`

## Singleton, compact and embedded details

### 14. My profile — `/settings/profile`

Self-profile detail/editor hybrid: avatar upload (image, maximum 5MB), name, roles/status, editable first name/last name/phone, account church/branch/since/status, security and notifications links. Uses PageForm/FormActions and main account hooks; email identity is not casually rewritten. Preserve self-service restrictions, upload progress/errors and discard behavior.

**Sources:** `src/app/(paper)/settings/profile/page.tsx`

### 15. Church identity/settings — `/admin/church`

Singleton detail/editor hybrid: church logo/identity, Church Name, Denomination, Phone, Website, Address, City, State, Country; separately managed Email; Preferences timezone and currency. church_settings:update controls management. Separate mutations and dirty/save boundaries for church profile, email and preferences; preserve exports/receipts consumers.

**Sources:** `src/app/(paper)/admin/church/page.tsx`, `src/components/settings/general-settings-tab.tsx`

### 16. Appointment detail — `/connect/appointments (dialog)`

520px desktop, max90vh scrolling dialog; title/status; With pastor name/role/avatar; Who member/person or visitor and avatar/fallback; scheduled date/time; optional location and purpose/notes. Receives Appointment from parent; no own detail fetch and no management footer. Parent owns edit/status actions. Branch pastor/senior pastor role labels and visitor identity must remain distinct.

**Sources:** `src/components/appointments/appointment-detail-dialog.tsx`

### 17. Notification detail — `/notifications (dialog; also reusable from notification surfaces)`

Large 3xl/max85dvh dialog; type and Read/Unread; title, received time, full body, derived context key/value pairs. Fetch owned detail before marking read; separate load failure/retry and mark-read failure/retry. Related-record destination gated through notificationLink and permissions; Delete confirmation; Close; optional onDeleted. Preserve existing owned-record behavior. Billing-related link policy currently permits church_admin or super_admin in this component, unlike church-admin-only account menu; record as a policy consistency decision, not an automatic change.

**Sources:** `src/components/notifications/notification-detail-dialog.tsx`, `src/lib/notification-details.ts`

### 18. Form submission detail — `/library/forms/[formId] and /library/forms/submissions (dialog)`

560px/max85vh dialog; status and respondent/source; submission timestamp/member-vs-public origin; dynamic answers resolve schema labels, arrays as chips, null as empty text; external attachment links; rejection reason when present. No own fetch, approval buttons or edit fields inside this read-only dialog; parent owns review actions. Include public and member respondents, anonymous/missing attribution, schema missing and empty answers.

**Sources:** `src/components/forms/submission-detail-dialog.tsx`, `src/components/forms/submissions-register.tsx`

### 19. Media asset preview — `/library/media (dialog)`

620px dialog; filename, folder, bytes, visibility and created date. Image/audio/video/document variants through MediaPreviewBody; copy link, open original, permission-gated Visibility and Delete. Audio currently uses autoPlay. Preserve safe media handling and fallback external document link; route does not currently exist per asset, so do not invent a deployed deep link.

**Sources:** `src/app/(paper)/library/media/page.tsx`

### 20. Inbox conversation — `/connect/inbox (embedded reader)`

Split list/reader on desktop; selected reader/back-to-list on mobile, not a drawer. Subject, from/to, recipient count, date/read status, grouped thread up to200 messages with truncation note, sender/avatar/date/body bubbles. Reply/compose, confirmed mark-unread/archive/restore/permanent-delete; query loading/error and retry. Thread failure retains selected message. Browser draft composer and mail permissions remain independent. No current per-message route.

**Sources:** `src/app/(paper)/connect/inbox/page.tsx`, `src/components/email/conversation-thread.tsx`

### 21. Pending registration review — `/people/members and /people/visitors (Pending registrations)`

Review registration dialog, branch context, schema-defined FormFieldsRenderer prefilled answers, correction before acceptance, required validation, pending-blocked controls, footer review actions, second confirmation for approve/decline and rejection reason where required. Both member/visitor variants; not merely a read-only details card. Preserve separate review permission, corrected answers and partial/bulk result behavior.

**Sources:** `src/components/intake/intake-register.tsx`

### 22. Member risk/engagement explanation — `/people/pastoral/risk and /people/pastoral/engagement (dialog)`

520px/max90vh explanatory dialog using FormDialogContent despite read-only body: member name, normalized-factor disclaimer; risk score/level and factor bars; engagement score and bars; suggested follow-ups. Loading/refetch, failure and no-score branches; risk-only/engagement-only/both. Factors are normalized indicators, not probabilities. Preserve this explanation and do not invent predictions.

**Sources:** `src/components/pastoral/member-scoring-dialog.tsx`

### 23. Generated report document — `/insights/reports (document preview)`

ReportPagePreview supports sections/blocks, period, branch, church, zoom and zoom callback; summary metrics and full column/row appendix data, empty sections and document pagination/presentation. Export/print surface uses deliberate fixed paper colors and typography for a document, distinct from app chrome. Retain report/PDF parity and print layout rather than wrapping physical pages in ordinary metadata cards.

**Sources:** `src/components/reports/report-page-preview.tsx`

## Existing shared building blocks

- `components/paper/section.tsx`: DetailNavigation, DetailHeading, PageHeader, SectionCard; navigation includes guided-tour integration. DetailHeading and PageHeader already share much of their responsive display scale.
- `components/paper/primitives.tsx`: DataList, FieldRow, PersonAvatar, EmptyState, RowActions.
- `components/shared/record-tabs.tsx` and `url-tabs.tsx`: wrapping tabs and URL tab/history support, including aliases.
- `components/shared/unified-register-table.tsx`: related-record tables already standardized; reuse embedded mode rather than a second table system.
- `components/gatherings/gathering-workspace.tsx` and `attendance/attendance-workspace.tsx`: existing domain workspace composition.
- `components/shared/record-query-error.tsx`, `page-query-error.tsx`, loading/empty/error components: currently mixed across details.
- Shared confirmations: ManageConfirmation, ArchiveConfirmDialog, entity-specific delete dialogs, modal unsaved-change confirmation. Preserve semantics and server handlers.
- `components/shared/detail-management-menu.tsx` uses vertical dots and is consumed by visitor/sermon presentation helpers; current routed pages do not uniformly use it. New standard should use the requested horizontal dots.
- AssetDetailDrawer contains both page/drawer presentations; current asset register uses direct detail navigation. Inspector/provider and NotificationsDrawer files remain, but source presence does not prove a registry still opens them. Searches found no live registry useInspector consumer.

## Cross-cutting gaps and requirements

1. **Multiple page skeletons:** manually assembled cards, PageHeader, GatheringWorkspace, profile sidebar and a drawer-named page body. Standardize frame/header/navigation/sections without erasing domain bodies.
2. **Tabs:** local state, URL tabs, nested tabs and force-mounted hidden panels coexist. Specify URL parameter namespaces, first accessible default, aliases, focus, browser history and draft preservation.
3. **Actions:** Edit/back/primary/destructive actions occupy different places and mix pills, icon buttons and menus. Standardize placement, horizontal ellipsis, visible primary action, confirmations, loading and success navigation.
4. **Independent data states:** main 404, forbidden, transient failure and unrelated section failures require different presentations. Visitor history and some derived stats currently conflate no data with failed/unavailable data. Department/asset primary error handling differs from RecordQueryError consumers.
5. **Honest counts:** member history metrics and event stats derive from returned records; service distinguishes aggregate attendanceCount from recent rows. Carry scope/completeness/loading/error/currency metadata with every metric. Never turn missing permissions into an authoritative zero.
6. **Permissions:** visibility and request enabling must agree. Preserve church/branch scope, own-group/head restrictions, financial independence, plan features, protected role permissions and self-HQ protection. Identified event tier and attendance-history differences require verification, not blanket weakening.
7. **Dates/currencies:** shared date-only versus timestamp handling; recurrence labels/next occurrence; no hard-coded chart year; separate totals by currency. Preserve configured timezone/currency and local calendar semantics.
8. **Dynamic values:** custom fields, schema answers, arrays, attachments, long names, missing values, user roles, statuses and related links need typed renderers. Never expose the entire DTO automatically.
9. **Responsive/themed layout:** inherit 90% desktop workspace frame, app fonts and existing font sizes, semantic light/dark and selected-accent tokens, aligned metadata, wrapping action groups, reachable focus and mobile dock clearance. Do not introduce fixed desktop widths on the main frame.
10. **No registry drawers:** existing detail pages open directly. Inline profile columns are permissible layout regions; support/navigation sheets are outside record details. New routes for dialog-only entities are a separate explicit scope decision.
11. **Mixed read/edit views:** notes, role assignments, account editors, permission matrices and review corrections need dirty protection and existing form/confirmation components. A detail shell is not a replacement form engine.
12. **Paper design:** restrained paper surfaces, thin rules, clear hierarchy, spacing and one accent; avoid ornamental panels and duplicated badges/metrics. Printed report paper may remain intentionally fixed-color.

## Audit limitations

This is a current-code inventory and design/migration specification. No new screenshot sweep, live role test, backend endpoint audit, performance benchmark or source refactor was performed for this documentation task. Permission notes describe frontend gates and observed hooks; backend remains authoritative. Conditional/live-data variants are inferred from code, not claimed as all exercised in a browser. A migration must verify every included page and variant on desktop/mobile and light/dark.

## Completion report

State what was migrated, why the final composition supports every audited variation, how it was verified, and any remaining limitations. Link the actual component files, migration matrix and desktop/mobile evidence. Do not report unexecuted browser cases as passed or silently omit an audited family.
