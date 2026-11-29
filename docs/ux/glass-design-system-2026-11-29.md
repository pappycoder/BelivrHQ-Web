# Glass design system

The application now uses glassmorphism throughout the workspace and public experience. Existing fonts, sizes, layouts, grants, APIs, forms and table behaviors are retained. Existing internal `paper` names remain compatibility hooks; the visual material is owned by `src/app/glass-system.css`.

## Materials

- Canvas: stationary radial lighting over white or charcoal, with an accent-tinted light canvas and cool teal/violet dark lighting; no grain, image textures or animated decorative layers.
- Panels: 36% white / 38% cool charcoal, translucent borders, diagonal reflections, inset highlights and soft elevation.
- Floating surfaces: 72% white / 72% charcoal for legible dialogs, menus, notifications, toast and tooltip content.
- Blur: 26px with 165% saturation; nested components share a parent material rather than compounding blur.
- Controls: translucent inset surfaces; selected states, focus and primary actions keep the selected app accent. Validation, destructive and status colors remain semantic.
- Dense content: pinned table cells and scrolling headers use a denser material to prevent text from colliding through transparent layers.
- Accessibility: reduced-transparency preferences and unsupported backdrop filters use opaque fallbacks. Print media removes lighting, transparency, blur and elevation.

## Shared component coverage

| Component | Treatment |
| --- | --- |
| `alert` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `avatar` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `badge` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `breadcrumb` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `button` | Glass control or inherited material, with selected accent and visible interaction states |
| `calendar` | Glass control or inherited material, with selected accent and visible interaction states |
| `card` | Frosted surface with translucent border, blur and elevation |
| `chart` | Frosted surface with translucent border, blur and elevation |
| `checkbox` | Glass control or inherited material, with selected accent and visible interaction states |
| `collapsible` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `command` | Glass control or inherited material, with selected accent and visible interaction states |
| `dialog` | Frosted surface with translucent border, blur and elevation |
| `dropdown-menu` | Frosted surface with translucent border, blur and elevation |
| `form-date-time-picker` | Glass control or inherited material, with selected accent and visible interaction states |
| `form` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `input` | Glass control or inherited material, with selected accent and visible interaction states |
| `label` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `pagination` | Glass control or inherited material, with selected accent and visible interaction states |
| `popover` | Frosted surface with translucent border, blur and elevation |
| `progress` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `required-fields` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `select` | Frosted surface with translucent border, blur and elevation |
| `separator` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `sheet` | Frosted surface with translucent border, blur and elevation |
| `sidebar` | Glass control or inherited material, with selected accent and visible interaction states |
| `skeleton` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `sonner` | Frosted surface with translucent border, blur and elevation |
| `switch` | Glass control or inherited material, with selected accent and visible interaction states |
| `table` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `tabs` | Glass control or inherited material, with selected accent and visible interaction states |
| `textarea` | Glass control or inherited material, with selected accent and visible interaction states |
| `tooltip` | Frosted surface with translucent border, blur and elevation |
| `validated-form` | Inherited typography, semantic colors and transparent composition within glass surfaces |
| `wheel-date-time-picker` | Glass control or inherited material, with selected accent and visible interaction states |

## Application surfaces

The same system covers register headers, filters, pagination, selection and display/column popovers; list/card/kanban views; detail headers, facts, summaries and tabs; page/modal create and edit forms; date/time controls; discard and destructive confirmations; desktop rail/context header, mobile navigation/sheets; notifications and support panels; loading, empty, error and validation states; landing previews/pricing/FAQ, public information/help/legal pages, account pages and public community forms.

Toasts retain their existing typography, semantic icon colors, close/action buttons and three-second default lifetime. Their material matches other floating surfaces, including when another modal is open.

## Verification

- Production build and TypeScript checks passed; all 97 unit test files / 922 checks passed.
- All 40 distinct browser cases passed after focused corrections. ESLint and whitespace checks passed.
- All 88 workspace routes were audited on desktop in light mode and mobile in dark mode. Create/edit dialogs, selects, action menus and date popovers were separately checked at both sizes in both themes.
- All 18 public routes were checked in both themes at 320px, 390px and 1440px. Typed form values, saved theme and selected accent remain intact.
- Toast validation, manual close, three-second dismissal, discard confirmations, tooltips, reduced-transparency and print fallbacks passed.
- Register controls retain column selection, pagination, resizing, selection and confirmations. Page/modal form save and discard behaviors passed using mocked writes.
- Browser review led to stronger transparency and lighting. Legacy pricing-dialog overrides were removed, and selected table checkmarks/counts now use the opaque primary foreground instead of a translucent background token.
- The latest integration-card padding/rounded-corner and pricing-badge background adjustments were visually verified in live-source light/dark previews at 320px, 630px and 1440px.

[Verification manifest](glass-evidence/verification.json) lists the passing cases, route coverage, source hashes and captures. Tests used local fixtures; they did not modify live business records.

[Open the glass preview](http://127.0.0.1:3116/glass/) for light/dark screenshots of details, registries, forms, confirmations and toasts.
