# Architecture

Specification status: authoritative target  
Implementation status: technology ADR and dependency approval baseline established; client-only Vite prototype retained  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Decisions

- Use a TypeScript npm workspace to minimize migration from the current npm project.
- Use React with Vite for the web workstation. Server rendering is not required.
- Use Fastify for versioned REST and browser WebSocket APIs.
- Use PostgreSQL, Kysely, and `pg-boss` for persistence and jobs.
- Use a dedicated worker for provider connectivity, ingestion, backtests, alerts, and webhook delivery.
- Use modular ECharts Canvas rendering behind a CandleForge-owned adapter.
- Use a reviewed decimal library and canonical decimal strings for authoritative arithmetic.
- Deploy as a single-user self-hosted system initially.
- Do not add Redis until measured fanout or queue requirements justify it.

Pinned versions and licenses remain R0 acceptance gates. A failed ECharts proof returns the chart workstream to a custom Canvas decision without leaking ECharts types into domain contracts.

Exact approved versions, licenses, alternatives, risks, and fallback gates are maintained in [`adr/README.md`](adr/README.md). A pin is not an installation claim before its named delivery task.

## Runtime Topology

```text
Browser
  React + Vite workstation
        |
        | HTTPS REST + browser WebSocket
        v
Fastify API
  schemas, owner authorization, queries, WS fanout
        |
        +---------------------+
        |                     |
        v                     v
PostgreSQL                pg-boss jobs
        ^                     |
        |                     v
        +------------------ Worker
                            ingestion
                            provider streams
                            aggregation
                            snapshots
                            backtests
                            alerts
                            webhooks
                                 |
                          Binance and OKX
                          public APIs only
```

The browser never receives provider credentials and, after R2 cutover, never connects directly to provider URLs. The API does not run provider sockets or CPU-heavy backtests. Worker roles may be split into separate processes so research jobs cannot starve ingestion and alert evaluation.

## Repository Shape

```text
apps/
  web/
  api/
  worker/
packages/
  contracts/
  market-data/
  exchange-adapters/
  persistence/
  chart-core/
  drawings/
  indicators/
  strategy-sdk/
  strategy-registry/
  backtesting/
  reporting/
  alerts/
  ui/
  test-fixtures/
migrations/
tests/
  integration/
  e2e/
  performance/
  accessibility/
docs/
```

Do not add Nx or Turborepo initially. npm workspaces and TypeScript project references are sufficient.

CF-02 establishes only `apps/web` and `packages/market-data`, preserving the current Vite behavior. The remaining apps and packages are later-release targets and must not be scaffolded prematurely.

## Dependency Rules

- `contracts` imports no application, persistence, provider, UI, or framework code.
- `market-data`, `indicators`, `drawings`, `strategy-sdk`, and `backtesting` remain framework-independent.
- Exchange adapters depend on contracts and market-data, never chart or UI code.
- Web code does not import server-only transport, persistence, or worker modules.
- API code validates all external and persisted boundaries but does not calculate indicators or execute strategies.
- Worker code owns provider sockets and authoritative research execution.
- Only the ECharts renderer adapter imports ECharts. ECharts option types never become persisted or domain state.
- Strategies cannot import React, Fastify, persistence, network, clocks, or nondeterministic random sources.

## Shared Contracts

Boundary payloads use versioned Zod schemas. Domain code uses TypeScript types produced or mirrored from those schemas.

CF-03 establishes `packages/contracts` and a compatibility bridge for the existing flat prototype candle shape. V1 schemas cover identity, decimal strings, timeframes, candles, quality issues, workspace revisions, jobs, and API or WebSocket envelopes. CF-06 establishes `CandleV2` with stable instrument IDs, source versions, revision/finality fields, and an explicit compatibility projection. Provider-wire schemas, persistence models, API routes, worker jobs, and workspace runtime behavior remain later tasks.

Core identities include:

```ts
type SeriesIdentity = {
  exchange: 'binance' | 'okx';
  market: 'usdt_perpetual' | 'usdt_swap';
  instrumentId: string;
  timeframe: string;
  dataSourceId: string;
  dataSourceVersion: string;
  derivation?: {
    kind: 'native' | 'aggregate';
    sourceTimeframe?: string;
    boundaryPolicyVersion?: string;
  };
};
```

