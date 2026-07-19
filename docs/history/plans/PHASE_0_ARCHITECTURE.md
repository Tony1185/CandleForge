# CandleForge Phase 0 Architecture

Status: proposed. This document is planning only and does not approve implementation, dependencies, migrations, external connectivity, or use of the missing strategy source.

## 1. Product Scope

CandleForge is a desktop-first workstation for exchange-scoped charting, indicators, original technical drawings, strategy research, deterministic historical backtesting, reports, alerts, and webhook delivery diagnostics. Initial market scope is Binance USDT-margined perpetuals and OKX USDT-margined swaps for BTC/USDT and ETH/USDT.

The primary workflow is: choose an exchange and supported instrument, inspect explicit-source candles, annotate the chart, configure a versioned strategy, run a reproducible historical backtest, inspect historical research outputs, and manage alerts and delivery evidence.

## 2. Explicit Non-goals

- No live execution, private exchange APIs, exchange credentials, custody, brokerage, or financial advice.
- No paper accounts, balances, positions, orders, sessions, or simulated live execution.
- No copy or social trading.
- No universal Pine interpreter or claim of TradingView compatibility.
- Historical `BacktestOrder`, `BacktestFill`, and `BacktestTrade` are research records only.

## 3. User Workflows

| Workflow          | Success condition                                                                     | Required states                                                             |
| ----------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Market inspection | Chart shows a single explicit source, exchange, market, instrument, and timeframe     | loading, stale, incomplete candle, gap, unsupported timeframe, reconnecting |
| Drawing           | User creates and revises a drawing without candle updates mutating its anchors        | selected, locked, hidden, invalid target, cancelled                         |
| Workspace         | User restores layout, chart state, indicators, and valid scoped drawings exactly once | loading, conflict, migration required, partial restore                      |
| Strategy research | User selects an immutable strategy version and compatible preset                      | compatible, incompatible, insufficient history, limitations shown           |
| Backtest          | User receives a reproducible historical result with inputs and data snapshot identity | queued, running, cancelled, failed, completed, data warning                 |
| Alerting          | User creates a source-scoped rule and can inspect every versioned webhook attempt     | enabled, paused, failed, retrying, delivered                                |

## 4. Proposed Stack

Use a TypeScript pnpm workspace with three deployable processes: `web` for the React workstation, `api` for REST and browser WebSocket fanout, and `worker` for ingestion, aggregation, backtests, alert evaluation, and webhook delivery. Keep pure domain packages independent of infrastructure.

