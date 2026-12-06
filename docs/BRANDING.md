# Selected BelivrHQ identity

The selected identity is **Shared Thread / Prayer + Church**, sourced from the supplied `BelivrHQ-Brand-Kit-Prayer-Church` folder. Each project owns a local copy of its selected masters and runtime files in `public/brand`. `selection.json` records source paths and SHA-256 hashes.

## Choices

- Use the outlined **wordmark** in public/account headers, footers, the expanded admin identity, company emails and platform document headers.
- Use the **structural B** in compact workspace navigation, collapsed admin navigation, browser favicons and install/app icons.
- Use **full colour** (deep teal `#06494A`, mint `#53CBB2`) on light surfaces; use the **reversed** white-and-mint artwork on dark surfaces. Never approximate the wordmark with typed text or recolour the images with CSS filters.
- The combined lockup is retained locally for placements that need a separate symbol and name. The normal UI wordmark already incorporates the symbol as its initial B.

## Regeneration

Run `npm run brand:generate` in this project. It reads the local `masters/` SVG files and creates PNG derivatives with Sharp. It does not require the original external kit folder or another checkout. The web command also rebuilds social images and the support handoff ZIP. Runtime images, favicons and PNG document headers are generated locally. ICO entries use RGBA PNG data for Next's decoder.

The short reveal and poster are available under `public/brand/motion` in the web and admin projects. The complete delivery animation remains in the supplied kit. Fonts in the web app use its existing licensed local Inter, Inter Tight and Fraunces files; admin uses local Inter and Inter Tight with their licences. Document body fonts retain multilingual coverage; the brand wordmark itself is outlined artwork.

## Integration

Web `BrandLogo` follows the saved light/dark app theme by default. Its explicit reversed tone is for navigation tiles that stay dark in both themes. Workspace custom accent preferences remain available; they do not recolour the logo. Admin selects its wordmark/symbol according to the actual panel surface. Browser metadata supplies light and dark favicons.

Backend PDF headers embed the local reversed wordmark. Company email headers use the selected full-colour wordmark on a stable white plate, with readable alt text when images are blocked. Their image URL is served by the web app. Existing church-owned export names and logos remain authoritative for church-branded documents.

## Verification

Local production builds, TypeScript, unit checks and browser checks cover the selected image paths, light/dark rendering, compact navigation, mobile widths and image loading. The full name audits retain existing findings in historical compatibility/evidence files; a comparison against the previous commits found no new legacy-name findings from this change. No remote support-widget configuration, account actions or deployment is performed by asset regeneration.

### Recorded checks (6 December 2026)

- Production builds and TypeScript checks passed for all three projects.
- Web: 995 unit tests passed; 8 browser tests cover public/account/workspace layouts, mobile/desktop widths and saved light/dark themes.
- Admin: 47 unit tests passed (8 existing skips); 2 browser tests verify mobile/desktop branding on light and dark surfaces.
- Backend: 53 company-email tests and 12 report tests passed; all 9 email previews regenerated.
- Actual web/backend PDF header helpers rendered and were visually inspected.
- Every selected master matches the supplied kit SHA-256 and file bytes.
- Existing legacy-name audit findings: web 28, backend 7; no new findings were introduced. These historical audit findings are not reported as passing audits.

### Transparent workspace logo follow-up

The active workspace rail and mobile header show the standalone structural artwork directly on their navigation surface. The surrounding dark/light tile, border and ring have been removed. Full colour follows the light theme and reversed artwork follows the dark theme. The older fixed-dark sidebar retains reversed artwork against its dark rail, without a separate logo tile.

Transparent-logo verification: web production build and scoped ESLint passed; all 4 mobile/desktop workspace theme checks passed with no background on the logo wrappers. Screenshots are saved in `docs/ux/evidence/branding-themes-2026-12-06/`.

Workspace dark-mode refinement: deeper `#0B0B0B` foundation and `#151515` surfaces, darker glass panels and gentler background colour glows. Brand artwork and readable accent/text colours remain intact.

Deeper workspace verification: scoped ESLint and all 12 final browser checks passed on the local development server, covering light/dark logos, mobile/desktop layouts, glass menus/forms, saved custom accents, reduced transparency and white print surfaces. New previews: `workspace-dark-deeper-390.png` and `workspace-dark-deeper-1440.png` under the branding evidence directory.

Light-mode refinement: Lighten workspace canvas washes and pinned surfaces while retaining readable panel boundaries, saved brand accents, light/dark logos and reduced-transparency/print handling.

Brighter web light-theme verification: all 5 final browser checks passed on the local preview server, including desktop/mobile light and dark logos, reduced transparency and print. Updated previews are saved as `workspace-light-brighter-390.png` and `workspace-light-brighter-1440.png`.

### Home page intro

The public home route (`/`) renders a full-screen brand reveal on each visit. The existing six-second light clip and the supplied ten-second reversed dark clip play faster to complete within a three-second intro budget, rather than being cut at their original speed. Source artwork is preserved. The dark clip is copied locally under `public/brand/motion/`.

The page renders underneath immediately. Skip intro and Escape release it early, restore keyboard focus and remove the scroll lock. Reduced-motion users bypass the intro without fetching video. Media failures release the page; a three-second timeout bounds stalled playback. A CSS fallback hides the overlay when JavaScript is unavailable. The intro is not added to Help, sign-in or workspace routes.

Ten browser checks passed for light/dark desktop/mobile timing, full-clip playback rate, actual playback, skip/focus restoration, reduced motion, failures/stalls and no-JavaScript entry. TypeScript and scoped ESLint passed. Run `npx playwright test test/browser/home-preloader.e2e.ts` against the standard production browser configuration.

Production verification: the build passed, and 3 production-mode smoke checks passed for actual playback, reduced-motion entry and no-JavaScript access.

### PR merge readiness

The security gate exposed vulnerable archive dependencies. ExcelJS retains its existing archiver API; its unzipper dependency is updated, and archiver-utils resolves patched glob. Modern glob/minimatch ranges use patched versions. Security policy remains fail-closed without new exceptions. The security test command now includes buffered/streaming XLSX round trips and absolute-ignore regression coverage for brace-containing directories. Local unit tests, archive checks and the security gate passed.

Upstream patch references: [glob absolute-ignore fix](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g), [minimatch cache fix](https://github.com/advisories/GHSA-3924-r96c-gp9w).

Browser spreadsheet exports now explicitly load the published ExcelJS browser bundle. This keeps optional Node cloud adapters out of the Next.js client/worker/SSR graph; no AWS SDK was added. A browser-bundle write/read and worker-style ArrayBuffer regression test is included.
