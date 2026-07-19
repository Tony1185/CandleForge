# Acceptance And Release Evidence

Specification status: authoritative quality gates  
Implementation status: target gates; current prototype is not release-ready  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Evidence Rules

- Planning text is not implementation evidence.
- A passing command without its scope, runtime, and commit identity is incomplete evidence.
- `implemented` means code exists; `verified` requires every named gate for the capability and release.
- Tests must fail when the protected behavior is deliberately violated.
- Mocked provider tests do not replace frozen provider-contract fixtures or optional live smoke evidence.
- Visual screenshots do not replace semantic, accessibility, or data-integrity assertions.
- Release evidence records the Git commit, runtime versions, operating system, database version, command, result, and artifact location.
- Known limitations remain visible in product copy, reports, and this document.
- No check may be skipped, disabled, retried until green without diagnosis, or suppressed to create a passing result.

## Standard Validation

Current prototype commands:

```powershell
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
npm run docs:check
npm run deps:check
```

`npm run ci` runs the implemented local CI sequence. GitHub CI installs the pinned runtime from `.nvmrc`, adds Chromium before Playwright, publishes defined artifacts, and adds a dependency-diff review. Remote required-check configuration is documented in [`CI.md`](CI.md); it must be evidenced before `CI-01` is verified.

## R0 Gates: Foundation

- `DOC-01`: Active documents use one precedence model and link to `DELIVERY.md`.
- `DOC-02`: Every active document has specification status, implementation status, last-reviewed date, and delivery traceability.
- `DOC-03`: Historical files are preserved verbatim with path, hash, reason, and replacement mapping.
- `DOC-04`: No active phase-number roadmap conflicts with R0-R11 and CF task IDs.
- `BASE-01`: Initial source, tests, dependencies, environment, and failures are recorded before architectural changes.
- `BASE-02`: No secret enters Git history.
- `WS-01`: Workspace migration preserves current behavior and commands through root scripts.
- `CONTRACT-01`: Identity, decimal, timeframe, candle, quality, workspace, job, and API payloads have versioned validation; each boundary has a negative fixture and the current candle compatibility projection round-trips exactly.
- `ADR-01`: Exact technology versions, SPDX licenses, source integrity or database-image evidence state, alternatives, risks, install release, and fallback gates are approved in ADRs. Deferred installations remain visibly deferred.
- `CI-01`: Required format, lint, type, unit, integration setup, build, E2E, docs, dependency, and artifact checks cannot silently skip; the remote branch requires `CI / Required checks` before merge.

## R1 Gates: Market Data

- `DATA-01`: Every candle and request carries complete source identity.
- `DATA-02`: Binance and OKX parsing matches frozen provider fixtures and fails safely on malformed payloads.
- `DATA-03`: Weekly and monthly boundaries follow explicit UTC/provider policies.
- `DATA-04`: Authoritative arithmetic uses canonical decimals with tested rounding.
- `DATA-05`: Base, quote, contract, and taker volume units are not conflated.
- `DATA-06`: Stream symbol, channel, interval, source, and event type are validated.
- `DATA-07`: Final candles cannot regress to incomplete.
- `DATA-08`: Long reconnect gaps recover all required pages without duplicate current candles.
- `DATA-09`: Provider heartbeat, flapping, retry, quota, ownership, and shutdown policies pass.
- `DATA-10`: PostgreSQL constraints prevent cross-series identity corruption and unsafe revision states.
- `DATA-11`: Snapshots reconstruct exact revisions and retention-lock referenced data.
- `DATA-12`: API pagination, source provenance, quality summary, revisions, and browser sequence repair pass.

## R2 Gates: API And Web Cutover

- `API-01`: React migration preserves accepted shell, responsive behavior, and truthful unavailable states.
- `API-02`: Superseded browser requests cannot commit stale source data.
- `API-03`: Browser WebSocket sequence gaps reconcile through REST.
- `API-04`: Browser-provider and API modes never mix series.
- `API-05`: API-mode fixture and staging outputs match accepted canonical provider outputs.
- `API-06`: No provider URL, socket, CSP permission, or transport implementation remains in browser runtime code after cutover.
- `API-07`: Browser communicates only with authenticated CandleForge APIs and its origin.

## R3 Gates: Interactive Chart

- `CHART-01`: Only validated same-series candles reach projection and rendering.
- `CHART-02`: UTC gaps retain proportional width at every tested zoom.
- `CHART-03`: Prepending history preserves the visible anchor.
- `CHART-04`: Same-candle replacement does not reset viewport or crosshair.
- `CHART-05`: New candles advance only in follow-latest mode.
- `CHART-06`: Pan, zoom, autoscale, crosshair, keyboard, touch, resize, and DPR behavior pass.
- `CHART-07`: Chart navigation never starts an implicit market request.
- `CHART-08`: Quality markers, gap bands, origin, timeframe provenance, and accessible evidence remain equivalent.
- `CHART-09`: Volume units and studies match the displayed source fields.
- `CHART-10`: Canvas has no per-candle DOM nodes and passes documented frame, update, resize, memory, and bundle budgets.
- `CHART-11`: ECharts types and persisted objects do not escape the adapter.
- `CHART-12`: ECharts license, NOTICE, modular imports, and disabled default chrome are evidenced.