| Dependency / platform                      | Purpose                                                    | Alternatives considered                 | Reason selected                                                                                                                  | Risks                                                                | License            | Architecture support | Custom drawings |
| ------------------------------------------ | ---------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------ | -------------------- | --------------- |
| TypeScript                                 | Shared contracts and deterministic runtime                 | JavaScript, Kotlin                      | Static contracts across UI, API, worker, SDK                                                                                     | Numeric precision discipline remains required                        | Apache-2.0         | Yes                  | N/A             |
| React + Next.js                            | Desktop-first UI and SSR shell                             | Vite SPA, Remix                         | Mature React ecosystem, routing, server rendering without binding strategy code                                                  | Framework churn; do not put domain logic in components               | MIT                | UI only              | Required        |
| Fastify                                    | Explicit REST and browser WebSocket API process            | Next route handlers only, Nest          | Clear server boundary, schema-oriented routes, long-lived socket ownership                                                       | Separate deployment/process                                          | MIT                | Yes                  | Required        |
| PostgreSQL                                 | Durable workspaces, provenance, backtest and alert records | SQLite, ClickHouse only                 | Transactional relational model and JSONB for versioned schemas                                                                   | Candle-scale retention needs partitioning policy                     | PostgreSQL License | Yes                  | Required        |
| Kysely + `pg`                              | Typed SQL and PostgreSQL driver                            | Prisma, Drizzle                         | Explicit SQL and migrations; no ORM domain leakage                                                                               | More SQL ownership                                                   | MIT / MIT          | Yes                  | N/A             |
| pg-boss                                    | PostgreSQL-backed job queue                                | BullMQ + Redis, Temporal                | Avoids a second datastore in initial scope                                                                                       | Throughput limits must be measured                                   | MIT                | Yes                  | N/A             |
| `ws`                                       | Provider and browser WebSocket transport                   | Socket.IO                               | Standard protocol, minimal abstraction                                                                                           | Reconnect and subscription recovery are application responsibilities | MIT                | Yes                  | N/A             |
| Zod                                        | Boundary validation for HTTP, WS, persisted JSON           | TypeBox, Valibot                        | Concise TS schemas shared at boundaries                                                                                          | Avoid turning schemas into business rules                            | MIT                | Yes                  | N/A             |
| Custom Canvas 2D chart engine + `d3-scale` | Candles, volume, scales, coordinate transforms             | Lightweight Charts, ECharts, KLineChart | Original architecture and one coordinate system for candles and drawings; no dependency on a competitor-associated chart library | Rendering, a11y summary, and performance are owned work              | ISC for d3-scale   | Yes                  | Required        |
| `react-resizable-panels`                   | Accessible persistent workstation splits                   | Custom pointer implementation           | Small focused boundary for panel resizing                                                                                        | Verify keyboard and screen-reader behavior before adoption           | MIT                | Yes                  | N/A             |
| TanStack Query                             | Remote cache and cancellation in UI                        | SWR, custom fetch state                 | Request identity and stale-result handling                                                                                       | Must not cache across source identity                                | MIT                | Yes                  | N/A             |
| Vitest                                     | Unit/integration tests                                     | Jest                                    | Fast TypeScript-first runner                                                                                                     | Browser coverage separate                                            | MIT                | Yes                  | N/A             |
| Playwright                                 | End-to-end and accessibility smoke tests                   | Cypress                                 | Cross-browser, keyboard and viewport coverage                                                                                    | Browser binaries in CI                                               | Apache-2.0         | Yes                  | N/A             |

No dependency is approved for installation by this phase. License identifiers must be re-verified at the exact pinned version before approval.

## 5. Repository Structure Proposal

```text
apps/
  web/                 React/Next workstation; no exchange logic
  api/                 Fastify REST and browser WS gateway
  worker/              ingestion, aggregation, backtest, alerts, delivery
packages/
  contracts/           Zod schemas, ids, API/WS payloads
  market-data/         normalized candles, aggregation, quality rules
  exchange-adapters/   public-read-only Binance and OKX adapters
  chart-core/          scales, viewport, candle rendering, hit regions
  drawings/            models, commands, geometry, persistence codecs
  strategy-sdk/        framework-independent interfaces and primitives
  strategy-registry/   immutable version catalog and compatibility checks
  backtesting/         deterministic event loop, fill model, reporting
  alerts/              rule evaluation and versioned webhook dispatch
  persistence/         Kysely repositories and migrations
  ui/                  accessible workstation primitives only
  test-fixtures/       non-secret market and strategy fixtures
docs/
  adr/                 approved architecture decisions
  PHASE_0_ARCHITECTURE.md
```

## 6. Workstation Information Architecture

| Region           |        Starting range | Role                                                           | Reduction behavior                                                                |
| ---------------- | --------------------: | -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Command bar      |               44-52px | identity, source, symbol, timeframe, status, workspace actions | retain source, symbol, timeframe, status; move secondary actions to menu          |
| Drawing rail     |               40-52px | compact original tool buttons                                  | retain pointer, crosshair, essential drawing, selection; overflow remaining tools |
| Instrument panel |             240-300px | watchlists, search, results, data status                       | collapsible drawer                                                                |
| Chart            |       remaining space | dominant candles, volume, overlays, selection                  | first and largest surface                                                         |
| Inspector        |             280-360px | context-specific properties and diagnostics                    | collapsible details drawer                                                        |
| Analysis dock    | resizable/collapsible | tabular strategy, orders/fills/trades, alerts, diagnostics     | collapsed by default below tablet                                                 |

