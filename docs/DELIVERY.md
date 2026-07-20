# OpenCode Delivery Plan

Specification status: authoritative release plan  
Implementation status: R0 verified; R1 in progress; R2-R11 planned  
Last reviewed: 2026-07-19  
Release authority: this document  
Plan owner: CandleForge owner working through OpenCode

This is the only authoritative copy of the complete release sequence. Other active documents include relevant task references but do not duplicate this plan.

## Delivery Rules

CandleForge is built through bounded OpenCode tasks. One task is the default unit of work and review.

Before implementing any release, OpenCode must:

1. Read `README.md`, `PRODUCT.md`, `DESIGN.md`, `docs/README.md`, `FEATURES.md`, this plan, `ACCEPTANCE.md`, and affected domain documents.
2. Inspect Git status, relevant source, tests, migrations, and current runtime behavior.
3. Update this plan, `FEATURES.md`, `ACCEPTANCE.md`, both READMEs, and every affected domain document for new or changed release scope.
4. Add or update each affected document's `Delivery Traceability` section.
5. Stop for owner documentation review before changing implementation files.

For each implementation task, OpenCode must:

1. Implement only the named task unless the owner explicitly combines tasks.
2. Preserve unrelated changes and working behavior.
3. Add tests for every behavior change.
4. Run the narrowest relevant checks, then repository validation appropriate to the change.
5. Record changed files, behavior, validation results, risks, and blockers.
6. Update status only from actual evidence.
7. Stop before beginning the next task.
8. Commit only when explicitly requested.

## Status Vocabulary

| Status        | Meaning                                               |
| ------------- | ----------------------------------------------------- |
| `planned`     | Approved scope; dependencies may remain               |
| `ready`       | Entry criteria pass and implementation may begin      |
| `in_progress` | The named task is actively being implemented          |
| `implemented` | Code or documentation exists; verification may remain |
| `verified`    | All named acceptance evidence passes                  |
| `blocked`     | A named unresolved dependency prevents progress       |

At most one task should be `in_progress` in a normal OpenCode session.

## Current Baseline

The repository currently contains an npm workspace Vite market-data prototype. `apps/web` contains the Vite shell; `packages/contracts` contains versioned Zod boundaries and the current-candle compatibility bridge; `packages/market-data` contains the framework-independent provider and candle modules; root scripts preserve existing validation, build, preview, and test workflows. Binance and OKX public catalogs, historical candles, streams, basic reconciliation, quality diagnostics, static SVG candles, volume, normalized symbol entry, and fixed watchlist rows are partial foundations. `main` is protected by the required GitHub Actions gate at `Tony1185/CandleForge`; PostgreSQL 18.4 accepts local development connections on port 5433. The target API, worker, PostgreSQL persistence, React application, interactive chart, studies, drawings, strategies, backtests, reports, alerts, webhooks, and multi-series testing are not implemented.

## Dependency Chain

```text
R0 Foundation
  -> R1 Durable market data
  -> R2 API and React cutover
  -> R3 Interactive chart
  -> R4 Discovery and workspace persistence
  -> R5 Indicators
  -> R6 Drawings
  -> R7 Strategies, backtests, and reports
  -> R8 Multi-timeframe, batch, and portfolio testing
  -> R9 Alerts and webhooks
  -> R10 Self-hosting operations
  -> R11 Release validation
```

R4 UI work may overlap late R3 work after chart and workspace contracts stabilize. R5 calculation primitives may begin after R1 contracts stabilize. R9 contract design may begin after R1, but durable implementation depends on worker, indicators, strategies, and security boundaries. No overlap may bypass a release entry gate.

## Release Summary

| Release | Outcome                                          | Tasks       | Estimate    | Status      |
| ------- | ------------------------------------------------ | ----------- | ----------- | ----------- |
| R0      | Foundation and governance                        | CF-00-CF-05 | 2-3 weeks   | verified    |
| R1      | Durable multi-exchange market data               | CF-06-CF-17 | 5-8 weeks   | in progress |
| R2      | React, API, and worker cutover                   | CF-18-CF-23 | 4-6 weeks   | planned     |
| R3      | Interactive chart and volume                     | CF-24-CF-32 | 7-10 weeks  | planned     |
| R4      | Search, watchlists, and workspaces               | CF-33-CF-38 | 4-6 weeks   | planned     |
| R5      | Indicator platform                               | CF-39-CF-44 | 5-7 weeks   | planned     |
| R6      | Technical drawings                               | CF-45-CF-52 | 7-10 weeks  | planned     |
| R7      | Strategies, backtests, reports, and markers      | CF-53-CF-66 | 10-14 weeks | planned     |
| R8      | MTF, batch, and shared-capital portfolio testing | CF-67-CF-75 | 7-10 weeks  | planned     |
| R9      | In-app alerts and signed webhooks                | CF-76-CF-83 | 6-9 weeks   | planned     |
| R10     | Self-hosting and operations                      | CF-84-CF-86 | 4-6 weeks   | planned     |
| R11     | Hardening and release evidence                   | CF-87-CF-90 | 5-7 weeks   | planned     |

