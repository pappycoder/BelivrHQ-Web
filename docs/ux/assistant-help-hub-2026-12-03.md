# Cookie banner and assistant/help hub — 3 December 2026

## Changes

The cookie notice spans the viewport, has no outside bottom/side margins or rounded outer card, and touches the bottom edge. Safe-area padding remains inside the notice. Accept optional uses the selected primary color as a prominent CTA; Reject optional, Customize, granular preferences, 180-day storage and withdrawal controls remain available. Existing install-banner obstruction measurement keeps its controls above the notice.

The existing assistant backend was already present, but its frontend launcher was mounted in the old header rather than the active workspace shell. The former floating help panel contained separate static FAQs. The workspace now uses one robot launcher for the existing assistant, searchable real Help Centre guides and support options. The Support page has a coordinated assistant introduction and entry point.

- Assistant: existing `/assistant/context` and `/assistant/message` endpoints, context verification, AI/reference fallback, OpenAI disclosure when enabled, bounded history, quotas, cancellation/retry, access checks, references and permission-filtered navigation.
- Guides: local search over published guide titles, summaries and keywords, real guide links, reading times and a recoverable empty state. No invented articles or routes.
- Support: existing administrator eligibility and cookie consent before Tawk loads; email and Help Centre links remain available. Opening help suppresses native chat without ending a conversation. Handoff releases suppression after the panel closes.
- Presentation: robot icon, shared segmented tabs, theme/accent/font tokens, a rounded floating desktop panel, full-screen mobile panel, compact composer and scrollable conversation/resources. Draft questions and replies survive switching panel tabs; authorization scope changes still clear the conversation. The workspace launcher remains mounted during internal route changes.

No new AI provider, API keys, model access, business-record access or write actions are added. The assistant continues providing product guidance, not reading or modifying church records. Public visitors do not initialize it. This is a frontend integration with the existing internal AI service, including its reference-only fallback when AI is unavailable.

## Preview and verification

Browser preview uses the actual compiled application with a local fixture proxy at `http://127.0.0.1:3117/support`. The preview has a synthetic staff profile and clearly identified sample replies; it does not call production AI or access real church data. The production code continues using the actual internal endpoints.

Verification: production build/types, scoped ESLint and UI contract audit passed. Full unit suite: 934 passed with one existing isolated-tree conditional skip. Browser coverage: 56 cases passed across the final run (55) and one corrected hidden-widget locator rerun (1). The locator now explicitly includes the native widget that is intentionally hidden in the workspace; initialization and no-conversation-ending assertions remain.

Browser cases cover first-visit notice edges and CTA color at 390/1440px in light/dark mode, both AI/reference modes, citations, unauthorized navigation filtering, access-scope resets, timeouts/retry, cancellation, public exclusion, keyboard navigation, guide search, draft preservation across panel tabs, conversation retention during internal workspace navigation, administrator/consent-gated chat handoff, native widget suppression, installation spacing and read-only access controls.

Manual browser review used the compiled Support page, cookie notice, Assistant and Guides tabs. The notice measured x=0, width=1050, bottom=909 in a 1050×909 viewport. Guide search left padding measured 42.5px with no icon/placeholder overlap. [Four theme/viewport screenshots](evidence/assistant-help-hub-2026-12-03/) are saved with this audit.

Changes are local and have not been committed or deployed in this task.