No card grid surrounds the chart. Inspector content uses inline sections and semantic tables. Persistent failures remain next to their affected surface, not only in temporary notifications.

## 7. Drawing-System Architecture

### Coordinate and rendering model

`ChartCoordinate` is semantic, never viewport pixels: `{ timeUtcMs: number, price: DecimalString }`. Each drawing stores immutable scope `{ workspaceId, chartInstanceId, exchange, market, normalizedInstrument, timeframeScope }`, one or more anchors, style, visibility, lock, layer, timestamps, and `schemaVersion`.

`chart-core` owns `timeToX`, `priceToY`, inverse transforms, visible range, and device-pixel-ratio canvas sizing. `drawings` owns geometry, hit testing, handles, commands, and codecs. The canvas renderer receives a read-only projection of visible drawings after filtering by scope. Candle updates change viewport transforms only; they never mutate anchor data.

Use a stacked rendering model: base candle canvas, drawing canvas, transient interaction canvas, and HTML accessibility/inspector layer. Redraw only affected layers. Spatially index visible drawing bounding boxes per chart and rebuild on viewport, drawing, or style changes. Start with Canvas 2D and cap active visible drawings with a documented performance test; evaluate WebGL only after measurement.

### Scope and cross-timeframe rules

- Exchange, market, and normalized instrument must exactly match. No unrelated display fallback.
- `timeframeScope: "all"` displays across timeframes using the same UTC anchors.
- `timeframeScope: "exact"` displays only on its saved timeframe.
- `timeframeScope: "higher-or-equal"` may display only when target duration is greater than or equal to the saved duration.
- A drawing remains anchored to UTC instant and numeric price. It never snaps to a new candle during timeframe changes.
- A missing anchor timestamp remains visible at its time coordinate when in range; a quality warning identifies unavailable underlying data.

### Selection, input, and commands

Tools form a finite interaction state: idle, creating, selecting, dragging-anchor, dragging-body, resizing, editing-text, measuring, cancelled. Pointer capture is released on complete, cancel, blur, and unmount. Escape cancels an in-progress creation; Delete removes selected unlocked drawings after an accessible confirmation policy; locked drawings ignore destructive commands. Magnet modes snap only at interaction time to the active series' validated OHLC values or configured price increment.

Every mutation is a serializable command with `do`, `undo`, affected IDs, prior revision, and payload. Per-workspace undo/redo stacks contain only locally committed drawing commands. Persist a `DrawingRevision` for every committed change. Import validates schema, scope, limits, and IDs; export includes schema and source identity.

### Tool Capability Matrix

| Tool                  | Anchors                 | Main operations                              | Scope notes               | Accessibility summary              |
| --------------------- | ----------------------- | -------------------------------------------- | ------------------------- | ---------------------------------- |
| Pointer/select        | none                    | select, move, resize, duplicate, layer, lock | all matching drawings     | selected-object text summary       |
| Crosshair             | cursor time/price only  | inspect, snap                                | non-persistent            | announces focused value on request |
| Trend line            | 2                       | move endpoints/body, extend option           | all/exact/higher-or-equal | endpoint values in inspector       |
| Ray                   | 2                       | origin and direction                         | same as trend line        | direction and origin summary       |
| Horizontal line       | 1 price                 | move, label                                  | all/exact/higher-or-equal | price and scope summary            |
| Vertical line         | 1 time                  | move, label                                  | all/exact/higher-or-equal | UTC time and scope summary         |
| Rectangle             | 2 corners               | move, resize, fill/border                    | exact default             | time and price bounds summary      |
| Fibonacci retracement | 2                       | move, resize, level style                    | exact default             | start/end and configured levels    |
| Text annotation       | 1 + text                | move, edit, style                            | exact default             | text is semantic content           |
| Price note            | 1 + text                | move, edit                                   | all/exact/higher-or-equal | price and text summary             |
| Measurement           | 2 transient/persistable | move endpoints, copy values                  | exact default             | time, price, percent, bars summary |
| Eraser                | target                  | delete selection/target                      | matching scope only       | confirms target and action         |

