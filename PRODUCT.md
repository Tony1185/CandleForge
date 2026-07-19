# Product

Specification status: authoritative  
Implementation status: target scope; see [`docs/FEATURES.md`](docs/FEATURES.md)  
Last reviewed: 2026-07-19  
Release authority: [`docs/DELIVERY.md`](docs/DELIVERY.md)

## Users

CandleForge serves technically experienced individual traders, strategy researchers, and quantitative developers. The initial deployment has one owner and no public registration or collaborative tenancy.

The primary workflow is desktop-first chart investigation and historical strategy research. Mobile provides reduced inspection, alert review, and diagnostics rather than compressing the complete workstation into a narrow viewport.

## Purpose

CandleForge is a precise multi-market charting, technical-analysis, strategy-research, backtesting, reporting, and alerting workstation. It begins with Binance USD-M perpetuals and OKX USDT swaps while keeping exchange, market, instrument, timeframe, derivation, and data-source identity explicit.

The product provides:

- Interactive candlestick charts and source-aware volume
- Ranked symbol discovery and persistent watchlists
- Persistent workspaces and chart state
- Versioned indicators and configurable studies
- Original technical drawings with semantic UTC and price anchors
- Immutable strategy versions and analytical overlays
- Historical orders, fills, trades, equity, drawdown, and reproducible reports
- Single-series and multi-timeframe backtests
- Independent multi-symbol batch testing
- Shared-capital multi-symbol portfolio testing
- In-app price, indicator, strategy, and data-quality alerts
- Secure signed webhook delivery with retry and delivery evidence

## Product Boundaries

CandleForge excludes:

- Live order execution, private exchange APIs, exchange credentials, custody, or brokerage
- Connected exchange accounts, balances, live positions, or order management
- Paper accounts, simulated live trading, copy trading, or social trading
- Financial advice or performance guarantees
- Uploaded arbitrary JavaScript or universal Pine Script execution
- TradingView compatibility claims or copied TradingView source, assets, icons, layouts, or proprietary interaction sequences
- Multi-user collaboration in the initial single-user self-hosted release

Historical `BacktestOrder`, `BacktestFill`, and `BacktestTrade` records are research evidence only. They must never be represented as live or paper orders.

## Product Principles

1. Keep the chart and current analytical context primary.
2. Make source identity, data origin, quality, timeframe derivation, and strategy version visible.
3. Preserve context across symbols, timeframes, indicators, drawings, workspaces, and reports.
4. Use deterministic data snapshots, calculations, fills, and report formulas.
5. Keep live-market observation separate from historical simulation.
6. Fail visibly when data is stale, incomplete, unsupported, or inconsistent.
7. Prefer compact direct controls and operational language over decorative UI.
8. Keep the interface and interaction design independently authored.

## Deployment

The initial product is single-user and self-hosted. It consists of a web workstation, API, worker, and PostgreSQL database. Background ingestion and alert evaluation continue while the browser is closed. Remote exposure requires TLS and owner authentication as specified in [`docs/SELF_HOSTING_AND_SECURITY.md`](docs/SELF_HOSTING_AND_SECURITY.md).

## Brand Personality

Serious, precise, calm, technical, direct, trustworthy, and original. Trust comes from provenance, stable numeric presentation, explicit operational states, reproducibility, and compact control rather than decoration or promotional claims.

Avoid generic SaaS dashboards, crypto-casino styling, marketing landing pages, card-grid analytics templates, TradingView imitation, neon cyberpunk screens, glassmorphic finance dashboards, purple-to-blue AI-product styling, and mobile UI enlarged for desktop.

Do not use promotional language such as "Unlock powerful insights", "Supercharge your trading", "AI-powered edge", "Elevate your workflow", "Next-generation trading", "Welcome back, trader", "Everything you need in one place", or "Seamless trading experience".

## Accessibility

Target WCAG 2.2 AA. Support keyboard operation, visible focus, logical focus order, semantic forms and tables, accessible tooltips, status announcements, reduced motion, non-color state indicators, chart summaries, drawing summaries, and marker lists. No critical action may be hover-only.

## Delivery Traceability

All releases R0 through R11 contribute to this product specification. Capability-to-task mapping is maintained in [`docs/FEATURES.md`](docs/FEATURES.md); release sequencing and status are maintained only in [`docs/DELIVERY.md`](docs/DELIVERY.md); release gates are maintained in [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md).

Before each release starts, OpenCode must update this document if product scope changes, update all affected domain documents, and stop for documentation review before implementation.
