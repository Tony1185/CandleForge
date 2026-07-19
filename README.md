# CandleForge

Specification status: authoritative entrypoint  
Implementation status: market-data and static-chart prototype  
Last reviewed: 2026-07-19  
Release authority: [`docs/DELIVERY.md`](docs/DELIVERY.md)

CandleForge is a single-user, self-hosted workstation for exchange-scoped market analysis, interactive charting, technical indicators and drawings, versioned strategy research, deterministic backtesting, reports, alerts, and signed webhook delivery.

The target product covers professional charting workflows without copying TradingView code, assets, icons, visual design, or proprietary interactions. CandleForge does not claim TradingView or Pine Script compatibility.

## Current State

The current Vite prototype provides partial Binance USD-M and OKX swap catalogs, historical and public-stream candles, source-aware reconciliation, candle-quality diagnostics, static SVG candlesticks, basic volume, basic symbol entry, and a fixed watchlist. It does not yet provide the target full-stack architecture or the planned interactive chart, indicators, drawings, strategies, backtests, reports, durable alerts, webhooks, or multi-series testing.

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
- [`docs/evidence/README.md`](docs/evidence/README.md): task and release validation evidence

## Development

Current prototype commands:

```powershell
npm install
npm run dev
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The workspace and service commands will be added by Release R0. Do not infer future commands from architecture documents before their tasks are implemented.

## Delivery Traceability

- Release: R0 Foundation and Governance
- Tasks: CF-00 through CF-05
- Completed tasks: CF-00 documentation consolidation; CF-01 baseline validation and initial Git commit
- Next task: CF-02 workspace migration without behavior change
- Entry gate: authoritative documents reviewed before architecture changes
- Exit evidence: [`docs/DELIVERY.md`](docs/DELIVERY.md) and [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)

Every release updates this entrypoint, `docs/README.md`, `docs/FEATURES.md`, `docs/DELIVERY.md`, `docs/ACCEPTANCE.md`, and each affected domain specification before implementation begins.