### Drawing persistence and tests

`Drawing` is current state; `DrawingRevision` stores append-only revisions with actor, command, source version, and timestamp. Migrations are pure codecs from `schemaVersion n` to `n+1`, run on read and tested against frozen fixtures. Test geometry, inverse transforms, hit order, lock/hide behavior, command reversibility, restoration idempotency, source isolation, timeframe rules, and live-candle non-mutation. Playwright tests keyboard tool selection, Escape, focus, and viewport reduction.

## 8. Exchange and Timeframe Capability

### Evidence status

Official documentation URLs were requested during Phase 0 but could not be retrieved by the available fetcher. No external provider response was used. Therefore every current provider-specific capability below is `Pending verification`; it is not advertised as implemented or native.

Sources to verify before Phase 2 adapter work:

- Binance USD-M REST klines: `https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Kline-Candlestick-Data`
- Binance USD-M kline stream: `https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams/Kline-Candlestick-Streams`
- Binance USD-M exchange information: `https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Exchange-Information`
- OKX market-data candlesticks: `https://www.okx.com/docs-v5/en/#rest-api-market-data-get-candlesticks`
- OKX public candlestick channel: `https://www.okx.com/docs-v5/en/#websocket-api-public-channel-candlesticks-channel`

| Exchange / market               | BTC and ETH native IDs                    | Public REST candles | Public live candles | Status               |
| ------------------------------- | ----------------------------------------- | ------------------- | ------------------- | -------------------- |
| Binance USD-M perpetual/futures | must be fetched from exchange information | proposed            | proposed            | Pending verification |
| OKX USDT swap                   | must be fetched from public instruments   | proposed            | proposed            | Pending verification |

| Requested timeframe                                           | Binance USD-M        | OKX swaps            | Phase 2 policy                                                                               |
| ------------------------------------------------------------- | -------------------- | -------------------- | -------------------------------------------------------------------------------------------- |
| 1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 6h, 8h, 12h, 1d, 3d, 1w, 1M | Pending verification | Pending verification | Do not expose until adapter fixture and official-doc review prove native or aggregation path |

After verification, classify each cell `Native`, `Locally aggregated`, `Unsupported`, or `Pending verification`. Aggregation is permitted only from complete lower-timeframe candles of the same exchange, market, instrument, and data source. Weekly and monthly local boundaries must use UTC calendar boundaries; native provider bars retain provider close-time semantics but normalize timestamps to UTC.

## 9. Market-data Architecture

### Normalized contracts

```ts
type Exchange = 'binance' | 'okx';
type Market = 'usdt_perpetual' | 'usdt_swap';
type Timeframe = {
  code: string;
  durationMs: number;
  support: 'native' | 'locally_aggregated' | 'unsupported' | 'pending_verification';
};
type Instrument = {
  exchange: Exchange;
  market: Market;
  base: 'BTC' | 'ETH';
  quote: 'USDT';
  settlement: 'USDT';
  contractType: 'perpetual' | 'swap';
  nativeId: string;
  normalizedId: string;
  pricePrecision: number;
  quantityPrecision: number;
  tickSize: string;
  quantityStep: string;
  minimumQuantity: string;
  contractValue: string;
  active: boolean;
};
type Candle = {
  exchange: Exchange;
  market: Market;
  normalizedInstrument: string;
  timeframe: string;
  dataSourceId: string;
  openTimeUtcMs: number;
  closeTimeUtcMs: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  quoteVolume?: string;
  tradeCount?: number;
  isComplete: boolean;
  receivedAtUtcMs: number;
};
```

