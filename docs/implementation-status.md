# Implementation status — v6 alpha, not production-ready

This is a partial implementation of the supplied 31-section specification, not a completed release. Original v5 modules remain. The archive contains the original seeded demonstration data logic; do not use it for live confidential research.

Implemented in source: creator attribution; dashboard status and timer; unanimous approval proposals and designated leader election; fixed one-hour/ten-call authorisations; gateway for existing RAG, summary and assessment calls; Gemini/OpenAI/Claude/compatible HTTP adapters; encrypted hash-chained local ledger; access-key login and WebSocket identity restriction; blocked manual promotion to verified; disabled simulated publication approval/retry; frozen publication proposal with voting. External embeddings disabled rather than left ungoverned. Existing Lean execution is disabled unless explicitly configured as isolated, but isolation is not supplied or verified. Quick Publish does not publish externally.

Partial or outstanding by specification section:
- 1–4: upgrade partial; demonstration audit and conversion incomplete.
- 5–6: access-key authentication only; OIDC/MFA, revocation, PostgreSQL, pgvector, migration and comprehensive security not implemented.
- 7–10: local single-process governance and encrypted ledger only; no separate master switch, full scope, configurable quorum, independent anchoring, immutable storage, cancellation of in-flight requests, complete provenance graph or retention workflow. Ledger can be truncated by a privileged filesystem user. No guarantee of recording a provider response after process failure. Governance state is editable on disk. No production security assurance.
- 11–13: encrypted raw export only; no journal reports, dynamic verified model catalogue or version submenu (exact model ID entered manually). Provider adapters not live-tested.
- 14–18: existing literature/graph/vector functionality retained; no live ingestion, advanced agent orchestration, genuine projections or authoritative Lean verification environment. Existing seeded verified statuses are not evidence.
- 19–20: existing team and collaboration retained; separate new governance is not fully integrated with legacy team governance; real Git integration not implemented.
- 21–22: basic timer and ledger; no offline time entry, full time classification, independent audit or comprehensive reporting.
- 23–24: frozen proposal and vote only; no external publication, DOI, trusted timestamp or priority register. No claim of prior art.
- 25–26: dashboard panel only; no comprehensive UI redesign or accessibility validation.
- 27–31: production deployment, complete test suite, full traceability, security review and release acceptance outstanding. Two isolated tests passed using a mocked model response. Full build, browser, API integration and live provider tests not run because dependencies were not installed in this environment.

Do not deploy publicly or rely on this alpha for research integrity. Further implementation and independent review required.
