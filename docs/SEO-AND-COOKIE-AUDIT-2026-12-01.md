# SEO and cookie preferences — 1 December 2026

## Assessment

The application has a substantial technical SEO implementation, but it is not accurate to say every integration and external account setup is complete. The checks below distinguish live observations from source changes awaiting release. No Search Console, Bing Webmaster, DNS or analytics account was changed.

## Live observations

Read-only HTTP checks against https://www.belivrhq.com returned 200 for the homepage, Help Centre, login, robots.txt and sitemap.xml.

| Area | Evidence / status |
| --- | --- |
| Public indexing | Homepage and Help server HTML contain `index, follow`, titles and canonical URLs on `www.belivrhq.com`. |
| Private indexing | Login server HTML contains `noindex, nofollow`, with no public canonical or structured data. Source defaults apply noindex to authentication, workspace, payment and token-bearing content. |
| Sitemap | 25 public URLs: homepage, Help Centre, 20 published guides and three legal documents. Workspace records are absent. |
| Structured data | Public homepage/Help contain JSON-LD. Source covers Organization, WebSite, SoftwareApplication, CollectionPage/ItemList, guide TechArticle and breadcrumbs, without invented reviews. |
| Social previews | Shared canonical/Open Graph/Twitter helpers and 22 real 1200×630 PNGs have regression coverage. |
| Preview environments | Source excludes preview deployments from indexing and emits an empty preview sitemap. Public staging deployment protection is intentional. |
| Duplicate canonical host | The live legacy origin `church-os-web.vercel.app` currently declares itself canonical and indexable. This is a real consolidation gap. |
| Google / Bing verification | Neither ownership meta tag was present on the checked public pages. Public TXT queries for the apex and www did not show Google verification. This is not proof that an account has never been verified; other verification methods and historical account state were not inspected. |
| Webmaster accounts | Search Console/Bing ownership, sitemap submission, crawl errors, indexed coverage and search performance remain unverified in their accounts. |
| Analytics | No GA4/GTM, Clarity, advertising pixel or Vercel Analytics implementation found in `src`. These are optional measurement choices, not a requirement for search indexing. No fictitious IDs or trackers were added. |
| Performance | No fresh Lighthouse/Core Web Vitals field-data certification was performed. Build/browser success does not establish field performance or ranking. |

## Changes prepared in this branch

- Public SEO URL resolution consolidates the known legacy and apex aliases onto `https://www.belivrhq.com`, including canonicals, sitemap, social images and JSON-LD. Other explicitly configured custom origins still work. Workspace navigation, authentication cookies and API origins are unchanged; there is no forced workspace redirect.
- Robots crawl exclusions now cover current `/home`, `/people`, `/gatherings`, `/library`, `/operations`, `/connect`, `/insights` and `/settings` routes as well as the legacy names. Authentication and server-side noindex remain the actual publication boundaries; robots rules are not access control.
- Added a first-visit cookie notice and accessible preferences modal with separate support-chat and browser-diagnostics choices. Optional categories default off; Essential is always on. Accept optional and Reject optional have matching button treatment.
- Cookie settings can be reopened from shared legal navigation (landing, authentication, legal/checkout surfaces) and the workspace account menu.
- Settings follow the existing app fonts, glass surfaces, selected primary color and light/dark theme, and wrap/scroll within mobile viewports.
- Versioned choices expire after 180 days and are stored in first-party localStorage. They are specific to the browser and origin. Storage failures show a message and retain an explicit choice only for the current page session. Invalid, obsolete or expired stored values do not authorize optional integrations.
- Tawk.to is gated at both provider and loader levels. Existing active-administrator permissions remain in place. Requesting chat without permission opens preferences; accepting chat allows its normal launcher/open action. Withdrawing consent closes/shuts down chat and invalidates pending opens, including cross-tab changes.
- Sentry browser initialization and route tracking require diagnostics permission and configured DSN. Error/transaction privacy hooks remain; optional masked replay remains configuration-dependent. The transport checks permission before every request, including replay or queued envelopes, so withdrawal also blocks later sends. Essential server/edge monitoring remains unchanged.
- Privacy notice text and its displayed legal revision date reflect the actual controls. Revoking permission does not erase already-submitted provider data or automatically delete cookies on third-party domains. Explicit external links, payment flows and user-requested media are not represented as universally controlled by this preferences centre.

