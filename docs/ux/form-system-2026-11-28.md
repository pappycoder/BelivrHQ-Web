# Supplied paper form system — 28 November 2026

The supplied React reference is the visual authority. Application font families and existing font sizes are retained. Domain fields, schemas, defaults, permissions, queries, mutations, uploads, payments and message operations remain owned by their existing components.

## Shared presentation

- `ModalForm` in `src/components/shared/form-dialog.tsx` implements the paper modal. `FormDialogContent` remains its compatibility export, so existing consumers share the same implementation. It has small/medium/large widths, a separate warm header and action rail, a scrollable white body, mobile bottom-sheet placement, and inline discard confirmation. Schema-backed consumers pass dirty/pending state explicitly; local-state workflows use the delegated interaction fallback.
- `PageForm` in `src/components/shared/page-form.tsx` implements the bordered page surface, heading host, optional navigation, content and action rail. Domain page headers and actions retain their original React providers through heading/footer portals.
- `GuidedRecordForm` uses the page presenter and the reference's horizontal numbered section pills. Sections remain mounted and visible; pills jump to the section. The former Previous/Continue/review wizard chrome is removed. Existing review-only field content remains available as Additional details. Required completion, validation focusing, and live previews remain supported.
- `FormErrorSummary` presents existing field/global paragraph errors using the reference summary box without adding validation rules.
- `FormSection`, `FormActions`, the dialog footer and `ValidatedForm` share the same styling and action-host contract. Submit buttons moved into the action rail retain their native form association. Explicit existing form IDs are respected.
- `src/app/form-system.css` supplies the reference colors, borders, radii, control dimensions, section spacing and responsive geometry. It does not declare a new font family or font-size scale. Automatically decorated input/section icons are suppressed within these forms, matching the reference. Main-app controls outside forms retain their styling. The supplied layout is retained; surfaces, borders, text, errors and controls adapt to light/dark mode, and active controls inherit the selected workspace accent.

## Scope and distinctions

`form-system-migration-2026-11-28.csv` maps every audit ID F01–F90 to its treatment and preserved variations. The 90 entries include supporting/retained families; this is not a claim of 90 independent persisted-create forms.

- Modal consumers share the presenter, including status/review, saved-view/preset and asset-selection dialogs that previously used raw dialog content.
- Dedicated member/event/asset pages use shared sections and the guided page presentation. Sermon, builder, public/intake, settings, account/security/auth, import, billing and report editors use the page surface with their specialized content.
- Matrices, rosters, inline follow-up changes and custom-field arrays keep their specialized bodies and existing save semantics.
- F28 remains a supporting table; F58 remains a non-persistent preview; F65 remains a host for channel configuration.
- Retained template/password/broadcast implementations remain retained. F80 remains hidden; F81 is not introduced into the current Paper shell.
- The reference's fixture fields do not replace application schemas. For example, member email remains optional where currently optional, and no simplified demo form removes real application fields.

## Verification evidence

The supplied reference and migrated components are rendered in an isolated local preview using actual source components and fixture data. No production record, credential, message, payment, invitation or provider configuration is changed by capture tests. Original audit captures remain separate from migration captures.

The browser regression `test/browser/form-system.e2e.ts` exercises native footer submission, keeping an edited draft after Escape, and mobile dialog containment on the actual family registry route with intercepted fixture writes.

Validation results and capture gallery are reported with the completed task. No hosted deployment is part of this change.

## Completed verification

- Production build, including TypeScript and framework lint: passed.
- Unit suite: 95 files, 916 tests passed.
- Final frozen-source visual sweep: 148 browser cases passed, covering all 89 renderable audited families and their selected create/edit, conditional, long-content and mobile variations. F80 remains hidden.
- Actual registry/page behavior checks: 2 passed against the production build; 2 passed against the isolated preview. These cover validation, footer submission, pending close protection, mobile containment and draft/discard navigation.
- Changed-file ESLint: zero warnings/errors. UI contract audit: zero issues. `git diff --check`: passed. Source hashes remained unchanged throughout the final checks.
- Gallery: 370 migrated screenshots, plus eight supplied-reference screenshots and four behavior-state screenshots. All capture writes used intercepted fixtures.

