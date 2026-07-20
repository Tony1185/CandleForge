# CandleForge

Specification status: authoritative entrypoint  
Implementation status: npm workspace prototype with verified CF-06 CandleV2 contract migration  
Last reviewed: 2026-07-19  
Release authority: [`docs/DELIVERY.md`](docs/DELIVERY.md)

CandleForge is a single-user, self-hosted workstation for exchange-scoped market analysis, interactive charting, technical indicators and drawings, versioned strategy research, deterministic backtesting, reports, alerts, and signed webhook delivery.

The target product covers professional charting workflows without copying TradingView code, assets, icons, visual design, or proprietary interactions. CandleForge does not claim TradingView or Pine Script compatibility.

## Current State

The current npm workspace preserves the Vite prototype: partial Binance USD-M and OKX swap catalogs, historical and public-stream candles, source-aware reconciliation, candle-quality diagnostics, static SVG candlesticks, basic volume, basic symbol entry, and a fixed watchlist. Shared V1 contracts validate the existing flat candle boundary through a compatibility bridge while CF-06 introduces its V2 migration contract. The product does not yet provide the target full-stack architecture or the planned interactive chart, indicators, drawings, strategies, backtests, reports, durable alerts, webhooks, or multi-series testing.

Use [`docs/FEATURES.md`](docs/FEATURES.md) for the evidence-based capability status. Planning documents never count as implementation evidence.

## Target Stack

- React and Vite web workstation
- Fastify REST and browser WebSocket API
- PostgreSQL persistence through Kysely
- `pg-boss` background jobs
- Dedicated worker for ingestion, backtests, alerts, and webhook delivery
- ECharts Canvas rendering behind a CandleForge-owned adapter
- Shared TypeScript contracts with Zod boundary validation
- Deterministic decimal arithmetic for market and research calculations

Exact target versions, licenses, alternatives, risks, and fallback gates are maintained in [`docs/adr/README.md`](docs/adr/README.md). A documented pin does not mean the dependency is installed before its named delivery task.

## Non-goals

- Live order execution or private exchange APIs
- Exchange credentials, custody, brokerage, or account balances
- Paper accounts or simulated live trading
- Universal Pine Script execution
- TradingView compatibility or visual imitation
- Multi-user collaboration in the initial self-hosted release

## Documentation

- [`PRODUCT.md`](PRODUCT.md): product scope and principles
- [`DESIGN.md`](DESIGN.md): visual and interaction system
- [`docs/README.md`](docs/README.md): authoritative documentation index
- [`docs/FEATURES.md`](docs/FEATURES.md): capability status
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): accepted target architecture
- [`docs/DELIVERY.md`](docs/DELIVERY.md): complete OpenCode release plan
- [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md): release gates
- [`docs/adr/README.md`](docs/adr/README.md): approved technology decisions and dependency pins
- [`docs/evidence/README.md`](docs/evidence/README.md): task and release validation evidence

## Development

Root workspace commands:

```powershell
npm install
npm run dev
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

`npm run ci` runs the complete local CI sequence. CI details and remote required-check setup are maintained in [`docs/CI.md`](docs/CI.md). Service commands remain unimplemented until their named delivery tasks.

## Workspace Layout

```text
apps/web/                 Vite workstation shell
packages/contracts/       versioned Zod boundary contracts and compatibility bridges
packages/market-data/     framework-independent provider and candle modules
tests/                    root unit and Playwright suites
```

TypeScript project references validate each workspace. Declaration-only typecheck output is written to ignored `.tsbuild/`; the production bundle remains in ignored `dist/` for root preview and Playwright.

## Delivery Traceability

- Release: R1 Durable Multi-Exchange Market Data
- Completed task: CF-06 versioned candle and stable-instrument contracts
- Completed tasks: CF-00 documentation consolidation; CF-01 baseline validation and initial Git commit; CF-02 workspace migration without behavior change; CF-03 shared versioned contracts; CF-04 technology ADRs and dependency approval; CF-05 CI validation and required-check enforcement
- Next task: CF-07 timeframe definitions and capability evidence
- Entry gate: authoritative documents reviewed before architecture changes
- Exit evidence: [`docs/DELIVERY.md`](docs/DELIVERY.md) and [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)

Every release updates this entrypoint, `docs/README.md`, `docs/FEATURES.md`, `docs/DELIVERY.md`, `docs/ACCEPTANCE.md`, and each affected domain specification before implementation begins.
