# Register Table Standard — audit and migration ledger

Audit captured before implementation on 2026-11-28. Source paths below are relative to BelivrHQ-Web. This ledger records existing handlers; migration must preserve their scope, permissions and confirmations.

## Architecture inventory

- `shared/list-table.tsx`: Paper grid inference, selection, bulk registry, extra fields, toolbar and scrolling; duplicates native behavior.
- `ui/table.tsx`: native rendering with a second selection/column/bulk/extra-field implementation.
- `shared/table-card.tsx`: surface/export scope and pagination.
- `shared/list-toolbar.tsx`: persistent search, module filter/display drawer, registered resets and saved views.
- `shared/register-table-toolbar.tsx`, `column-selector.tsx`, `table-options.tsx`, `table-view-controls.tsx`: duplicated column entry points and nested display popovers.
- `shared/list-pagination.tsx` and `table-pagination.tsx`: shared footer and compatibility API.
- `contexts/table-columns-context.tsx`, `list-bulk-context.tsx`, `table-export-scope.tsx`: column/export and permission-aware bulk contracts.
- `hooks/use-table-layout.ts`, `use-column-alignment.ts`: native DOM inference/alignment; remove if unified renderer supersedes them.

## Existing record consumers and behavior

| Source | Renderers | Query/filter/sort state | Pagination / actions / views |
| --- | --- | --- | --- |
| `src/app/(auth)/subscription/page.tsx` | ListTable | paymentChoice, plan, cycle, message, reference, missingReference, manage, manageRequest, paymentPage | pagination; bulk / row actions; error/retry; loading |
| `src/app/(paper)/admin/locations/[branchId]/page.tsx` | DataList | editOpen, archiveState | loading |
| `src/app/(paper)/admin/locations/page.tsx` | ListTable, ListToolbar | query, search, archivedView, page, perPage, view, formTarget, archiveState | pagination; bulk / row actions; cards; search; loading |
| `src/app/(paper)/admin/permissions/page.tsx` | ListTable, ListToolbar | onlyCustom, view, page, perPage, createOpen | pagination; bulk / row actions; cards; loading |
| `src/app/(paper)/admin/team/page.tsx` | ListTable, ListToolbar | query, search, status, view, page, perPage, inviteOpen, roleTarget, deleteState | pagination; export; bulk / row actions; cards; search; loading |
| `src/app/(paper)/connect/appointments/page.tsx` | ListToolbar | status, query, formOpen, detailOpen, target | search; loading |
| `src/app/(paper)/connect/broadcasts/page.tsx` | ListTable | formOpen, draft | pagination; bulk / row actions; cards; error/retry; loading |
| `src/app/(paper)/connect/inbox/page.tsx` | ListToolbar | box, selectedId, composeOpen, replyCtx | loading |
| `src/app/(paper)/connect/messages/page.tsx` | ListToolbar | direction, phone, sendOpen, draft | search; error/retry; loading |
| `src/app/(paper)/connect/templates/page.tsx` | ListTable | formOpen, editing, draft, deleteTarget | pagination; bulk / row actions; cards; error/retry; loading |
| `src/app/(paper)/gatherings/attendance/check-in/page.tsx` | AttendanceRosterTable, GeneralAttendancePanel | serviceId, attendanceDate, tab, headcountDirty, headcountBusy, query, category, selected, editable, savingRoster, walkIn | search; error/retry; loading |
| `src/app/(paper)/gatherings/attendance/records/page.tsx` | ListTable, ListToolbar | branchId, sortOrder, search, page, perPage, serviceId, startDate, endDate, query, dateOpen, dateDraft, deleteTarget | pagination; export; bulk / row actions; search; error/retry; loading |
| `src/app/(paper)/gatherings/attendance/services/[serviceId]/page.tsx` | DataList, GeneralAttendancePanel | local/domain props | loading |
| `src/app/(paper)/gatherings/attendance/services/page.tsx` | ListTable, ListToolbar | page, perPage, searchInput, search, branchId, sortBy, sortOrder, category, status, weekday, archivedView, formOpen, formService, deleteTarget | pagination; bulk / row actions; search; error/retry; loading |
| `src/app/(paper)/gatherings/events/[eventId]/page.tsx` | GeneralAttendancePanel | local/domain props | loading |
| `src/app/(paper)/gatherings/events/check-in/page.tsx` | AttendanceRosterTable, GeneralAttendancePanel | eventId, tab, headcountDirty, headcountBusy, query, selected, editable, savingRoster, walkIn, attendanceDate | search; error/retry; loading |
| `src/app/(paper)/gatherings/events/list/page.tsx` | ListTable, ListToolbar | searchInput, search, type, status, branchId, archived, fromDate, toDate, sortBy, sortOrder, page, perPage, dateOpen, dateDraft | pagination; bulk / row actions; search; error/retry; loading |
| `src/app/(paper)/gatherings/events/registrations/page.tsx` | ListTable, ListToolbar | eventId, query, payment, door, sortBy, sortOrder, page, perPage, view | pagination; export; bulk / row actions; cards; search; loading |
| `src/app/(paper)/gatherings/events/tickets/page.tsx` | ListTable, ListToolbar | eventId, page, perPage, assignOpen, assignMember, assignTier, pdfBusy | pagination; error/retry; loading |
| `src/app/(paper)/gatherings/events/tiers/page.tsx` | ListToolbar | eventId, ticketFilter, formTarget, deleteTarget, form | bulk / row actions; error/retry; loading |
| `src/app/(paper)/gatherings/groups/cell/[groupId]/page.tsx` | DataList, GeneralAttendancePanel, GroupMemberRoster, MeetingAttendanceTable | meetingDate, memberDialogOpen, attendanceDialogOpen, editOpen | error/retry; loading |
| `src/app/(paper)/gatherings/groups/cell/page.tsx` | ListTable | archived, page, perPage, formOpen, editing, deleteTarget | pagination; bulk / row actions; cards; error/retry; loading |
| `src/app/(paper)/gatherings/groups/page.tsx` | ListTable | archived, page, perPage, formOpen, editing, deleteTarget | pagination; bulk / row actions; cards; error/retry; loading |
| `src/app/(paper)/giving/donations/page.tsx` | ListTable, ListToolbar | page, perPage, status, type, categoryId, startDate, endDate, busy, dateOpen, dateDraft, recordOpen | pagination; export; error/retry; loading |
| `src/app/(paper)/giving/funds/page.tsx` | ListToolbar | archivedView, formTarget, deleteTarget, form | bulk / row actions; loading |
| `src/app/(paper)/giving/schedules/page.tsx` | ListTable, ListToolbar | page, perPage, activeFilter, dialogOpen, cancelTarget | pagination; bulk / row actions; loading |
| `src/app/(paper)/giving/statements/page.tsx` | ListToolbar | range, categoryId | export; loading |
| `src/app/(paper)/library/forms/[formId]/page.tsx` | DataList, SubmissionsRegister | statusOpen | loading |
| `src/app/(paper)/library/forms/page.tsx` | ListTable, ListToolbar | searchInput, query, status, branchId, sortBy, sortOrder, page, perPage, archivedView, view, statusTarget, deleteTarget | pagination; export; bulk / row actions; cards; search; error/retry; loading |
| `src/app/(paper)/library/forms/submissions/page.tsx` | SubmissionsRegister | formId | error/retry; loading |
| `src/app/(paper)/library/media/folders/page.tsx` | ListTable, ListToolbar | query, sortBy, sortOrder, page, perPage, view | pagination; bulk / row actions; cards; search; loading |
| `src/app/(paper)/library/media/page.tsx` | ListTable, ListToolbar | kind, folder, permissions, query, search, page, perPage, view, preview, deleteTarget, permTarget, permValue, uploadOpen, files, newFolder, done | pagination; bulk / row actions; cards; search; error/retry; loading |
| `src/app/(paper)/library/sermons/[sermonId]/page.tsx` | DataList | local/domain props | loading |
| `src/app/(paper)/library/sermons/page.tsx` | ListTable, ListToolbar | query, search, page, perPage, sortBy, sortOrder, branchId, archivedView, view | pagination; export; bulk / row actions; cards; search; error/retry; loading |
| `src/app/(paper)/library/sermons/series/page.tsx` | SermonAggregateBrowser | local/domain props | loading |
| `src/app/(paper)/library/sermons/speakers/page.tsx` | SermonAggregateBrowser | local/domain props | loading |
| `src/app/(paper)/operations/assets/categories/page.tsx` | ListToolbar | archivedView, formTarget, deleteTarget | loading |
| `src/app/(paper)/operations/assets/loans/page.tsx` | AssetWorklist | local/domain props | static content |
| `src/app/(paper)/operations/assets/maintenance/page.tsx` | AssetWorklist | local/domain props | static content |
| `src/app/(paper)/operations/assets/page.tsx` | ListTable, ListToolbar | query, search, status, categoryId, archivedView, page, perPage, drawerAssetId | pagination; export; bulk / row actions; search; error/retry; loading |
| `src/app/(paper)/people/families/[familyId]/page.tsx` | DataList | editOpen, deleteOpen, addOpen, removeTarget | bulk / row actions; loading |
| `src/app/(paper)/people/families/page.tsx` | DataList, ListTable, ListToolbar | searchInput, search, branchId, sortBy, sortOrder, archivedView, page, perPage, view, formOpen, editTarget, deleteTarget, addMemberTarget | pagination; export; bulk / row actions; cards; search; error/retry; loading |
| `src/app/(paper)/people/members/[memberId]/member-detail.tsx` | DataList | editOpen, deactivateOpen, noteDraft | loading |
| `src/app/(paper)/people/members/page.tsx` | DataList, IntakeRegister, ListTable, ListToolbar | searchInput, search, status, branchId, sortBy, sortOrder, archivedView, page, perPage, view, editTarget, formOpen, deactivateTarget | pagination; export; bulk / row actions; cards; search; error/retry; loading |
| `src/app/(paper)/people/pastoral/engagement/page.tsx` | ListToolbar | bucket, query, page, perPage, scoring | pagination; search; loading |
| `src/app/(paper)/people/pastoral/life-events/page.tsx` | ListToolbar | type, upcoming, formOpen, deleteTarget | loading |
| `src/app/(paper)/people/pastoral/page.tsx` | ListToolbar | confidentiality, page, perPage, formOpen, editTarget | pagination; bulk / row actions; error/retry; loading |
| `src/app/(paper)/people/pastoral/risk/page.tsx` | ListToolbar | query, level, scoring | search; error/retry; loading |
| `src/app/(paper)/people/visitors/[visitorId]/page.tsx` | DataList | editOpen, convertOpen, deleteOpen | loading |
| `src/app/(paper)/people/visitors/follow-up/page.tsx` | ListTable, ListToolbar | query, view, dragging, formOpen | cards; search; error/retry; loading |
| `src/app/(paper)/people/visitors/page.tsx` | DataList, IntakeRegister, ListTable, ListToolbar | searchInput, search, status, sortBy, sortOrder, archivedView, page, perPage, view, formOpen, editTarget, convertTarget, deleteTarget | pagination; bulk / row actions; cards; search; error/retry; loading |
| `src/app/(paper)/search/page.tsx` | ListToolbar | query, search, scope, recent, settled | error/retry; loading |
| `src/app/(paper)/settings/billing/page.tsx` | ListTable | local/domain props | loading |
| `src/app/(paper)/settings/profile/page.tsx` | DataList | form, started, photoPreview | error/retry; loading |
| `src/components/assets/asset-detail-drawer.tsx` | Table | qrDataUrl | error/retry; loading |
| `src/components/assets/asset-worklist.tsx` | ListTable, ListToolbar | search, page, limit, status, pickerOpen, asset, editing | pagination; export; bulk / row actions; search; error/retry; loading |
| `src/components/attendance/attendance-roster-table.tsx` | table | local/domain props | static content |
| `src/components/attendance/general-attendance-panel.tsx` | ListTable | page, perPage, startDate, endDate, dateFilterOpen, dateDraft, branchId, open, editing, internalDate, recordBranch, values, entryEditing, lookingUp, lookupFailed, lookupVersion, conflictingRecord, error, matched | pagination; export; bulk / row actions; error/retry; loading |
| `src/components/attendance/member-attendance-roster.tsx` | AttendanceRosterTable | search, selected, busy, editable | error/retry; loading |
| `src/components/communication/register-controls.tsx` | ListToolbar | query, search, channel, status, branch, sort, ascending, view, page, perPage | pagination; cards; search |
| `src/components/departments/department-attendance-panel.tsx` | MeetingAttendanceTable | date, open, savingRoster, mode, visitorName, meetingDate, status, notes | error/retry; loading |
| `src/components/departments/department-detail-content.tsx` | DataList, GeneralAttendancePanel, GroupMemberRoster | memberId, selectedMemberName, role, addOpen, editing | error/retry; loading |
| `src/components/departments/group-member-roster.tsx` | ListTable | search, page, perPage | pagination; export; bulk / row actions; search; error/retry; loading |
| `src/components/departments/group-register-controls.tsx` | ListToolbar | search, branch, leadership, day, sort, ascending, view | cards; search |
| `src/components/departments/meeting-attendance-table.tsx` | ListTable, ListToolbar | meetings:search, meetings:status, meetings:page, meetings:perPage, meetings:type, sort, ascending | pagination; export; search; error/retry; loading |
| `src/components/forms/submissions-register.tsx` | ListTable, ListToolbar | submissions:query, submissions:search, submissions:status, submissions:sortBy, ascending, submissions:page, submissions:perPage, submissions:view, detail, reject | pagination; export; bulk / row actions; cards; search; error/retry; loading |
| `src/components/forms/submissions-table.tsx` | Table | selection, bulkStatus, reason, batchError | export; loading |
| `src/components/giving/cell-group-giving-panel.tsx` | Table, TableCard | page, open, meetingDate, categoryId, amount, method, notes | pagination; error/retry; loading |
| `src/components/intake/intake-register.tsx` | ListTable, ListToolbar | tab, intake:searchInput, intake:search, intake:page, limit, intake:branchId, intake:sortBy, intake:sortOrder, open, selectedBranch, link, target, detail, answers, confirm, error | pagination; bulk / row actions; search; error/retry; loading |
| `src/components/legal/legal-document.tsx` | table | local/domain props | static content |
| `src/components/reports/report-page-preview.tsx` | table | local/domain props | static content |
| `src/components/sermons/sermon-aggregate-browser.tsx` | ListTable, ListToolbar | sermons:query, sermons:sortBy, sermons:sortOrder, sermons:page, sermons:perPage, sermons:view | pagination; export; bulk / row actions; cards; search; loading |
| `src/components/shared/people-import-page.tsx` | Table | step, fileName, rows, headers, mapping, parsing, isDragging, dryRunning, importing, dryRunResult, finalResult | export; loading |
| `src/components/ui/table.tsx` | table | compactRows, compactColumns, widths, bulkRows, selected, visible | export; bulk / row actions |
| `src/components/users/user-detail-content.tsx` | table | editing, form, selected, isAdminHq | static content |