`DataSource`, `DataSnapshot`, `DataQualityIssue`, `HistoricalCandleProvider`, `LiveCandleProvider`, `TimeframeNormalizer`, `CandleAggregator`, and `DataQualityMonitor` belong in `market-data`. Every cache key begins with `exchange:market:normalizedInstrument:timeframe:dataSourceId`.

### Ingestion and quality rules

- Historical fetches page by UTC open-time cursor, deduplicate by full source key and `openTimeUtcMs`, preserve raw provider cursor evidence, and stop on non-advancing pages.
- Apply rate-limit budgets per provider endpoint. Honor documented retry hints after verification; exponential backoff with jitter only for retryable transport/server failures.
- Live subscriptions are keyed by the same source identity. Reconnect with bounded exponential backoff; re-subscribe desired topics; reconcile the trailing configurable window via REST before marking healthy.
- Reject out-of-order final candles, retain revision evidence for in-progress candles, and never feed incomplete candles into historical backtests.
- Detect expected-open-time gaps, duplicate conflicting bars, invalid OHLC, timestamp misalignment, stale stream, and REST/WS discrepancies as `DataQualityIssue` records.
- Cancel superseded UI requests with `AbortSignal`; response consumers verify a request identity before committing to state.
- Use `bigint` for UTC milliseconds where necessary and decimal strings/decimal arithmetic for price and quantity. Do not use binary float for persisted or evaluated prices.

## 10. Strategy SDK and Registry

`packages/strategy-sdk` is pure TypeScript and has no imports from React, web framework, persistence, network, sockets, exchanges, or chart rendering.

```ts
interface StrategyDefinition {
  metadata: StrategyMetadata;
  manifest: StrategyManifest;
  evaluate(context: StrategyContext, state: StrategyState): StrategyResult;
}
interface StrategyManifest {
  familyId: string;
  implementationId: string;
  sourceVersion: string;
  capabilities: StrategyCompatibilityManifest;
  inputs: StrategyInputDefinition[];
  limitations: string[];
}
interface StrategyResult {
  state: StrategyState;
  signals: StrategySignal[];
  orderIntents: StrategyOrderIntent[];
  riskDecisions: StrategyRiskDecision[];
  alerts: StrategyAlert[];
  visualizations: StrategyVisualization[];
}
```

`StrategyContext` receives normalized complete candles, indicator primitives, UTC clock, deterministic seed, strategy inputs, and prior state. `StrategyOrderIntent` is only a historical backtest intent; it has no exchange submission capability.

Registry proposal:

- `StrategyFamily` is stable identity; `StrategyVersion` is immutable implementation + manifest + source hash.
- `StrategyAlias` resolves legacy names to a specific immutable version, never mutable behavior.
- `StrategyPreset` pins version, source scope, inputs, and compatibility constraints.
- `StrategyLicense`, `StrategySourceArtifact`, `StrategyCompatibility`, `StrategyFixtureSet`, and `StrategyValidationRun` provide provenance and evidence.
- `StrategyMigration` is explicit and version-pair scoped; presets do not silently migrate.
- Compatibility checks cover instrument, timeframe, required history, required data fields, runtime version, and limitations.

### First strategy status

`BTC H4 OP v22 WH+ LIVE.txt` was not present in the repository search. Phase 6 strategy port is blocked. Do not invent it. If supplied later, record source location, access classification, SHA-256 hash, owner/provenance, license, readability, parser/static-analysis output, compatible semantics, unsupported semantics, and golden fixture plan before implementation. Provisional identity only: family `op-whplus`; display name `OP WH+ Strategy`; source `22.0.0`; implementation `op-whplus@22.0.0`; preset `BTC-USDT 4H`; aliases `v2.9`, `v20`, `BTC_H4_v28`.

