# Shared confirmation and original authentication layout

The F01–F90 inventory was reviewed for independent page/modal editors and supporting controls. [Coverage by form](form-confirmation-coverage-2026-11-29.csv) records the owner of the confirmation behavior. Supporting field, roster and settings editors inherit their containing editor's lifecycle; immediate status actions retain their existing action confirmations.

`ModalForm` and `PageForm` use `DiscardChangesDialog`. Explicit cancel callbacks, command search and workspace links use its shared async host. Keep editing and Escape retain entered values, while discarding resumes the requested close/navigation. In-flight save protection is retained. Attendance entry cancellation, headcount context changes and provider-account resets now use this modal too. Native browser unload protection remains browser-managed.

The modal uses the application body and display fonts, semantic background/border/text colors in both themes, and the selected workspace primary color for its confirm action. It retains safe initial focus on Keep editing, keyboard focus containment and a viewport-fitting layout.

Authentication layout sources were restored from `aef2916`, the version immediately before the paper-form migration. This includes the dedicated registration checkout component. It restores the original headings, spacing, action layout and 450px/470px maximum form widths for login, registration, password recovery/reset, invitation acceptance and subscription. The auth shell artwork is retained. Shared form styling is explicitly disabled on native authentication forms so migrated paper controls cannot override their original presentation. Current validation, icon text spacing, password visibility controls and authentication/payment logic are retained.

## Validation

Production build and type checks passed. The full unit suite passed 97 files / 922 tests; the loading-presentation and discard-state tests were rerun after the final checkout presentation restoration (12 passed). Changed-file lint, whitespace checks and the UI contract audit passed.

All 35 distinct focused browser cases are verified across desktop/mobile: page and modal cancellation, existing member edits, safe initial focus, Escape, approved navigation, two selected accents in light/dark mode, native attendance context changes, provider switching/cancellation, authentication widths/icons, and closable three-second error toasts. The older attendance/provider fixtures now use canonical URLs and mark introductory tours seen; checkout fixtures supply a valid billing-status payload. Invitation forms were captured with a token in the supported URL fragment.

The checks use fixture data and do not perform live account creation, payment or provider configuration. [Captures and contact sheets](evidence/form-confirmation-and-auth-2026-11-29/) include all six authentication routes and shared confirmation variants. [Interactive browser gallery](http://127.0.0.1:3116/followup/).