## Non-table and specialized view inventory

- `src/app/(paper)/admin/locations/[branchId]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/admin/permissions/[roleName]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/gatherings/attendance/services/[serviceId]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/gatherings/groups/cell/[groupId]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/library/forms/[formId]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/library/sermons/[sermonId]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/notifications/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/people/families/[familyId]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/people/families/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/people/members/[memberId]/member-detail.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/people/members/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/people/visitors/[visitorId]/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/people/visitors/follow-up/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/people/visitors/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/app/(paper)/settings/profile/page.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/components/assets/asset-detail-drawer.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/components/assets/asset-timeline.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/components/departments/department-detail-content.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/components/roles/permission-matrix-editor.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.
- `src/components/users/user-detail-content.tsx` — preserve board/workspace/timeline/matrix/description-list semantics; migrate only actual record tables inside it.

## Verifiable migration batches

1. Add typed schema, shared client/server data pipeline, semantic renderer, standardized states and embedded surface. Keep all existing API/permission/mutation handlers authoritative.
2. Replace grid rendering with a schema adapter preserving record IDs, cell content, actions, pagination and module filters. Rename consumers to the adapter; remove old renderer.
3. Replace native record-table behavior with a schema adapter; keep native primitives for static reports/legal/permission matrices and externally managed submission checkboxes.
4. Consolidate column/density controls in the existing Filters & display drawer, retain search and selection feedback, and remove obsolete DOM inference/styles.
5. Exercise data pipeline regressions, TypeScript, lint, unit tests, production build and browser register regressions; record actual results below.

## Domain constraints

- People / Pastoral: preserve branch/archive scopes, family/member navigation and visitor follow-up inline stage handlers. Follow-up Kanban remains separate. Pastoral cards/workspaces remain separate when there are no tabular records.
- Administration: preserve fixed location/role ordering and permission matrices; never invent API sorts.
- Gatherings: preserve event-specific filters, ticket controls, group ownership, attendance sessions and independently authorized giving.
- Giving: preserve currency-aware rendering and independently gated exports and financial queries.
- Operations: preserve loan/maintenance workflow actions and activity timelines.
- Library: preserve media folders/card grids and sermon quick sorts; submission selections remain controlled by their workflow.
- Connect: preserve inbox/conversation workspace, calendar appointments and broadcast delivery state gates.
- Embedded: preserve roster, intake, submission, attendance/giving, asset, sermon and detail-history scopes. Static report/receipt/legal tables and permission matrices are document/layout tables, excluded from interactive registers.

## Verification and completion

Implementation and validation are complete for this migration. Production checks ran from an isolated `/tmp/belivrhq-register-validation` copy to avoid competing with the existing development server. The final source snapshot matches this chat’s implementation; concurrent outside edits and their temporary backup were removed at the user’s explicit request.

## Implemented architecture

- `shared/unified-register-table.tsx` is the sole interactive renderer, with typed columns, identity/action pinning, keyboard scrolling, visible selection pruning, module bulk registration, selected/opt-in exports, extra fields, density/width preferences, cards, controlled queries and client/server pagination.
- `shared/register-model.ts` owns pure search/filter/sort, page normalization and selection operations. Server records bypass the client pipeline.
- `shared/register-list-adapter.tsx` translates existing module cells into schemas; it has no selection, display, bulk, export or table-rendering implementation. This preserves permission-aware actions, filters and API handlers during migration.
- `ui/table.tsx` is a small native-JSX schema adapter. It no longer implements its own selection, columns, extra fields, scrolling or toolbar.
- `shared/register-display-controls.tsx` is the direct searchable column/extra-field/density panel. Display and Columns are separate anchored popovers. Search and module filters remain inline, while Table/Cards lives in the card header. Selection replaces the toolbar with contextual actions. Module queries and handlers remain authoritative.
- `hooks/use-register-preferences.tsx` isolates display-only preferences by church/account/register. It stores no records or selection.
- `TableCard`/`RegisterCard` supports standalone and embedded surfaces. `ListPaginationFooter` remains the one footer implementation, with page normalization and page-size options.

## Removed legacy implementations

`shared/list-table.tsx`, `shared/column-selector.tsx`, `shared/table-options.tsx`, `shared/table-view-controls.tsx`, `hooks/use-table-layout.ts`, `hooks/use-column-alignment.ts`, the unused `forms/submissions-table.tsx`, and the unused `contexts/table-export-scope.tsx` were removed. The pagination-content utility and its key-preservation tests were renamed to `register-content`. Superseded grid/native pinning, density and alignment CSS was removed in favor of `app/register-table.css`.

## Migrated consumers

| Consumer | Schema source |
| --- | --- |

| `src/app/(auth)/subscription/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/admin/locations/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/admin/permissions/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/admin/team/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/connect/appointments/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/connect/broadcasts/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/connect/messages/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/connect/templates/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/gatherings/attendance/records/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/gatherings/attendance/services/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/gatherings/events/list/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/gatherings/events/registrations/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/gatherings/events/tickets/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/gatherings/events/tiers/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/gatherings/groups/cell/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/gatherings/groups/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/giving/donations/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/giving/funds/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/giving/schedules/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/giving/statements/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/library/forms/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/library/media/folders/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/library/media/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/library/sermons/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/operations/assets/categories/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/operations/assets/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/people/families/[familyId]/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/people/families/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/people/members/[memberId]/member-detail.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/people/members/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/people/pastoral/engagement/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/people/pastoral/life-events/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/people/pastoral/risk/page.tsx` | UnifiedRegisterTable |
| `src/app/(paper)/people/visitors/follow-up/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/people/visitors/page.tsx` | RegisterListAdapter |
| `src/app/(paper)/settings/billing/page.tsx` | RegisterListAdapter |
| `src/components/assets/asset-detail-drawer.tsx` | Table |
| `src/components/assets/asset-worklist.tsx` | RegisterListAdapter |
| `src/components/attendance/attendance-roster-table.tsx` | UnifiedRegisterTable |
| `src/components/attendance/general-attendance-panel.tsx` | RegisterListAdapter |
| `src/components/departments/group-member-roster.tsx` | RegisterListAdapter |
| `src/components/departments/meeting-attendance-table.tsx` | RegisterListAdapter |
| `src/components/forms/submissions-register.tsx` | RegisterListAdapter |
| `src/components/giving/cell-group-giving-panel.tsx` | Table |
| `src/components/intake/intake-register.tsx` | RegisterListAdapter |
| `src/components/sermons/sermon-aggregate-browser.tsx` | RegisterListAdapter |
| `src/components/shared/people-import-page.tsx` | Table |

## Explicit exceptions and preserved domain behavior

- Visitor follow-up Kanban, inbox/conversation workspaces, event calendar/check-in desks, media/folder card grids, pastoral note cards, charts and asset activity timelines retain their view semantics. Their actual record tables use the core.
- Legal documents, report/PDF previews and permission matrices remain static semantic tables; selection, column management and register exports would misrepresent their purpose.
- Detail `DataList`/`FieldRow` components describe a single record and are not multi-record tables. Family rosters and member attendance/giving histories now use explicit register schemas.
- Location/role fixed ordering, event-dependent filters, inline follow-up changes, ticket actions, independently granted giving, group ownership and existing confirmations remain in the domain modules.
- Attendance draft checkboxes retain explicit edit/save behavior. The unused old submissions-table review implementation was removed; current submissions review/confirm/retry handlers are preserved in `SubmissionsRegister`.
- Existing API pagination/branch scope is retained. A loaded-page-only search continues to identify its limited scope; the migration does not invent server filtering or fetch-all APIs.

## Final validation

- **Production build:** `npm run build` passed on the final own-only source, including Next.js lint/type validation and 114 static pages.
- **Source types / lint:** source-only `tsc --noEmit` and `npx eslint .` passed; `git diff --check` passed.
- **Unit suite:** 95 test files / **913 tests passed** with two workers. Final targeted checks for register operations/adapters/renderer and ticket states passed **20 tests**.
- **Required browser gate:** **32 passed** across security headers, read-only access and hidden offline workspace checks.
- **Register browser coverage:** **14 passed** across Templates, Broadcasts, main/embedded submissions and focused register behavior. Verified server search/filter/sort and paging, table/card modes, columns/extra fields/defaults/density, keyboard scrolling and pinned columns at 390px/1000px, selection pruning, selected CSV contents, confirmation/retry/failure selection and independent permissions.
- **Supporting checks:** UI contract audit found no issues; assistant knowledge check and security-policy tests passed. Live dependency audit returned no blocked or publisher-patched findings. Tailwind/PostCSS compilation passed for the final register stylesheet.
- **Exceptions:** boards, inboxes, media/card/folder workspaces, charts, timelines, single-record description lists, legal/report tables and permission matrices keep their appropriate semantics. Domain queries, branch scope, grants and mutation/confirmation handlers remain with their modules.

Browser fixtures model returning accounts and use the drawer’s explicit Show results action, allowing tour overlays and nested Select close animations to remain production behavior. Coverage targets shared register behavior and the named workflows above; it does not claim a browser exercise of every action on all 47 consumer files.


## Supplied design conformance

The supplied React prototype is the visual contract. Registry pages use one white card with a 12px radius, a serif title and record-count pill, header view/export/create actions, an inline search/filter/sort band, separate Display and Columns popovers, compact semantic table rows, and an integrated pagination footer. Colors are #1F1D18 ink, #E2DDD1 borders, #F4F1EA headings, and #FAF8F4 toolbars. Density, width presets, real edge resizing, pinned identity/actions, initials fallback avatars and contextual selection use the prototype's structure. Domain fields, permissions and confirmed actions remain module-specific.

`RegisterPageSurface` supplies the shared page card and title/count/header action hosts. Detail tables use `SectionCard` or `TableCard` with the same visual contract. Life events now form one register rather than several independently controlled group tables. Sermon series and speakers also use the page surface.

Browser evidence is produced by `register-reference-design.e2e.ts`, `register-visual-audit.e2e.ts`, and `register-embedded-audit.e2e.ts`. The audit uses browser-only fixture records and never writes to backend records. Inspect screenshots for each route at desktop and mobile widths; automated assertions alone do not establish visual conformance.


The user's font correction takes precedence over the prototype's generic browser fonts: register headings use the app's Fraunces face, and register body text, controls, counts and values use the app's Inter Tight/Inter stack. Columns carry one authoritative alignment into both header and body cells, including legacy nested flex/text utility wrappers. Actions use horizontal three-dot triggers on desktop and mobile, including module-specific action cells. The visual audit checks computed font families and header/cell alignment on every registry route.

Module components that already provide the row menu carry `data-register-action-menu`. The shared cell keeps those components mounted, preserving their bulk-action registration, while direct actions use the same horizontal-dot popover.

Configured column widths remain a floor for the scrollable table; a legacy module minimum width cannot compress them. This preserves Narrow/Auto/Wide behavior, edge resizing and readable dense embedded tables.


## Final verification

- Production build, source/test types, repository lint, and UI-contract audit pass.
- 916 unit tests pass.
- 98 browser checks pass, including required access/security checks, registry controls, bulk actions, selected export, font families and matching column alignment.
- 36 registry routes plus 19 embedded variants were captured at desktop and mobile sizes. The gallery contains 118 screenshots, including the separate display/columns and selection states.
- Preview evidence uses browser fixtures; no backend records are written.

Run the three `register-*-audit`/`register-reference-design` browser suites with the standard Playwright configuration to reproduce the visual review.


## Readability and desktop width follow-up

Registers use 14px body/control text and 13px column headings while retaining the main app font families. Filter controls are 36px high; date-range buttons share the same border, radius, typography and applied-filter state as the other filters. The Paper shell and alternate workspace shell use 90% of the available desktop content width with equal percentage gutters, rather than a fixed maximum width. Mobile gutters remain unchanged.

`register-readability.e2e.ts` covers fluid desktop widths at 1440, 1920 and 2560px, date-filter consistency on Events, Attendance and Giving at desktop/mobile sizes, and opening/clearing the date popover.

The Records / Pending registrations tabs for members and visitors use the Table / Cards segmented-switch styling, retaining tab roles and keyboard navigation. Final follow-up verification: production build, lint, source/test types, UI-contract audit and 68 browser checks pass; all registry desktop/mobile previews were refreshed.

The pinned Actions column keeps a 72px minimum at every width preset so the larger header stays inside its cell on mobile. The focused renderer/adapter unit suite also passes (9 tests).
