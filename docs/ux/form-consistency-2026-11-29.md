# Form consistency verification — 29 November 2026

Authentication forms use 90% of their available form pane at every breakpoint, replacing the previous fixed pixel maximum. Application fonts and font sizes are retained. Explicit leading icons and trailing password controls reserve input padding so typed text and placeholders do not overlap them.

Validation errors use a closable toast with a 3,000 ms duration. Inline error summaries are removed from view; field invalid state and accessible descriptions remain. Native validation focuses the first invalid control without a competing browser validation bubble. Closing a toast over a modal keeps the modal open. Bot verification retains its own required guidance.

Page, modal, and inline form actions share a wrapping horizontal layout, right alignment, 10px gaps, at least 40px button height, consistent padding and no vertical button margins. Long labels can wrap. Authentication and public response submit buttons retain their full-width treatment. Independent settings forms keep their own action groups and submit ownership.

## Browser coverage

The existing F01–F90 audit supplies the coverage inventory. All 89 renderable families have desktop and mobile captures. F80 is a hidden offline editor and remains source-only. Supporting editors without an independent save action are included in the captures of their containing forms.

The isolated fixture sweep passed 148 cases; four targeted checks covered the final note and base dialog changes, followed by a targeted public response recapture. Captures cover 370 viewport/state reports, 318 action groups and 557 buttons. The baseline reported 34 geometry issues; the final aggregate reports zero. All measured groups use the shared 10px horizontal wrapping layout and right alignment. Footer contact sheets cover the 68 families with captured action rails. Full screenshots retain supporting forms, nested controls, and alternate states.

The fixture harness blocks backend writes. These checks verify presentation and validation behavior; they do not claim a live production submission for every family. The retained assistant panel and alternate modal implementations were checked in the isolated harness even where the current route uses a different surface.

## Evidence

- [Per-family coverage](form-consistency-2026-11-29.csv)
- [Footer contact sheets and authentication/toast screenshots](evidence/form-consistency-2026-11-29/)
- [Original complete inventory](../audits/create-edit-forms-2026-11-28.md)
- Local [interactive capture gallery](http://127.0.0.1:3116/), including supplied references and prior dark-mode checks.

Unit verification: 96 files, 918 tests passed. UI contract audit: zero issues. Changed-file lint and whitespace checks passed. Production build passed. The compiled browser suite passed 55 of 56 cases initially; the remaining case was blocked by the first-visit tour in its fixture. After marking that tour seen, all four required-field cases passed. All 56 distinct relevant browser cases are therefore verified, including 12 authentication width/icon cases, desktop/mobile modal toast dismissal, native page validation, dark mode, action layout, draft protection and field feedback.