Representative visual evidence is in [evidence/form-system-2026-11-28](evidence/form-system-2026-11-28/). The complete searchable local gallery is served at <http://127.0.0.1:3116/> and includes a portable ZIP download.

## Theme and recurrence follow-up

Shared form and register surfaces now use theme-aware tokens rather than forcing light backgrounds or fixed brown actions. Dark mode covers bodies, headers, action rails, editable/read-only/invalid controls, table rows, pinned cells, pagination, card layouts, display/column popovers and row-action menus. Status/error/warning colors retain their semantic meaning with dark surfaces. Fonts, sizes and component geometry remain unchanged.

Primary actions, selected recurrence types, section navigation, shared record tabs and view toggles (including outside registers), applied filters, active layout/intake/density controls, checkboxes, switches, progress and focus indicators derive from the selected workspace accent. Inline token resets that masked device appearance preferences were removed. The existing appearance preference persistence and live theme subscription remain authoritative.

Service recurrence chips now expose `aria-pressed`. Event create/edit recurrence choices expose the same selected state and accent styling, including an existing event's saved selection. Schedule values, recurrence validation and save payloads are unchanged.

`test/browser/form-table-theme.e2e.ts` exercises both themes with Terracotta and Sky chosen through the actual appearance UI, live theme flips, table selection/display portals, family validation, mobile modal containment and service/event create/edit recurrence changes. All writes remain intercepted by the fixture.

### Completed theme verification

Final production build (including types), 95 unit-test files / 916 tests, changed-file lint and the UI contract audit passed. The final compiled-browser run passed all 24 cases: both themes with two selected accents, live theme flips, record-detail tabs, selected recurrence in event create/edit and service forms, mobile form containment, validation/draft behavior, intake switches, date-filter styling, desktop workspace width and service register management. Source hashes remained unchanged through final validation.

The [latest theme gallery](http://127.0.0.1:3116/theme/) contains 32 fixture screenshots. Durable screenshots and overview sheets are in [evidence/form-theme-2026-11-28](evidence/form-theme-2026-11-28/). Earlier migration captures describe the preceding light-only design; this follow-up supersedes its fixed palette and active colors.

## Footer layout and saving-copy follow-up

The sermon editor's Back/Next and Save controls now render as sibling actions rather than a vertical sidebar stack nested inside a horizontal footer. Shared footers normalize vertical margins and permit clean wrapping, retaining right alignment before and after editing. Member/event footer DOM order places Cancel before the primary action, so keyboard and visual order agree. Existing fonts, dimensions and theme/accent tokens remain authoritative.

Internal sermon and builder navigation is marked as section navigation so Back does not trigger a page-leave confirmation. Native footer submission, pending locks, details/media save separation, retry behavior and validation remain intact. The duplicate Saving details/status paragraph and repetitive preview saving reminders are removed; loading feedback remains on the active button.

`test/browser/form-actions-layout.e2e.ts` covers sermon section switching, native footer submission, pending saves and layout in both themes at 390/922/1440px, plus member/event/asset/sermon/form-builder creation footers at 390/922px. It checks overlap, height, right alignment and action order.

Footer follow-up validation: production build/types passed; all 95 unit files / 916 tests passed; 22 compiled-browser cases passed (16 action-layout cases plus existing draft/theme regressions); changed-file lint, UI contract audit and diff checks passed. Source hashes stayed unchanged throughout final validation. All write checks used intercepted fixtures.

The [action-layout gallery](http://127.0.0.1:3116/actions/) contains 22 screenshots. Durable captures are in [evidence/form-actions-2026-11-28](evidence/form-actions-2026-11-28/).