Estimates assume a small experienced team and include implementation tests but not indefinite parity expansion. A single developer using OpenCode should expect roughly 24-36 months for the full scope. Three experienced engineers should expect roughly 11-15 months with controlled overlap.

## R0 Foundation And Governance

Objective: establish one truthful specification set, a reproducible Git baseline, approved technology decisions, typed workspace boundaries, and complete CI before product expansion.

Entry criteria: current files can be inspected and existing dependencies are available.

| Task  | Scope                                                                                                                                                          | Acceptance                                                                                                      | Status   |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------- |
| CF-00 | Archive obsolete phase documents unchanged; create authoritative product, architecture, domain, delivery, and acceptance documents with OpenCode traceability  | Active documents agree on scope; archived hashes and replacements are recorded; documentation validation passes | verified |
| CF-01 | Run complete current validation, inspect secrets and dependencies, record baseline evidence, and create the first Git commit only with explicit owner approval | Clean intentional baseline exists; failures and environment are recorded; no secret is committed                | verified |
| CF-02 | Introduce npm workspaces, TypeScript project references, `apps/` and `packages/`; move the current Vite app without behavioral change                          | Existing application, unit tests, E2E, and build pass from workspace scripts                                    | verified |
| CF-03 | Add shared versioned Zod contracts for identity, decimals, timeframes, candles, quality, workspaces, jobs, and API envelopes                                   | Invalid boundary fixtures fail; current data has a tested compatibility projection                              | verified |
| CF-04 | Record ADRs and pin approved versions/licenses for React/Vite, Fastify, PostgreSQL, Kysely, pg-boss, ECharts, Zod, and decimal arithmetic                      | Decisions, alternatives, risks, license evidence, and rollback gates are explicit                               | verified |
| CF-05 | Expand CI for workspace format, lint, typecheck, unit, integration setup, build, Playwright, documentation links, dependency review, and artifacts             | Pull requests cannot pass while required checks are omitted or silently skipped                                 | verified |

Exit gate: R0 criteria in `ACCEPTANCE.md` pass and R1 documents have been reviewed before R1 implementation.

## R0 Evidence

- CF-01: [`evidence/R0-CF-01.md`](evidence/R0-CF-01.md) records the validated prototype baseline at commit `1d01c5c`.
- CF-02: [`evidence/R0-CF-02.md`](evidence/R0-CF-02.md) records the validated npm workspace migration.
- CF-03: [`evidence/R0-CF-03.md`](evidence/R0-CF-03.md) records versioned contract and compatibility-bridge validation.
- CF-04: [`evidence/R0-CF-04.md`](evidence/R0-CF-04.md) records the approved technology baseline and evidence state.
- CF-05: [`evidence/R0-CF-05.md`](evidence/R0-CF-05.md) records CI validation and required-check enforcement.

## R1 Durable Multi-Exchange Market Data

Objective: preserve and harden current Binance/OKX logic, move authoritative connectivity to a worker, and persist revisioned source-aware market data.

Entry criteria: R0 verified; PostgreSQL development environment and numeric policy approved.

