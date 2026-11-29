# Solid neutral dark mode across application surfaces

Scope: all 88 authenticated workspace routes, six authentication routes and nine standalone form/help/document/payment/offline routes, at 390px and 1440px. The separate marketing homepage is a branded public website, not the application theme. Source review includes the shared page, register, form, modal, dropdown, popover, warning and authentication styles.

The application foundations use #121212 for the canvas, #1c1c1c for cards, #242424 for popovers and neutral gray borders/text. The shell's fixed grain pseudo-element is disabled in dark mode. Shared tokens reach body portals, so menus and dialogs use the same foundations.

Additional corrections in this audit:

- Removed warm dark washes from gold badges, warning panels, invalid fields and register danger controls. Status text, icons and borders retain their meanings.
- Updated billing notices, import warnings, role-reset confirmations and recurring-giving warnings to use neutral dark surfaces.
- Converted report-preview paper, tables, headings and rules to shared theme variables. Print still renders white paper; export payloads and PDF styling are unchanged.
- Removed warm backgrounds and decorative background rings from dark authentication artwork, including the sample workspace card and notification callout.
- Preserved application typography, font sizes, light-mode presentation and selected primary-color controls.

Browser coverage checks computed backgrounds for visible brown/cream panels, checks pseudo-elements for turbulence/noise, verifies the shared canvas, opens create/edit modals, a select dropdown, a date popover and an action menu, and verifies report print rendering. Public form checks use isolated responses and never submit data. Existing detail-reader tests additionally cover notification, submission, appointment, media, scoring, inbox and intake review surfaces.

Validation results and screenshots are recorded in the corresponding evidence directory after the browser run. All current repository changes are included in the requested commit.

## Completed verification

- Production build, TypeScript, scoped lint and UI-contract audit passed.
- 922 unit checks verified. The shared-token contrast check now resolves theme variables, and the whole-source JSX audit retains every assertion with a 15-second parsing budget.
- 42 distinct browser checks verified, including 176 workspace route/viewport checks (88 routes at both widths), six authentication routes and nine standalone routes at both widths.
- Shared create/edit modals, select dropdowns, date popovers and action menus have explicit neutral RGB background assertions and no background image.
- Report previews render dark on screen and white in print. Selected accent checks pass.

Early broad-audit fixtures lacked provider/dashboard/billing response shapes and encountered a public redirect transition; complete isolated fixtures and redirect settling resolved those checks. Successful focused reruns are recorded alongside the original run summaries. No live records were changed. See `evidence/dark-mode-surfaces-2026-11-29/verification.json` and `checked-pages.json`. The detail and reader captures were refreshed after grain removal.