## Remaining account/release work

1. Release the branch so the canonical correction and consent controls are actually live. The read-only observations above describe the deployment before this change.
2. Confirm the established Google Search Console and Bing Webmaster properties, or verify ownership with the provider-issued token/DNS record. The existing `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` environment hooks are available for meta verification; do not invent values.
3. Submit `https://www.belivrhq.com/sitemap.xml` in those verified accounts and inspect coverage/crawl reports. Confirm consolidation of the legacy origin after release. Consider a public-page redirect from that deployment only after checking the separate legacy workspace/session requirements.
4. Use Search Console field performance and real-user Core Web Vitals to prioritize performance/content work. Structured data and sitemaps improve discovery/understanding; they do not guarantee indexing, rich results or ranking.
5. If marketing acquisition measurement is needed, choose the analytics provider/property and events separately; wire it into a specific optional consent category before loading it.

Primary guidance: [Search Console setup](https://developers.google.com/search/docs/monitor-debug/search-console-start), [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview), [structured data introduction](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).

## Verification

- Full locked-dependency unit suite: 934 passed, one existing conditional skip (backend sibling absent in isolated validation tree).
- Scoped ESLint and UI contract audit: passed.
- Final production build (Next 15.5.29), including lint and type checks: passed.
- Browser verification: 61 selected checks passed across the final run (60) and the corrected legacy-route assertion rerun (1). Coverage includes desktop/mobile light/dark, a custom primary color, persistent granular choices, rejection, cross-tab chat shutdown, both chat entry points, mobile account-menu reopening, JavaScript-disabled SEO, legal navigation and all 16 preserved checkbox regressions.
- The last failing legacy Help assertion expected a public redirect for unauthenticated `/docs`; the current app retains its client-side sign-in gate. The corrected test explicitly verifies the existing sign-in requirement, while separate signed-in bookmark tests verify Help/query redirects. No authentication gate was changed.
- Manual browser review: light/dark modal appearance and a 390px viewport; measured modal bounds x=17, width=356, y=17, height=810 with document width 390 (no body overflow).
- [Live HTTP metadata evidence](ux/evidence/cookie-preferences-2026-12-01/live-public-seo.json) and four viewport/theme screenshots are saved under `docs/ux/evidence/cookie-preferences-2026-12-01/`.

The browser audit also found a second, independent Tawk embed in the workspace Support page. It is now removed in favour of the shared permission/consent-gated support provider, avoiding duplicate SDKs and an opt-in bypass. Public information-shell footers now expose Cookie settings too, including standalone Help. Help regressions were updated to the current support-page navigation/public marketing frame and client-side `/docs` compatibility redirect for signed-in staff and its existing sign-in gate for unauthenticated visitors rather than the removed dashboard/context-menu layout.

## Cost-conscious follow-up — 3 December 2026

The user's constraint is to avoid unnecessary Vercel Hobby allocation use. This
follow-up reduces existing requests/downloads and adds local checks; it does not
provision monitoring, analytics, workers, cron jobs, paid plans or hosted load tests.
No Search Console/Bing account or hosted configuration is changed.

- Serve the same three font faces as committed WOFF2 files, preserving every
  supported character, variable axis and metric. Total files: 779,992 bytes versus
  1,009,347 bytes for the live Brotli-compressed TTF responses observed during the
  audit (about 23% less font transfer). TTF masters/licenses remain intact. Python
  conversion tools are local maintenance dependencies, not Vercel build/runtime
  dependencies.
- Invoke middleware only for its existing protected workspace roots and the
  `/dashboard` bookmark redirect. Public pages, indexing files, public assets and
  API routes no longer invoke a middleware function that simply passes through.
  API handlers retain their independent authentication/origin checks. Unit tests
  cover every protected root, nested paths, refresh-cookie routing and returnTo.
- Defer session restoration on the landing page, ordinary public Help and legal documents.
  Account/workspace navigation still verifies the backend session and holds
  protected content while restoration is pending. Login, registration, invitation
  acceptance, checkout, token-bearing form paths and the two account-aware support/contact guides retain session restoration so administrator live chat remains available.
  Static public pages perform no session/profile API calls; the landing page's
  single anonymous pricing request remains necessary for real currency quotes.
- Keep private API/session responses `private, no-store`; no tenant data enters a
  shared cache. Existing no-retry/no-background-polling query defaults remain.
- Add `object-src 'none'` to the existing static CSP. No nonce-based dynamic
  rendering, CSP collection endpoint or per-visitor reporting request is added.
- Improve contrast of small accent labels in the public product illustration and
  make horizontally scrolling legal tables labeled, keyboard-focusable regions.
- Add local artifact budgets and axe-core WCAG A/AA browser checks, including both
  themes, desktop/mobile, consent preferences and public-to-account navigation.
  Axe is a dev-only direct declaration of a package already present in the lockfile;
  it is never imported by application code. No new CI job or automatic schedule is
  added. The font budget is included in the existing unit suite.

### Local verification commands

1. `npm run build` — one reusable local production build; no deployment.
2. `npm run audit:performance` — inspect built public JavaScript (gzip) and committed
   font byte budgets without network calls. An alternative local dist directory
   can be supplied as the final argument, e.g. `npm run audit:performance -- .next-custom`.
3. `npm run audit:public` — start the local build and run 15 accessibility/request
   checks. To use an already running local server, set `READINESS_BASE_URL` to its
   loopback origin. Non-loopback targets are rejected. Pricing/session fixtures
   prevent provider/backend calls.

JavaScript budgets are regression ceilings based on measured local build artifacts
(home 360 KB, Help 440 KB, login 540 KB gzip, with shared chunks deduplicated per
route). Font files have a combined 800 KB budget. These are not Lighthouse scores
or real-user Core Web Vitals certification. Keep any future hosted monitoring or
CI expansion an explicit usage decision; start with local runs.

### Remaining operational/account checks

The prior legacy canonical defect is fixed in the live public HTML. Sitemap and
public metadata are live. Search Console/Bing ownership, sitemap processing and
index coverage still need account evidence. Keep persistent workers on the
explicit hosting hold; all eight live worker heartbeats were down while
`workersRequired` was false. Hosted backup retention/PITR, object/Auth/key recovery,
restore owners, alert delivery and provider acceptance remain unverified. Use the
backend `RECOVERY-AND-CAPACITY.md` inventory and isolated drill procedure; do not run
production load generation, enable paid recovery features or start consumers just
to make an audit indicator green. Browser diagnostics remain optional and
consent-gated. Full script CSP enforcement needs a separate compatibility review.

### Final follow-up verification

The optimized production build/types, scoped lint, offline lockfile dry run, UI
contract audit and local artifact budgets pass. All 106 unit-test files pass
(990 assertions; one existing isolated-tree conditional skip). The browser checks
cover 102 distinct cases across the broad regression run and targeted rechecks:
81 existing regressions, the corrected administrator-chat consent case, five
account flows and 15 public-readiness cases. The initial broad run caught the
support/contact-page deferral regression; those two pages now restore normally.
The registration recheck also corrected outdated test expectations for the existing
`$432` USD formatting and the published legal revision, retaining the exact amount,
currency, consent, payload and password-storage assertions.

Final public JavaScript gzip totals are 342,751 bytes (home), 415,399 bytes (Help)
and 512,856 bytes (login), each within its explicit regression ceiling. Public
pages remain statically generated. Font parity, artifact budgets, unit output and
public browser output are saved under
`docs/ux/evidence/allocation-readiness-2026-12-03/`. Manual browser review confirmed
the retained fonts in light/dark Help. Optional Next.js local system fallback
faces can be unavailable on Linux; the font-decoding check targets the actual
bundled web faces. These results do not certify real-user Web Vitals, external
provider delivery, hosted recovery or worker availability. No deployment or
hosted service/account change was performed.