| Task  | Scope                                                                                                                                     | Acceptance                                                                                       | Status   |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------- |
| CF-06 | Implement `CandleV2`, stable instrument IDs, source versions, revision/finality fields, and compatibility projection                      | Existing fixtures migrate without identity mixing; numeric-prefixed valid assets are supported   | verified |
| CF-07 | Implement fixed, UTC calendar-week, and UTC calendar-month timeframe definitions and provider capability evidence                         | Monday/week, month, DST-independent UTC, native, aggregated, and unsupported fixtures pass       | planned  |
| CF-08 | Replace aggregation and authoritative comparisons with canonical decimal arithmetic                                                       | No authoritative aggregate uses binary floating point; rounding and serialization fixtures pass  | planned  |
| CF-09 | Split Binance and OKX catalogs, REST, stream parsing, and transport into typed provider adapters                                          | Frozen current fixtures remain equivalent; malformed and changed-provider fixtures fail safely   | planned  |
| CF-10 | Preserve base, quote, contract, taker, and trade-count fields with explicit units                                                         | Provider mappings and chart/API labels cannot confuse incompatible volume units                  | planned  |
| CF-11 | Validate stream event type, symbol, channel, interval, source, and finality transitions                                                   | Mismatched payloads cannot mutate a series; final candles cannot regress                         | planned  |
| CF-12 | Implement provider heartbeat, lifetime, reconnect, resubscription, ownership, quota, and shutdown policies                                | Flapping, stale, heartbeat, reconnect-exhaustion, and graceful-shutdown tests pass               | planned  |
| CF-13 | Implement revision-aware reconciliation and complete missed-range recovery                                                                | Long outages recover all missing pages without duplicates or silent conflicts                    | planned  |
| CF-14 | Add PostgreSQL migrations and repositories for instruments, series, revisions, quality, watermarks, snapshots, jobs, and runtime versions | Disposable-database constraints, concurrency, and migration tests pass                           | planned  |
| CF-15 | Implement worker catalog refresh and historical ingestion                                                                                 | Fixture and optional live-smoke ingestion persist exact revisions and watermarks                 | planned  |
| CF-16 | Implement worker public streams, REST reconciliation, database notifications, and health evidence                                         | One owner controls each subscription; API-readable health and lag are accurate                   | planned  |
| CF-17 | Implement validated market capability, instrument, candle, quality REST routes and browser WebSocket fanout                               | API pagination, revision sequence, source identity, auth boundary, and reconciliation tests pass | planned  |

Evidence:

- CF-06: [`evidence/R1-CF-06.md`](evidence/R1-CF-06.md) records CandleV2 migration, stable identity, and PostgreSQL readiness validation.

Exit gate: durable market-data criteria pass; the current browser still works through a temporary mode; R2 cutover plan is reviewed.

## R2 React, API, And Worker Cutover

Objective: migrate the workstation to React and route all browser market data through CandleForge services without changing product behavior prematurely.

Entry criteria: R1 verified; API and worker available in development.

| Task  | Scope                                                                                                                           | Acceptance                                                                              | Status  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------- |
| CF-18 | Rebuild the current shell as React components while preserving tokens, responsive layout, truthful states, and legacy SVG chart | Visual and functional regression tests pass; no new capability is falsely enabled       | planned |
| CF-19 | Add TanStack Query REST clients, validated request identity, cancellation, and error boundaries                                 | Catalog and history workflows preserve source identity and stale-request protection     | planned |
| CF-20 | Add one browser WebSocket client with subscriptions, sequence tracking, reconnect, and REST repair                              | Missed messages and reconnects recover without duplicate or mixed series                | planned |
| CF-21 | Add isolated browser-provider and API modes for parity testing                                                                  | Modes never merge data; canonical fixture and staging hashes match                      | planned |
| CF-22 | Cut history and streams together to API/worker mode and complete soak tests                                                     | Browser behavior, origin labels, quality evidence, and recovery match accepted API data | planned |
| CF-23 | Remove direct provider transport and sockets from web code and tighten CSP/CORS/network policy                                  | Browser contacts only CandleForge origin; provider integration remains server-only      | planned |

Exit gate: R2 API and web criteria pass; direct provider browser code is absent; interactive chart documents are reviewed.

## R3 Interactive Chart And Volume

Objective: replace full SVG redraws with a persistent interactive Canvas chart while preserving data quality, origin, accessibility, and original design.

Entry criteria: R2 verified; ECharts version and proof budget approved.

