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