## R4 Gates: Discovery And Workspaces

- `SEARCH-01`: Exact normalized/native identity outranks popularity and fuzzy matches.
- `SEARCH-02`: Search is keyboard operable and identifies exchange, market, native ID, status, and normalized ID.
- `WATCH-01`: Watchlist CRUD and ordering persist exact source identity.
- `WATCH-02`: Inactive instruments remain visible and quotes are not persisted as truth.
- `SPACE-01`: Stale workspace revisions return conflicts rather than overwrite silently.
- `SPACE-02`: Layout, source, symbol, timeframe, viewport, panes, filters, and references restore exactly once.
- `SPACE-03`: Local recovery drafts never silently replace a newer server revision.
- `SPACE-04`: Schema migration fixtures restore supported historical versions.

## R5 Gates: Indicators

- `STUDY-01`: Input schemas, formula versions, required fields, and warm-up are explicit.
- `STUDY-02`: Warm-up output is null and gaps or invalid candles reset continuity.
- `STUDY-03`: Forming-candle results are visibly provisional and excluded from historical evidence.
- `STUDY-04`: Full and incremental calculation paths are equivalent.
- `STUDY-05`: SMA, EMA, Bollinger, RSI, MACD, ATR, VWAP, Volume SMA, and relative-volume golden fixtures pass.
- `STUDY-06`: Results cannot cross source identity or stale input revision.
- `STUDY-07`: Browser analysis and worker research use equivalent versioned results.
- `STUDY-08`: Add, edit, hide, reorder, remove, pane, and workspace restoration are accessible and deterministic.

## R6 Gates: Drawings

- `DRAW-01`: Drawings use semantic UTC and canonical decimal-price anchors, never persisted pixels.
- `DRAW-02`: Anchors survive stream updates, history prepend, resize, pan, zoom, reload, and valid timeframe changes.
- `DRAW-03`: Source and timeframe scopes never leak silently.
- `DRAW-04`: Every listed tool passes pointer and keyboard creation/edit fixtures.
- `DRAW-05`: Hit testing, handles, selection, movement, lock, hide, layer, text, and style behavior pass.
- `DRAW-06`: Undo and redo restore equivalent semantic state.
- `DRAW-07`: Optimistic conflicts and revision history are visible and durable.
- `DRAW-08`: Import rejects corrupt, unsupported, oversized, or mixed-scope objects before persistence.
- `DRAW-09`: Export/import and schema migration round trips pass.
- `DRAW-10`: Semantic list and inspector remain equivalent to visible drawing state.
- `DRAW-11`: Drawing workload and transient interactions pass documented performance limits.
- `DRAW-12`: No copied TradingView assets, formats, icons, or proprietary interactions are present.

## R7 Gates: Strategies, Backtests, And Reports

- `STRAT-01`: Strategy versions, source hashes, runtime, inputs, capabilities, provenance, and limitations are immutable.
- `STRAT-02`: Unreviewed, incompatible, or arbitrary uploaded code cannot execute.
- `STRAT-03`: Analysis overlays are distinct from historical fill records.
- `BT-01`: Every run pins complete strategy, snapshot, input, execution, risk, cost, quality, and runtime identity.
- `BT-02`: No strategy or indicator can observe unavailable future data.
- `BT-03`: Signal timing and earliest fill timing match the versioned policy.
- `BT-04`: Market, limit, stop, stop-limit, gap, same-bar, long, short, staged, partial, stop, target, and rejection fixtures pass.
- `BT-05`: Fees, slippage, funding, instrument rounding, sizing, and risk decisions are versioned and visible.
- `BT-06`: Cancellation and retry are idempotent and cannot publish partial runs as completed.
- `BT-07`: Identical pinned inputs produce equivalent canonical hashes in repeat, cross-process, shuffled-order, Linux, and Windows checks.
- `REPORT-01`: Metrics have formula versions, units, edge cases, and accounting reconciliation.
- `REPORT-02`: Orders, fills, trades, equity, drawdown, risk, and visualizations reconcile to persisted records.
- `REPORT-03`: JSON and CSV exports preserve canonical decimals, schemas, run identity, and reproducibility metadata.
- `MARK-01`: Historical chart markers exactly match report records and never imply live or paper execution.

## R8 Gates: Multi-Series Research

- `MTF-01`: Required-series roles, primary events, warm-up, and missing-data policy are explicit.
- `MTF-02`: Higher-timeframe values become available only after close.
- `MTF-03`: Every role, source, derivation, revision, and quality policy is snapshot-pinned.
- `BATCH-01`: Every matrix cell has independent capital, run identity, records, and deterministic result.
- `BATCH-02`: Scheduling and cancellation do not alter completed cell output.
- `BATCH-03`: Comparison reports reconcile to cells and do not claim portfolio results.
- `PORT-01`: Equal-time events use a documented deterministic publication and tie-break policy.
- `PORT-02`: Shared cash, reservations, simultaneous fills, allocation, and contention reconcile.
- `PORT-03`: Per-symbol and portfolio exposure, position, group, stale-series, and delisting rules are visible and deterministic.
- `PORT-04`: Portfolio equity equals cash plus marked positions at every point.
- `PORT-05`: Portfolio results remain equivalent across repeat, process, retrieval-order, and supported OS checks.