| Task  | Scope                                                                                                                                       | Acceptance                                                                          | Status  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------- |
| CF-24 | Run bounded ECharts proof for UTC gaps, midpoint candles, prepend anchoring, replacement, panes, coordinates, bundle, disposal, and license | Every proof gate is evidenced or the adapter is rejected before product integration | planned |
| CF-25 | Implement renderer-independent chart contracts, projection, viewport reducer, scales, panes, controller, scheduler, and renderer port       | Pure transform, identity, revision, and viewport tests pass without ECharts imports | planned |
| CF-26 | Implement ECharts adapter parity for candles, basic volume, grid, axes, gaps, last price, incomplete state, and origin                      | Canvas output and semantic diagnostics match accepted legacy behavior               | planned |
| CF-27 | Implement pan, pointer-centered zoom, follow-latest, autoscale, manual scale, and viewport persistence                                      | Stream replace/append and history prepend obey viewport invariants                  | planned |
| CF-28 | Implement crosshair, focused-candle readout, keyboard navigation, resize, DPR, event bridge, inverse coordinates, and lazy history control  | Mouse, touch, keyboard, resize, and coordinate fixtures pass                        | planned |
| CF-29 | Implement grouped quality markers, gap overlays, evidence selection, and marker inspector/list                                              | Visual and semantic quality evidence remain equivalent                              | planned |
| CF-30 | Implement visible-range accessibility summary, provenance diagnostics, forced-colors, reduced-motion, and mobile behavior                   | Automated and manual chart accessibility checks pass                                | planned |
| CF-31 | Implement explicit base/quote/contract volume selection, Volume SMA, relative volume, units, and readouts                                   | Provider mappings and study fixtures match the displayed source and unit            | planned |
| CF-32 | Remove legacy SVG, update Canvas-incompatible tests, and enforce chart performance and memory budgets                                       | No obsolete renderer remains; chart budgets pass on reference hardware              | planned |

Exit gate: R3 chart criteria pass; search/workspace and indicator contracts are stable.

## R4 Discovery, Watchlists, And Workspaces

Objective: provide deterministic discovery and durable restoration of the analytical workstation.

Entry criteria: R3 chart state contracts verified; persistence migration path reviewed.

| Task  | Scope                                                                                                                              | Acceptance                                                                          | Status  |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------- |
| CF-33 | Implement deterministic server search ranking and accessible combobox UI with exchange/market filters                              | Exact IDs rank first; keyboard, inactive, recent, favorite, and fuzzy fixtures pass | planned |
| CF-34 | Add named watchlist models, migrations, repositories, and versioned API                                                            | CRUD, full-source deduplication, concurrency, and unavailable instruments pass      | planned |
| CF-35 | Add watchlist UI, add/remove, keyboard/drag reorder, status, and quote projection                                                  | Ordering persists; quotes remain projections rather than stored truth               | planned |
| CF-36 | Add workspace, chart instance, pane, and panel revisions with optimistic API updates                                               | Stale updates return `409`; migrations and restoration codecs pass                  | planned |
| CF-37 | Implement workspace autosave, named snapshot/duplicate, conflict UI, and local crash-recovery draft                                | Server revision remains authoritative; conflicts and offline drafts are visible     | planned |
| CF-38 | Restore layout, source, symbol, timeframe, viewport, panes, marker filters, indicators, and future drawing references idempotently | Reload and migration restore exact state once without duplicate instances           | planned |

Exit gate: R4 persistence criteria pass; R5 study UI can rely on workspace revisions.

## R5 Indicator Platform

Objective: provide versioned deterministic studies shared by interactive analysis and historical research.

Entry criteria: R1 candle/timeframe contracts and R3 pane contracts verified.

| Task  | Scope                                                                                                            | Acceptance                                                                     | Status  |
| ----- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------- |
| CF-39 | Implement indicator definitions, instances, plots, diagnostics, continuity, caching, and rolling math primitives | Warm-up, gap reset, invalid-data, provisional, and revision tests pass         | planned |
| CF-40 | Implement Volume SMA, SMA, and EMA with full and incremental paths                                               | Golden fixtures and full/incremental equivalence pass                          | planned |
| CF-41 | Implement Bollinger Bands, RSI, and MACD with documented formulas                                                | Formula, edge, warm-up, and continuity fixtures pass                           | planned |
| CF-42 | Implement ATR, UTC-session VWAP, and relative volume                                                             | Session, gap, unit, and incremental fixtures pass                              | planned |
| CF-43 | Add approved registry, calculation worker threshold, study controls, pane management, styles, and diagnostics    | Add/edit/hide/reorder/remove work accessibly without stale results             | planned |
| CF-44 | Persist study instances and prove browser/worker formula parity, performance, and version migration              | Workspace restore and server research outputs use equivalent versioned results | planned |

Exit gate: R5 indicator criteria pass; strategy SDK can depend on the approved registry only.

## R6 Technical Drawings

