# Registry actions and navigation

Implemented on 29 November 2026. Backend work is on `fix/registry-actions-and-pastor-appointments`, branched directly from local `main` (`54de5abb92886a2c88f0b215186c59a6103bcbd4`). Frontend remains on `feat/unified-reusable-table`. Changes are uncommitted; no deployment or live data mutation was performed.

## Behavior

- Both account-menu variants show Plan & Billing only to profiles with `church_admin`. The existing billing-read permission remains required where previously checked.
- Appointment recipients include branch pastors and senior pastors. A senior pastor in the same church can be selected across branches; branch pastors remain subject to branch scope. Contact searches and role filters preserve those constraints.
- Sermon menus on the register and detail page provide Archive/Restore and Delete according to existing update/delete permissions. Mutations require confirmation and refresh cached records.
- Giving registers provide Edit and Delete according to giving-record update/delete permissions. Editing supports amount, giving date, category, manual payment method and notes. Online payment method stays fixed. Server endpoints enforce church and branch scope, validate the category and inputs, invalidate cached receipts, and record audit events.
- Toasts, notification list popovers and notification-detail dialogs are larger and use the application's fonts and theme. Toasts retain three-second dismissal and a close control.
- Members, visitors, families and assets navigate directly to their existing detail pages from record names and row actions. Record links support the shared row-navigation behavior. Notification View All links directly to the notifications page.

## Verification

- Frontend production build, TypeScript, scoped ESLint and UI contract audit passed.
- Frontend unit suite: 922 tests across 97 files passed.
- Backend build, TypeScript and scoped ESLint passed. Relevant service/controller and DTO/permission coverage: 194 distinct tests passed across the completed runs.
- Browser checks: all 18 scenarios passed against the production build. The initial run passed 16; after correcting a stale sermon test selector and fixing the giving menu wrapper, the two affected scenarios passed on the final build.
- Browser coverage includes 390px/1440px record navigation, billing visibility by role, confirmed sermon mutations, giving edits/deletion, both pastor types, and notification/toast dimensions and computed font sizes.
- Captures are saved in `evidence/registry-actions-2026-11-29/`. Fixture requests simulate writes; no live records were edited or deleted.

## Deployment

Deploy the backend changes together with the frontend: giving PATCH/DELETE endpoints and the expanded pastor eligibility are server changes. No database schema migration is required.
