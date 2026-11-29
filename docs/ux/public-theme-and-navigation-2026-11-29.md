# Public themes and detail navigation spacing

Public pages now share the workspace's solid white and neutral charcoal foundations, existing fonts and selected accent. The shared header exposes an accessible, 44px theme button on desktop and mobile. The saved choice persists through public pages, account pages and the workspace without resetting typed form values.

## Coverage

- Landing page, feature previews, pricing comparison/dialogs, FAQ and mobile navigation.
- Help centre, help articles and contact support.
- Terms and conditions, privacy and cookie policies.
- Login, registration, password recovery/reset, invitation acceptance and subscription selection.
- Payment return, offline entry and missing-page fallback.
- Standalone community forms and public registration forms; embedded previews inherit the host theme.

Shared accent synchronization now mounts in the root theme provider, so a saved custom accent updates when the theme changes outside the workspace too.

## Detail navigation spacing

A shared CSS reset removed the back/tour row's bottom margin inside the role detail header group. Removing that reset restores the existing spacing utilities while preserving flex gaps on other detail pages. Browser coverage measures the gap between the back/tour controls and identity header for members, visitors, families, services, events, departments, cell groups, assets, sermons, forms, team accounts, roles and branches. Profile and church settings have no back/tour row.

The fixtures use local mock records and block business writes. Browser verification covers 320px, 390px and 1440px widths in both themes.

## Validation

- Production build, type checking, scoped ESLint and whitespace checks passed.
- All 97 unit test files / 922 checks passed.
- All 48 distinct browser cases passed across the initial run and focused reruns. Early failures came from stale landing locators/currency expectations, an incomplete billing fixture and non-atomic animated geometry measurements; those checks were corrected and rerun.
- Navigation gaps were measured on all 13 applicable detail pages at each viewport/theme combination (78 page checks). The role page has 21.25px separation; other pages retain their existing 20px/24px gaps.
- All 18 public routes were checked in both themes at each viewport (108 route/theme checks). The switch remains visible and at least 44px, foundations match white/charcoal, and pages have no horizontal overflow.
- Login/community fields preserve typed values through theme flips. A saved custom accent and theme carry between landing, workspace and help pages.
- Read-only mock fixtures blocked business writes. These checks verify layout and interactions rather than live API behavior.

[Verification manifest](public-theme-evidence/verification.json) contains all case results and source hashes. The evidence folder contains 59 browser captures, including light/dark role navigation at each width.

![Role details, mobile light](public-theme-evidence/role-navigation-light-390.png)

![Role details, mobile dark](public-theme-evidence/role-navigation-dark-390.png)