## 11. Backtesting Architecture

A `BacktestRun` pins strategy version, runtime version, normalized source identity, candle snapshot hash, UTC range, complete-candle policy, input values, execution assumptions, and report schema version. The worker performs a deterministic event loop over sorted complete candles. It emits historical order intents, applies an explicit fill model, records `BacktestOrder`, `BacktestFill`, `BacktestTrade`, `EquityPoint`, `DrawdownPoint`, and metrics, then persists immutable results.

Fill assumptions, fees, slippage, funding policy, intrabar assumptions, and unsupported-data warnings are versioned inputs, never hidden defaults. Re-run with identical pinned inputs must produce an equivalent result hash. No backtest API may be called `placeOrder`, `position`, or `paperTrade`.

## 12. Alerts and Webhooks

`AlertRule` pins exchange/market/instrument/timeframe, strategy version or indicator definition, condition, evaluation policy, and payload schema version. It evaluates only its own source identity. `AlertEvent` captures evidence and snapshot references. `WebhookEndpoint` stores endpoint metadata and encrypted secret material only if later explicitly approved; Phase 0 does not authorize endpoint implementation. `WebhookDelivery` records versioned payload hash, attempts, response class, timestamps, and failure reason without retaining unnecessary response bodies or secrets.

Use signed payloads, idempotency keys, SSRF defenses, DNS/IP allow/deny policy, bounded retries, delivery timeout, redacted logs, and a visible persistent failure state. Alert evaluation must distinguish incomplete/stale data and may pause rather than silently evaluate unreliable candles.

## 13. Domain Model

| Area        | Entities                                                                                                                                                                                    | Key integrity rule                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Market data | Exchange, Instrument, Timeframe, DataSource, DataSnapshot, DataIngestionRun, DataQualityIssue                                                                                               | all records carry source identity and UTC timestamps          |
| Workspace   | Workspace, WorkspaceLayout, Watchlist, WatchlistItem, ChartInstance, IndicatorInstance, PanelState                                                                                          | chart state references explicit exchange/instrument/timeframe |
| Drawings    | Drawing, DrawingPoint, DrawingStyle, DrawingLayer, DrawingGroup, DrawingRevision                                                                                                            | semantic coordinates and full scope, append-only revisions    |
| Strategies  | StrategyFamily, StrategyVersion, StrategySourceArtifact, StrategyAlias, StrategyLicense, StrategyCompatibility, StrategyPreset, StrategyInstance, StrategyValidationRun, StrategyFixtureSet | immutable version/source hash and limitations                 |
| Backtesting | BacktestRun, BacktestInput, BacktestMetric, BacktestOrder, BacktestFill, BacktestTrade, EquityPoint, DrawdownPoint                                                                          | historical-only provenance pinned to snapshot                 |
| Alerts      | AlertRule, AlertEvent, WebhookEndpoint, WebhookDelivery                                                                                                                                     | source scoped, versioned payload evidence                     |
| Governance  | AuditEvent, RuntimeVersion                                                                                                                                                                  | actor/action/object/time/source evidence                      |

## 14. REST and WebSocket Contracts

REST resources are versioned under `/v1`; all requests and responses use validated schemas. Representative routes: `GET /v1/instruments`, `GET /v1/candles`, `GET/PUT /v1/workspaces/:id`, `POST /v1/backtests`, `GET /v1/backtests/:id`, `POST /v1/alerts`, and `GET /v1/alerts/:id/deliveries`. Backtest creation rejects incomplete history, unsupported source/timeframe, incompatible strategy, and unpinned versions.

Browser WebSocket messages use `{ version, type, requestId?, payload }`. Initial topics: `candle.update`, `data.quality`, `backtest.progress`, `alert.delivery`, and `workspace.presence` only if collaboration is separately approved. Subscription keys require exchange, market, normalized instrument, timeframe, and dataSourceId. Server messages include sequence number and UTC emitted time; clients resubscribe after reconnect and fetch REST reconciliation when sequence gaps occur.