Objective: deliver original persistent drawing tools with stable semantic coordinates, complete editing, and accessible equivalents.

Entry criteria: R3 coordinate port and R4 workspace revisions verified.

| Task  | Scope                                                                                                                       | Acceptance                                                                   | Status  |
| ----- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------- |
| CF-45 | Implement drawing contracts, scope, schema versions, codecs, style tokens, and limits                                       | Source/timeframe isolation and migration fixtures pass                       | planned |
| CF-46 | Implement geometry, projections, inverse transforms, hit testing, persistent/transient Canvas layers, and render scheduling | Geometry round trips, hit order, clipping, and layer invalidation pass       | planned |
| CF-47 | Implement trend line, ray, horizontal line, and vertical line creation/editing                                              | Pointer and keyboard workflows preserve exact semantic anchors               | planned |
| CF-48 | Implement rectangle, Fibonacci, text, price note, measurement, and eraser                                                   | Tool-specific geometry, text, level, measurement, and deletion fixtures pass | planned |
| CF-49 | Implement selection, handles, body movement, duplication, lock, hide, layer order, style, and scope controls                | Locked and hidden behavior, focus, and inspector synchronization pass        | planned |
| CF-50 | Implement serializable commands, undo/redo, optimistic revisions, and append-only drawing history                           | Command reversibility and conflict handling pass across reloads              | planned |
| CF-51 | Implement durable restore plus validated CandleForge JSON import/export and schema migrations                               | Corrupt, oversized, mixed-scope, old-version, and round-trip fixtures pass   | planned |
| CF-52 | Complete semantic drawing list, keyboard workflow, responsive behavior, performance limits, E2E, and originality review     | Accessibility, performance, persistence, and provenance gates pass           | planned |

Exit gate: R6 drawing criteria pass; strategy and report markers coexist with drawing layers.

## R7 Strategies, Backtests, Reports, And Markers

Objective: deliver immutable strategy analysis and reproducible historical research with transparent records and assumptions.

Entry criteria: R1 snapshots, R5 indicators, worker jobs, and persistence boundaries verified.

| Task  | Scope                                                                                                                          | Acceptance                                                                      | Status  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------- |
| CF-53 | Implement pure strategy SDK, manifests, inputs, result contracts, capabilities, and deterministic context                      | Package-boundary and no-nondeterminism tests pass                               | planned |
| CF-54 | Implement strategy families, immutable versions, source hashes, presets, provenance, compatibility, and validation persistence | Versions cannot mutate; incompatible or unreviewed sources cannot execute       | planned |
| CF-55 | Implement analysis runner, semantic visualizations, strategy configuration, inspector, and chart overlays without fills        | Analysis output is source/version scoped and visibly distinct from backtests    | planned |
| CF-56 | Implement immutable multi-series-capable data snapshots, quality policies, watermarks, and canonical hashes                    | Snapshot reconstruction and retention-lock tests pass                           | planned |
| CF-57 | Implement deterministic event timeline, data availability, seeded context, intent ordering, and no-future-data checks          | Shuffled retrieval and boundary fixtures produce identical timelines            | planned |
| CF-58 | Implement versioned historical order and fill model with next-eligible fill and conservative same-bar policy                   | Market, limit, stop, stop-limit, gap, and ambiguity fixtures pass               | planned |
| CF-59 | Implement long/short accounting, staged/partial exits, sizing, stops, targets, and risk decisions                              | Cash, quantity, realized/unrealized result, and rejection fixtures reconcile    | planned |
| CF-60 | Implement fees, slippage, funding, instrument rounding, asynchronous jobs, progress, cancellation, and idempotency             | Costs are visible and versioned; retries and cancellation remain deterministic  | planned |
| CF-61 | Implement versioned metrics, equity, drawdown, and formula documentation                                                       | Edge and accounting fixtures reconcile exactly                                  | planned |
| CF-62 | Implement report API, run identity, warnings, summary, and strategy visualization resources                                    | Every report exposes complete reproducibility identity                          | planned |
| CF-63 | Implement semantic order, fill, trade, equity, drawdown, and risk report UI                                                    | Tables reconcile to persisted records and remain keyboard accessible            | planned |
| CF-64 | Implement canonical JSON and separate CSV exports                                                                              | Export hashes, schema versions, decimal formats, and record reconciliation pass | planned |
| CF-65 | Implement historical order, fill, entry, partial-exit, final-exit, rejection, and trade chart markers                          | Marker filters, grouping, inspector, and run identity match report records      | planned |
| CF-66 | Prove repeat, cross-process, shuffled-order, Linux/Windows determinism and complete R7 acceptance                              | Identical pinned runs produce equivalent canonical hashes                       | planned |