Display symbols are never database identity. Every cache, subscription, snapshot, indicator instance, drawing, strategy analysis, alert, and backtest references explicit scope.

## Persistence

Main table groups:

- Market data: instruments, source revisions, series, candle revisions, current candles, quality issues, ingestion watermarks, provider events, snapshots
- Workspace: workspaces, revisions, watchlists, items, chart instances, indicators, drawings, panel state
- Research: strategy families, versions, presets, validation runs, backtest runs, inputs, orders, fills, trades, metrics, equity, drawdown, visualizations, report artifacts
- Alerts: rules, revisions, evaluation watermarks, events, endpoints, delivery attempts
- Governance: runtime versions and audit events

All mutable resources use revision or optimistic-concurrency fields. Snapshot-referenced candle revisions cannot be deleted. Retention and partitioning are configured and tested before production use.

## API Boundary

Representative REST resources:

```text
GET  /v1/market-capabilities
GET  /v1/instruments
GET  /v1/candles
GET  /v1/data-quality
GET  /v1/workspaces
POST /v1/workspaces
PUT  /v1/workspaces/:id
GET  /v1/indicators
GET  /v1/strategies
POST /v1/strategy-analyses
POST /v1/backtests
GET  /v1/backtests/:id/report
POST /v1/backtests/:id/cancel
GET  /v1/alerts
POST /v1/alerts
GET  /v1/webhook-endpoints/:id/deliveries
```

Backtest creation returns `202`, requires an idempotency key, pins immutable inputs, and rejects unsupported or unpinned requests. Workspace updates require an expected revision and return `409` on conflict.

The browser WebSocket uses versioned envelopes with sequence and emitted time. Topics include candle revisions, source health, quality issues, backtest progress, alert events, and webhook delivery state. Sequence gaps are repaired through REST rather than trusted silently.

## Worker Model

Worker roles:

```text
WORKER_ROLES=ingestion,alerts,delivery
WORKER_ROLES=backtests,reports
```

Initially, PostgreSQL `LISTEN/NOTIFY` is a wake-up signal, not the source of truth. The worker commits a revision, emits identity and watermark, the API reads committed state, and clients reconcile missed revisions through REST.

Jobs are idempotent, bounded, observable, cancellable where applicable, and safe to retry. Provider ownership uses database coordination so multiple worker instances do not duplicate subscriptions.

## Migration

1. Preserve current parser and quality fixtures.
2. Create workspace and typed contracts without changing runtime behavior.
3. Port current market-data modules incrementally.
4. Add PostgreSQL repositories and worker ingestion using fixtures first.
5. Add API market-data reads and browser WebSocket fanout.
6. Run browser-provider and API modes separately behind a temporary flag.
7. Migrate the UI to React while retaining the legacy SVG chart.
8. Introduce ECharts behind a renderer port and remove SVG after acceptance.
9. Remove direct browser-provider connectivity after API/worker soak.
10. Add persistent product capabilities in release order.

History and stream modes switch together. Browser and API candles must never be merged in one chart state.

## Security Boundaries

- Public provider endpoints only
- Owner authentication before remote exposure
- TLS at the deployment edge
- No exchange credentials or private trading routes
- Encrypted webhook secrets and redacted diagnostics
- Strict destination policy and SSRF defenses
- Validated imports, exports, payload sizes, and schema versions
- Dependency SBOM and license evidence
- Audit events for configuration and durable research mutations

## Delivery Traceability

- R0 / CF-02: npm workspace, project references, `apps/web`, and `packages/market-data`
- R0 / CF-03: versioned contracts and current market-data compatibility bridge
- R0 / CF-04: technology ADRs, version pins, licenses, and fallback gates
- R0 / CF-05: CI
- R1 / CF-06-CF-17: market-data persistence, worker, API, and fanout
- R2 / CF-18-CF-23: React migration and provider cutover
- R3 / CF-24: ECharts proof and adapter decision gate
- R7-R9: backtest and alert worker workloads
- R10 / CF-84-CF-86: owner security, operations, backup, and recovery
- R11 / CF-87-CF-90: system validation and release evidence

Architecture changes require an ADR and updates to `README.md`, `docs/README.md`, `FEATURES.md`, `DELIVERY.md`, `ACCEPTANCE.md`, and every affected domain specification before implementation.