## 15. Security, Licensing, and Provenance

- Public market-data adapters use only approved read-only endpoints. No secret, private API, authenticated exchange action, or order path exists.
- Separate browser, API, worker, and database credentials with least privilege. Encrypt approved webhook secrets at rest and redact them from events.
- Validate all imports, URL destinations, request sizes, rate limits, and output encodings. Audit access to workspace/export/alert objects.
- Maintain a dependency SBOM and license review at pin time. Confirm licenses before adoption; do not copy exchange, chart-vendor, or TradingView assets/source.
- Strategy sources require provenance, license, hash, compatibility review, static analysis, independently authored implementation, fixtures, limitations, and immutable version record.

## 16. Accessibility, Responsive Behavior, Tokens, and Component Hierarchy

Target WCAG 2.2 AA: keyboard drawing tools and shortcuts, visible focus, accessible names/tooltips, logical focus order, associated labels, semantic tables, non-color market and data status, status/error announcements, and selected-drawing summaries. Canvas requires a companion textual summary and inspector controls; it is not the sole path to critical drawing information.

Desktop preserves the full spatial model. Tablet collapses inspector and watchlist independently. Mobile retains chart, source, timeframe, status, and essential drawing selection while secondary panels become explicit drawers; it does not scale desktop tables or rails into an unusable narrow layout.

Use existing OKLCH tokens in `DESIGN.md`: graphite backgrounds/surfaces, off-white ink, cool muted text, copper accent, blue informational action, green positive, red negative/destructive, amber warning. Maintain one-pixel separators, compact type, tabular numerals, restrained radii, minimal shadows, and no gradients/glow/glass.

Proposed hierarchy: `WorkstationShell > CommandBar + DrawingRail + InstrumentPanel + ChartWorkspace(ChartCanvas, DrawingOverlay, ChartA11ySummary) + Inspector + AnalysisDock`. Business rules remain in domain packages, not components.

## 17. System Diagrams

```mermaid
flowchart LR
  UI[Web workstation] --> API[API: REST and browser WS]
  API --> DB[(PostgreSQL)]
  API --> Q[Postgres job queue]
  Q --> W[Worker]
  W --> DB
  W --> B[Binance public read-only adapter]
  W --> O[OKX public read-only adapter]
  W --> WH[Webhook delivery]
  SDK[Strategy SDK] --> W
  D[Drawings domain] --> UI
```

```mermaid
flowchart LR
  R[Historical REST page] --> N[Normalize and validate]
  S[Public WS update] --> N
  N --> Q[Quality monitor]
  Q --> C[(Candle snapshot store)]
  C --> A[Aggregator: same source only]
  A --> C
  C --> F[REST/WS reconciliation]
  F --> UI[Source-scoped chart update]
```

```mermaid
flowchart LR
  I[Pointer or keyboard action] --> T[Tool interaction state]
  T --> G[Drawing geometry and hit test]
  G --> C[Serializable command]
  C --> U[Undo/redo stack]
  C --> R[Drawing revision]
  R --> P[Persisted scoped drawing]
  P --> X[Viewport projection]
  X --> L[Drawing canvas and inspector summary]
```

```mermaid
flowchart LR
  V[Immutable strategy version] --> K[Compatibility check]
  K --> S[Complete candle snapshot]
  S --> E[Deterministic evaluator]
  E --> I[Historical order intents]
  I --> F[Versioned fill model]
  F --> R[Backtest records and report]
  R --> A[Alert evaluation with source scope]
```

## 18. Risk Register

