# Live check-in review — 1 December 2026

Reviewed the updated signed-in application at `https://church-os-web.vercel.app` in the browser. The user confirmed this deployment had been updated before the review. No live attendance, headcount, member or visitor records were created or edited.

| Page | Desktop light | Desktop dark | Mobile light | Mobile dark |
| --- | --- | --- | --- | --- |
| Service check-in | Pass | Pass | Pass | Pass |
| Event check-in | Pass | Pass | Pass | Pass |
| Department Check-in | Pass | Pass | Pass | Pass |
| Cell group Check-in | Pass | Pass | Pass | Pass |

Desktop viewport: 1440 × 1000. Mobile viewport: 390 × 844. All 16 combinations had no document-level horizontal overflow. Attendance details appeared beside the roster on desktop and below it on mobile. People / Headcount switching worked for all four pages. The service/event existing-visitor views loaded correctly. Department and cell group Attendance tabs retained their records views and Check-in tabs showed entry controls, including when switched on mobile. The live groups had empty named rosters; populated checkbox states for those contexts are covered separately with test fixtures.

The selected teal workspace primary color matched the active method control in both themes: `#0f766e` / `rgb(15, 118, 110)` in light mode and `#5ed5be` / `rgb(94, 213, 190)` in dark mode. Dark surfaces remained dark and clean; mobile controls and save actions were readable, with the form footer above the bottom navigation. Restored the original light theme and normal browser viewport after the review.

## Checkbox correction

The live event roster demonstrated the reported defect: the register forced a 13px checkbox while its fixed-size icon rendered about 14.9px wide. The register also forced a 3px corner radius.

The shared checkbox now defaults to an 18px square with 5px rounded corners. Its indicator fills the inner box and centers a proportionally sized glyph with space on every edge. Partial selection uses a dash. Updated the register override to the same size and reduced selection-cell padding to retain its 44px column width. Selected states retain the existing theme/primary-color tokens, keyboard behavior and 44px mobile hit area; the indicator does not clip the hit-area pseudo-element.

The checkbox correction is a source change; the live review above describes the deployed UI before this correction. Verification of the exact updated source passed in an isolated production build with the released locked dependencies:

- Production build and TypeScript passed.
- Scoped ESLint, whitespace checks and UI contract audit passed.
- 927 unit tests passed; one existing sibling-backend conditional check was skipped in the isolated installation.
- 16 browser regressions passed: four contexts × two sizes × two themes. Each checked both full and mixed selection, centered glyph bounds with at least 2px clearance, rounded 18px boxes, the selected primary color, keyboard toggling, checkbox containment in its cell, no document overflow, and the existing 44px mobile hit target. No attendance writes occurred in these checks.
- Reviewed the rendered checkbox rows using sample fixtures: [desktop light](evidence/checkbox-proportions-2026-12-01/service-desktop-light.png), [mobile dark](evidence/checkbox-proportions-2026-12-01/department-mobile-dark.png). The fixture uses a violet primary color to verify the styling follows the selected color rather than hardcoding teal.

The checkbox source changes are local and have not been deployed as part of this review.