Exit gate: R7 research criteria pass; R8 may add synchronized series without changing single-series results.

## R8 Multi-Timeframe, Batch, And Portfolio Testing

Objective: add no-lookahead auxiliary timeframes, independent comparison matrices, and deterministic shared-capital portfolio simulation.

Entry criteria: R7 deterministic single-series engine verified.

| Task  | Scope                                                                                                          | Acceptance                                                                               | Status  |
| ----- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------- |
| CF-67 | Add named required-series roles, compatibility, warm-up, primary-event, and missing-data policies to manifests | Invalid, unsupported, mixed-source, and insufficient-history configurations fail visibly | planned |
| CF-68 | Implement multi-timeframe close scheduler and indicator availability                                           | Forming higher-timeframe data is never observable; boundary fixtures pass                | planned |
| CF-69 | Extend snapshots, hashes, quality, and reports across every required role                                      | Every role and derivation is pinned and reproducible                                     | planned |
| CF-70 | Implement independent strategy-symbol-timeframe-parameter batch coordinator                                    | Every cell remains an isolated immutable run regardless of scheduling order              | planned |
| CF-71 | Implement batch progress, cancellation, comparison tables, filters, and exports                                | Comparison records reconcile to cell reports without implying shared capital             | planned |
| CF-72 | Implement synchronized multi-symbol portfolio clock and equal-time event publication                           | Stable keys, not retrieval order, control deterministic event order                      | planned |
| CF-73 | Implement shared cash, reservations, simultaneous fill, capital contention, and allocation policy              | Accounting and tie-break fixtures pass under insufficient capital                        | planned |
| CF-74 | Implement per-symbol and portfolio exposure, position, correlation-group, stale-series, and delisting policies | Risk decisions are deterministic and visible in reports                                  | planned |
| CF-75 | Implement portfolio equity, attribution, reports, exports, performance, and cross-process determinism          | Portfolio totals reconcile to cash and positions at every point                          | planned |

Exit gate: R8 MTF, batch, and portfolio criteria pass independently; alerts may reference approved multi-series strategy signals.

## R9 In-App Alerts And Signed Webhooks

Objective: evaluate durable source-scoped rules and deliver secure, observable, signed webhooks while the browser is closed.

Entry criteria: worker ingestion and relevant indicator/strategy versions verified; owner security design reviewed.

| Task  | Scope                                                                                                                               | Acceptance                                                                     | Status  |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------- |
| CF-76 | Implement versioned price, indicator, strategy, and data-quality condition AST plus evaluation policies                             | Invalid expressions fail; source and version identity are mandatory            | planned |
| CF-77 | Implement rule/event persistence, versioned API, in-app alert center, acknowledgement, filters, and chart links                     | CRUD, revisions, states, history, and semantic evidence pass                   | planned |
| CF-78 | Implement worker evaluation, final-candle default, stale pause, durable watermarks, transitions, reconciliation, and deduplication  | Restart and missed-revision tests neither miss nor duplicate events            | planned |
| CF-79 | Integrate strategy signals, quality evidence, provisional policy, and alert chart markers                                           | Event evidence matches exact versions and source revisions                     | planned |
| CF-80 | Implement endpoint persistence, master-key encryption, one-time secret display, rotation, redaction, and audit events               | Plaintext secrets never persist or reappear in reads, logs, exports, or errors | planned |
| CF-81 | Implement canonical payloads, documented HMAC-SHA256 headers, idempotency keys, delivery jobs, and verification fixtures            | Published fixtures verify exact bytes; retries preserve identity               | planned |
| CF-82 | Implement HTTPS policy, URL normalization, IP/DNS validation, rebinding defense, redirect blocking, TLS, timeout, and size limits   | SSRF and destination bypass suite passes for IPv4 and IPv6                     | planned |
| CF-83 | Implement bounded retry classes/schedule, attempt evidence, UI diagnostics, queue metrics, retention, and terminal failure handling | Delivery lifecycle is idempotent, observable, redacted, and reconcilable       | planned |

Exit gate: R9 alert and webhook criteria pass, including security tests and in-app/delivery reconciliation.

## R10 Self-Hosting And Operations