| Risk                                     | Impact                                   | Mitigation                                              | Status  |
| ---------------------------------------- | ---------------------------------------- | ------------------------------------------------------- | ------- |
| Provider interval/limit semantics change | incorrect candles or support claims      | official-doc review, adapter fixtures, capability flags | open    |
| REST/WS disagreement                     | stale or incorrect chart/backtest inputs | reconciliation and quality issues                       | open    |
| Custom drawing complexity                | interaction/performance defects          | phased tools, geometry tests, performance budget        | open    |
| Canvas accessibility gap                 | inaccessible analytical state            | inspector and textual summaries, keyboard path          | open    |
| Numeric float drift                      | invalid strategy/backtest results        | decimal strings and deterministic arithmetic            | open    |
| Missing OP WH+ source                    | Phase 6 blocked                          | obtain provenance-approved artifact                     | blocked |
| Webhook SSRF/secrets                     | security exposure                        | endpoint policy, encryption approval, redaction         | open    |
| License/source provenance                | legal/reputational exposure              | SBOM and review gate                                    | open    |

## 19. Architecture Decisions Requiring Approval

1. pnpm TypeScript workspace with separate web, API, and worker processes.
2. PostgreSQL plus Kysely and pg-boss; no Redis in initial scope.
3. Custom Canvas 2D chart and drawing renderer using `d3-scale`, not a third-party chart platform.
4. Fastify owns browser WebSocket gateway; provider sockets run only in worker adapters.
5. Decimal arithmetic library selection and exact numeric serialization rules.
6. Drawing schema, cross-timeframe policy, revision retention, and export format.
7. Backtest fill/slippage/fee/funding and intrabar policy.
8. Webhook endpoint storage and encryption approach.
9. Retention, partitioning, and snapshot policy for candles and reports.

## 20. Phase 1-12 Work Breakdown and Acceptance Criteria

| Phase | Scope                                            | Acceptance criteria                                                                           |
| ----- | ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| 1     | Workspace foundation and contracts               | workspace builds; source identity contracts tested; no market connectivity                    |
| 2     | Instrument catalog and public read-only adapters | official-doc-reviewed capability matrix; fixture-backed parsing; no private endpoints         |
| 3     | Historical candles and quality                   | pagination, dedupe, UTC alignment, gaps, incomplete-candle tests                              |
| 4     | Live candles and reconciliation                  | reconnect, resubscribe, trailing REST reconciliation, stale status tests                      |
| 5     | Chart core and workstation shell                 | chart-dominant layout, volume/scales, responsive reduction, keyboard/a11y smoke tests         |
| 6     | Drawing system                                   | scoped semantic persistence, tools, undo/redo, restore/timeframe tests                        |
| 7     | Strategy SDK and registry                        | pure SDK, immutable manifests/fixtures/compatibility tests; OP WH+ only after artifact review |
| 8     | Deterministic backtesting                        | pinned snapshot/version inputs, reproducible output, historical-only terminology              |
| 9     | Reports and analysis dock                        | semantic tables for orders/fills/trades/equity/drawdown and quality warnings                  |
| 10    | Alerts and webhooks                              | source-scoped evaluation, versioned payloads, delivery evidence, SSRF/security tests          |
| 11    | Hardening and governance                         | audit events, provenance/license records, retention, authorization review                     |
| 12    | End-to-end validation                            | cross-browser, accessibility, load/performance, recovery, and operational runbooks            |

## 21. Questions Blocking Phase 1

1. Approve or amend the nine architecture decisions above, especially separate API/worker processes and the custom Canvas chart path.
2. Approve the initial authentication and authorization boundary for personal workspaces; no identity model was specified.
3. Choose persistence ownership and deployment environment before database design. PostgreSQL is proposed, not provisioned.
4. Define retention targets for raw/final candles, snapshots, backtest reports, drawing revisions, and webhook delivery evidence.
5. Supply `BTC H4 OP v22 WH+ LIVE.txt` with provenance and license authorization before Phase 6 strategy work.
6. Confirm whether importing/exporting drawings means CandleForge JSON only in initial scope; external-platform formats are not proposed.
