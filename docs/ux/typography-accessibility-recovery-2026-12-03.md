# Typography, assistant entry point, image alternatives and recovery pages

## Typography research and decisions
Reviewed the primary Vercel Geist typography documentation (https://vercel.com/geist/typography), Atlassian typography foundations (https://atlassian.design/foundations/typography/) and Linear's public product website (https://linear.app/). Numeric decisions follow the published design-system scales; no claim is made to have measured Linear's computed styles.

Keep the existing local Inter, Inter Tight and Fraunces fonts. Restore the root to 100% from 106.25%, respecting user browser font preferences while removing global inflation. At the browser's default 16px root:

| Role | Size |
| --- | --- |
| Captions and compact metadata | 12px |
| Secondary toast copy | 13px |
| Routine UI, buttons, form labels, table cells | 14px |
| Reading copy and mobile editable controls | 16px |
| Section headings | 18–20px |
| Shared page headings | 24–28px |
| Public section headings | 28–36px |
| Marketing hero | 36–64px |

These are semantic roles, not a universal cap on numbers, charts or illustrative mockups. Preserve readable mobile inputs at 16px and button hit areas. Adjust hero tracking proportionally to the new size. No new external fonts or providers.

## Assistant
The active workspace header gets a labeled robot icon. Header, Help-page card and floating launcher open one mounted assistant, retaining questions and conversation across entry points. Only the floating affordance is delayed; the header works immediately once authorization is ready. Opening continues to fetch the existing permission-scoped assistant context lazily. The actual opener regains keyboard focus when the dialog closes. Existing authentication, profile, role, support consent and selected primary-color behavior remain intact.

## Image alternatives
Audit native images, Next Image and the shared ContentImage/IdentityImage/AvatarImage components using a TypeScript AST regression across all TSX source. IdentityImage now requires an explicit alt decision. Member-upload previews and media previews have contextual text. Meaningful missing-image fallbacks retain their labels; decorative fallbacks are hidden. Existing QR codes, church logos, asset images and profile photos retain their descriptions. Redundant brand images inside already-named links intentionally use alt="", following the W3C decision tree (https://www.w3.org/WAI/tutorials/images/decision-tree/). No visual descriptions of uploaded content are invented from filenames.

## Real recovery surfaces
Shared responsive recovery presentation covers root 404, Help-guide 404, permission-denied content, offline fallback, route runtime errors and root-layout failures. Root 404 remains a true HTTP 404. Permission checks still block children and their data requests. Offline workspace remains disabled. Runtime failures offer the existing session-aware full-page retry; error messages and internal exception details are never displayed. Diagnostic capture follows optional consent. No claim that support has already been notified. The fatal boundary includes its own document, local fonts, fallback palette and styles because the root layout may be unavailable. No debug/crash route, experimental auth interrupt or artificial success-status error route is added.

## Validation
Production build/types, UI contract audit and scoped lint; complete unit suite plus image-alternative and recovery-content regressions; Chromium checks across 320/390/1440px, light/dark and purple primary; assistant/privacy/access regressions. Browser checks cover draft retention between launchers, 16px inputs, viewport overflow, real 404 status, missing help guides and offline recovery. Local preview uses synthetic staff/API fixtures, with no live record writes or real AI-provider requests. This work is local and has not been deployed.

Final results: production build/types passed; 103 unit-test files passed (938 tests, one existing conditional skip); scoped lint and UI contract audit passed; all 68 Chromium browser cases passed in one isolated run (2.2 minutes). Additional public-page checks enforce hero/section limits and compact footer headings at 390/1440px. Evidence is saved in `docs/ux/evidence/typography-accessibility-2026-12-03/`. Temporary earlier browser runs collided over trace artifacts; the final run used a distinct output directory and an independently managed preview server and completed with exit code 0.

## Fluid public page frames

Remove the fixed 72rem/1240px public frame limits and repeated horizontal padding.
Landing sections, the product preview, Help, legal documents, public navigation
and footers now share a CSS gutter of `clamp(1rem, 3vw, 4rem)`. At 1440/1920px this
provides roughly 94% content width, while mobile retains 16px side gutters.
Document cards, tables and borders span their available column; long prose keeps
a 100ch reading measure. Fonts, legal wording and publication versions are unchanged.

Help's topic rail has a smaller column gap. The article contents rail appears from
1280px, using an inline disclosure below that width to avoid squeezing three
columns onto smaller laptops. Sticky contents and anchor offsets clear the sticky
public header consistently. Legal documents use the wider article column instead
of capping the entire article at 78ch. Print styles remove the screen reading cap.

Validation: scoped lint and TypeScript passed; 24 temporary local viewport checks
passed across landing, Help index, a guide and Privacy at 390/1440/1920px in both
themes, with centered fluid frames and no document overflow. Screenshots are in
`docs/ux/evidence/public-fluid-layout-2026-12-03/`. Manual browser review confirmed
the Help article's inline contents and a section anchor landing at 112px, below
the sticky header. The temporary geometry-check file is not added to the repository.
The local preview uses the updated development server; no deployment or additional
Vercel service/runtime request has been introduced.

## Compact introductions and dark defaults

Remove the extra 80–96px main offset beneath public navigation, which already
occupies space in normal flow. Make its containing wrapper sticky so it stays
visible while reading. Help receives a compact glass introduction with its real
guide count and support action. Legal documents share a coordinated introduction
with publication metadata, print/contact actions and a collapsed mobile contents
list. Document wording and versions are unchanged; print text remains black on
white even when the screen is dark.

Dark is the initial theme for new visitors, settings reset and fatal-error
fallbacks. Existing saved light or system preferences continue to take precedence.
The application font families and existing body sizes are retained. All checks
use the local development server and synthetic fixtures; no deployment, hosted
monitoring or new background service is introduced.

Final introduction/theme validation: TypeScript and scoped lint passed; 24 fluid
frame checks and 8 focused spacing/theme/print checks passed at 390/1440/1920px.
All 15 public readiness cases passed across bounded runs (including WCAG checks,
cookie preferences and public-to-workspace restoration). One initial spacing
assertion omitted the mobile topic disclosure; its corrected rerun passed. A
cold local workspace compilation exceeded the first navigation timeout; the
warmed rerun passed. Screenshots are in
`docs/ux/evidence/public-introductions-2026-12-03/`.

## Authentication validation and error feedback

Registration custom/server errors and reset-password client validation previously
rendered inline banners. They now use the existing app toast and its three-second
duration/close button. The shared ValidatedForm accepts an optional errorToastId
so native validation and custom/API failures replace the same form notification.
Login, two-factor verification, registration, forgot-password and reset-password
use stable per-form IDs. Existing default behavior for other forms is unchanged.

Registration reports unavailable currency conversions on the plan/review steps.
Reset-link and browser-verification failures also surface through the themed app
toaster. Recovery instructions, retry actions, unknown-price states, field markers
and focus remain available after the notification disappears. Authentication,
CAPTCHA verification, terms acceptance and API payloads remain enforced. Failed
submissions preserve entered data.

Validation: 24 browser cases passed at 390/1440px in light/dark mode, exercising
missing/invalid fields, short/mismatched passwords, all four registration steps,
conversion failure/retry, missing review consent, mocked service/network failures,
invalid reset-link recovery, two-factor errors and unavailable verification. The
cases require the app toast class, exactly one form error, a visible working close
button, viewport containment and timed dismissal. Two existing onboarding
regressions passed with updated toast assertions; both form-error unit tests,
scoped lint and TypeScript passed. Manual local-browser review confirmed mobile
dark and desktop light styling plus automatic/manual dismissal.

All API failures and signed verification challenges were local test fixtures.
External requests were blocked in the browser suite; no real registrations,
password changes, email sends, deployments, new dependencies or hosted services
were used. These source changes are local and have not been deployed.