## R9 Gates: Alerts And Webhooks

- `ALERT-01`: Conditions are versioned validated ASTs with complete source and dependency identity.
- `ALERT-02`: Final-only rules never evaluate a forming candle.
- `ALERT-03`: Stale behavior follows visible pause or warning policy.
- `ALERT-04`: Worker restart and missed revision reconciliation neither miss nor duplicate events.
- `ALERT-05`: In-app rule state, acknowledgement, event history, markers, and evidence reconcile.
- `ALERT-06`: Strategy and quality events reference exact versions and source revisions.
- `HOOK-01`: Plaintext endpoint secrets are one-time only, encrypted at rest, rotatable, and redacted everywhere else.
- `HOOK-02`: Canonical payload and HMAC-SHA256 fixtures verify exact bytes and timestamp input.
- `HOOK-03`: Event and idempotency identity remain stable across retries and restarts.
- `HOOK-04`: HTTPS, URL, DNS, IP, rebinding, TLS, redirect, proxy, port, timeout, header, request, and response limits pass adversarial fixtures.
- `HOOK-05`: Retry classification, bounded attempts, jitter, rate hints, terminal failure, and retention match policy.
- `HOOK-06`: Delivery history and diagnostics reconcile to the in-app event without exposing secrets or unsafe bodies.

## R10 Gates: Self-Hosting

- `HOST-01`: Fresh local installation and first-owner setup are documented and tested.
- `HOST-02`: Remote exposure requires TLS, owner authentication, secure sessions, CSRF controls, and rate limits.
- `HOST-03`: Public unauthenticated non-loopback binding is blocked by default.
- `HOST-04`: Database and worker network boundaries use least privilege and are not publicly exposed.
- `HOST-05`: Configuration validation fails closed without required secrets.
- `HOST-06`: Retention cannot remove snapshot-locked evidence.
- `HOST-07`: Migration and upgrade paths pass supported-version fixtures.
- `HOST-08`: Encrypted backup integrity and clean-instance restoration reproduce durable identities.
- `HOST-09`: Health, readiness, logs, metrics, queue controls, and alerts expose failures without secrets.
- `HOST-10`: Incident runbooks pass documented recovery drills.

## R11 Gates: Release

- `A11Y-01`: Primary workflows pass keyboard-only operation.
- `A11Y-02`: Automated axe smoke and manual assistive-technology review support the WCAG 2.2 AA target.
- `A11Y-03`: Chromium, Firefox, WebKit, mobile reduction, 200% zoom, forced colors, and reduced motion are covered.
- `PERF-01`: Chart, API, ingestion, database, worker, research, alert, and webhook budgets pass on documented hardware.
- `PERF-02`: Recovery and soak tests show bounded memory, queues, reconnects, and retries.
- `SEC-01`: Threat review, secret scan, dependency audit, secure headers, auth, import/export, and webhook security have no unresolved critical issue.
- `PROV-01`: SBOM, dependency licenses, NOTICE files, provider terms, strategies, icons, and fonts have recorded provenance.
- `ORIG-01`: No TradingView code, assets, icons, formats, copied layout, proprietary interaction specification, or compatibility claim is present.
- `OPS-01`: Clean install, upgrade, backup, restore, and incident evidence match the audited commit.
- `REL-01`: Every `verified` `FEATURES.md` claim links to current evidence; unsupported claims remain planned, partial, blocked, deferred, or excluded.

## Release Evidence Record

Each release completion adds or links an evidence record containing:

```text
Release and task IDs
Git commit
UTC date
Reviewer
Operating systems and browser versions
Node, package manager, PostgreSQL, and dependency runtime versions
Commands and exact results
Migration range
Fixture and snapshot identities
Performance reference hardware
Security, accessibility, license, and provenance artifacts
Known limitations
Decision: accepted, conditional, or rejected
```

Evidence may live in CI artifacts or a dated release-evidence document. Links must remain stable and avoid committing secrets or oversized transient output.

## Delivery Traceability

- R0 gates apply to CF-00-CF-05.
- R1 gates apply to CF-06-CF-17.
- R2 gates apply to CF-18-CF-23.
- R3 gates apply to CF-24-CF-32.
- R4 gates apply to CF-33-CF-38.
- R5 gates apply to CF-39-CF-44.
- R6 gates apply to CF-45-CF-52.
- R7 gates apply to CF-53-CF-66.
- R8 gates apply to CF-67-CF-75.
- R9 gates apply to CF-76-CF-83.
- R10 gates apply to CF-84-CF-86.
- R11 gates apply to CF-87-CF-90.

Changing a release task requires updating the corresponding gates before implementation begins.