Objective: provide a supported single-owner deployment, durable recovery, and operational evidence.

Entry criteria: R1-R9 service topology complete; deployment threat model reviewed.

| Task  | Scope                                                                                                                                                                 | Acceptance                                                                                               | Status  |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------- |
| CF-84 | Add container deployment, reverse-proxy/TLS guidance, local first-run setup, owner password/session, CSRF, rate limits, CORS/CSP, secure headers, and least privilege | Fresh local and remote-exposure security fixtures pass; unsafe public unauthenticated binding is blocked | planned |
| CF-85 | Implement retention jobs, partition policy, migration/upgrade flow, encrypted backups, integrity checks, isolated restore drill, and rollback guidance                | A clean restore reproduces durable identities and passes post-restore validation                         | planned |
| CF-86 | Add structured redacted logs, bounded metrics, health/readiness, queue controls, provider/alert diagnostics, and incident runbooks                                    | Operational failure drills are detectable, recoverable, and documented                                   | planned |

Exit gate: R10 deployment, backup, restore, owner security, and operational criteria pass.

## R11 Hardening And Release Evidence

Objective: validate the complete supported product and publish only evidenced capability claims.

Entry criteria: R0-R10 implementation tasks complete with no unresolved critical blocker.

| Task  | Scope                                                                                                                                                                     | Acceptance                                                                                    | Status  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------- |
| CF-87 | Complete Chromium, Firefox, WebKit, keyboard, mobile, 200% zoom, forced-colors, axe, and manual assistive-technology coverage                                             | WCAG 2.2 AA target evidence and documented exceptions are reviewed                            | planned |
| CF-88 | Complete chart, ingestion, API, database, worker, backtest, batch, portfolio, alert, webhook, memory, recovery, and soak performance suites                               | Approved budgets pass on documented reference environments                                    | planned |
| CF-89 | Complete threat review, secret scan, dependency audit, SBOM, license/NOTICE, provider terms, strategy provenance, icon/font provenance, and TradingView-originality audit | No unresolved critical security, licensing, provenance, or copied-material finding remains    | planned |
| CF-90 | Run final traceable release audit, restore drill, clean-install verification, evidence index, capability ledger update, and release decision                              | Every `verified` claim links to current commit and evidence; unsupported claims remain absent | planned |

Exit gate: owner approves the release decision. The word `final` applies only to the audited commit, not future development.

## Change Control

New release or capability requests must be handled in this order:

1. Add or amend capability identity in `FEATURES.md`.
2. Add release/task placement, dependencies, estimate, and status here.
3. Add evidence gates in `ACCEPTANCE.md`.
4. Update affected domain documents and their traceability.
5. Update project and documentation READMEs when structure, commands, or authority changes.
6. Review for conflicts with `PRODUCT.md` and `DESIGN.md`.
7. Stop for owner approval.
8. Begin the named implementation task only after approval.

Historical files under `docs/history/` are never rewritten to reflect new plans.

## OpenCode Task Prompt

```text
Implement CandleForge task CF-XX only: <task title>

Read first:
- README.md
- PRODUCT.md
- DESIGN.md
- docs/README.md
- docs/FEATURES.md
- docs/DELIVERY.md
- docs/ACCEPTANCE.md
- every affected domain document

Constraints:
- Implement only CF-XX and stop before the next task
- Preserve unrelated changes and accepted existing behavior
- Do not add live trading, private exchange APIs, paper accounts, universal Pine execution, or TradingView compatibility
- Keep source identity and deterministic research rules explicit
- Add tests for every behavior change
- Do not claim verification without passing evidence
- Do not commit unless explicitly requested

Before editing:
1. Inspect Git status and relevant implementation/tests
2. Confirm CF-XX entry criteria
3. Update all affected release documents if scope changed
4. Explain planned file changes and risks

Validation:
- Run relevant focused checks
- Run format, lint, typecheck, tests, and build
- Run E2E for user-facing changes
- Run migration/integration/security/performance checks required by CF-XX

Completion report:
- Changed files
- Implemented behavior
- Acceptance evidence and command results
- Remaining risks or blockers
- Documentation/status updates
- Stop after CF-XX
```

## Delivery Traceability

This document is the traceability source for every release and task. `FEATURES.md` maps capabilities to these IDs, domain documents map requirements to these IDs, and `ACCEPTANCE.md` maps these IDs to evidence gates. Any mismatch blocks release status changes.
