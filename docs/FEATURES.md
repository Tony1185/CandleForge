# Capability Ledger

Specification status: authoritative  
Implementation status: evidence ledger  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

This ledger separates target scope from current evidence. A planned document is not implementation. Change a capability to `verified` only after its gates in [`ACCEPTANCE.md`](ACCEPTANCE.md) pass and evidence is linked.

## R0 Packaging State

CF-02 moved the existing Vite shell and market-data modules into workspace boundaries without changing capability status. The migration evidence is recorded in [`evidence/R0-CF-02.md`](evidence/R0-CF-02.md). CF-03 adds validated V1 boundaries and a current-candle compatibility bridge without changing market-data capability status; evidence is recorded in [`evidence/R0-CF-03.md`](evidence/R0-CF-03.md). CF-04 technology pins are verified decision evidence in [`adr/README.md`](adr/README.md) and do not change capability status. CF-05 CI validation and required-check enforcement are verified in [`CI.md`](CI.md) and [`evidence/R0-CF-05.md`](evidence/R0-CF-05.md). CF-06 V2 identity migration is verified in [`evidence/R1-CF-06.md`](evidence/R1-CF-06.md) and does not change market-data capability status.

## Status Summary

| ID        | Capability                                | Current status | Target release | Evidence or current limitation                                                       |
| --------- | ----------------------------------------- | -------------- | -------------- | ------------------------------------------------------------------------------------ |
| DATA-01   | Binance USD-M catalog and candles         | partial        | R1             | Public REST and stream adapters exist in `packages/market-data/`                     |
| DATA-02   | OKX swap catalog and candles              | partial        | R1             | Public REST, stream parsing, and local 8h aggregation exist                          |
| DATA-03   | Durable normalized market data            | planned        | R1             | Current state is browser memory only                                                 |
| DATA-04   | Provider recovery and quality evidence    | partial        | R1             | Basic reconnect, one-page catch-up, gaps, and reconciliation exist                   |
| CHART-01  | Interactive candlesticks                  | partial        | R3             | Static SVG candles exist; no viewport interaction                                    |
| CHART-02  | Volume                                    | partial        | R3             | Basic directional histogram exists; unit semantics are incomplete                    |
| CHART-03  | Crosshair, pan, zoom, and autoscale       | planned        | R3             | Toolbar selection is not chart interaction                                           |
| DISC-01   | Ranked symbol search                      | partial        | R4             | Current normalized-ID datalist is not ranked or fuzzy                                |
| DISC-02   | Persistent watchlists                     | partial        | R4             | Four fixed rows exist; CRUD, ordering, quotes, and persistence do not                |
| WORK-01   | Persistent workspaces                     | planned        | R4             | Current controls are disabled                                                        |
| STUDY-01  | Built-in indicators                       | planned        | R5             | Current controls are disabled                                                        |
| DRAW-01   | Technical drawing tools                   | planned        | R6             | Current rail is a truthful unavailable-state shell                                   |
| STRAT-01  | Versioned strategy registry               | planned        | R7             | No strategy runtime exists                                                           |
| STRAT-02  | Strategy overlays                         | planned        | R7             | No analysis runner or visualization contract exists                                  |
| TEST-01   | Deterministic single-series backtesting   | planned        | R7             | Complete-candle predicate exists, not an engine                                      |
| REPORT-01 | Strategy reports and exports              | planned        | R7             | No report records or formulas exist                                                  |
| MARK-01   | Historical order, fill, and trade markers | planned        | R7             | Current chart markers are data-quality evidence only                                 |
| MTF-01    | Multi-timeframe testing                   | planned        | R8             | UI can switch one timeframe; no synchronized evaluation exists                       |
| BATCH-01  | Independent multi-symbol batch testing    | planned        | R8             | No matrix coordinator exists                                                         |
| PORT-01   | Shared-capital portfolio testing          | planned        | R8             | No shared clock, capital, or exposure model exists                                   |
| ALERT-01  | In-app alerts                             | planned        | R9             | No durable rules, events, or alert center exists                                     |
| HOOK-01   | Signed webhook delivery                   | planned        | R9             | No endpoint, dispatcher, or delivery evidence exists                                 |
| OPS-01    | Single-user self-hosting                  | planned        | R10            | Current Vite prototype has no API, worker, database, or owner auth                   |
| QA-01     | Release-grade validation                  | partial        | R11            | CF-05 CI is implemented; remote required-check proof and R11 hardening suites remain |

## Target Coverage

### Markets And Data

- Binance USD-M USDT perpetual contracts
- OKX USDT swap contracts
- Explicit source, exchange, market, native instrument, normalized instrument, and timeframe identity
- Historical pagination, public streams, revision-aware reconciliation, and quality evidence
- Native and locally aggregated timeframe provenance
- Base, quote, contract, taker, and trade-count fields when providers supply them
- Immutable research snapshots

The initial release does not promise every exchange or spot market. New providers require adapter evidence, capability flags, source isolation, and acceptance fixtures.

### Chart And Analysis

- Interactive candlestick chart with proportional UTC gaps
- Volume pane with explicit units, Volume SMA, and relative volume
- Crosshair, pan, zoom, autoscale, follow-latest, keyboard navigation, and lazy history
- SMA, EMA, Bollinger Bands, RSI, MACD, ATR, VWAP, Volume SMA, and relative volume
- Data-quality, strategy, alert, order, fill, and trade markers
- Persistent viewport, panes, indicators, drawings, and marker filters

### Drawings

- Trend line, ray, horizontal line, vertical line, rectangle, Fibonacci retracement, text, price note, measurement, and eraser
- Selection, editing, lock, hide, layers, undo, and redo
- Semantic UTC and decimal-price anchors
- Versioned persistence and CandleForge JSON import/export
- Accessible drawing list and inspector

### Strategy Research

- Independently authored, reviewed, immutable strategy modules
- Versioned manifests, schemas, source hashes, compatibility, and limitations
- Strategy analysis overlays separate from backtest records
- Deterministic fills with visible fees, slippage, funding, gap, and intrabar policies
- Reports containing run identity, warnings, metrics, equity, drawdown, orders, fills, and trades
- JSON reproducibility export and semantic CSV exports

### Multi-Series Testing

Independent batch mode runs each strategy, symbol, timeframe, parameter combination with independent capital and result identity.

Portfolio mode runs synchronized symbols with shared cash, equity, allocation, exposure, and risk. It is not a renamed batch report. Equal-time event ordering and capital contention are explicit and deterministic.

### Alerts And Webhooks

- Price, indicator, strategy-signal, and data-quality rules
- Durable final-candle evaluation by default
- Pause or explicit warning on stale data
- In-app alert center, acknowledgement, history, and evidence
- Signed webhook payloads, timestamps, idempotency keys, encrypted secrets, bounded retries, and delivery diagnostics
- SSRF, redirect, DNS rebinding, payload, response, and timeout controls

## Excluded Capabilities

| ID    | Exclusion                                                   |
| ----- | ----------------------------------------------------------- |
| EX-01 | Live exchange order submission                              |
| EX-02 | Private exchange credentials or account data                |
| EX-03 | Paper accounts, balances, or simulated live execution       |
| EX-04 | Universal Pine Script or uploaded arbitrary-code execution  |
| EX-05 | TradingView compatibility or copied proprietary design      |
| EX-06 | Multi-user collaboration in the initial self-hosted release |

## Delivery Traceability

| Capability group                  | Release | Tasks       |
| --------------------------------- | ------- | ----------- |
| Foundation, workspace, contracts  | R0      | CF-00-CF-05 |
| Market data                       | R1      | CF-06-CF-17 |
| Web/API migration                 | R2      | CF-18-CF-23 |
| Interactive chart and volume      | R3      | CF-24-CF-32 |
| Search, watchlists, workspaces    | R4      | CF-33-CF-38 |
| Indicators                        | R5      | CF-39-CF-44 |
| Drawings                          | R6      | CF-45-CF-52 |
| Strategies, backtests, reports    | R7      | CF-53-CF-66 |
| Multi-timeframe, batch, portfolio | R8      | CF-67-CF-75 |
| Alerts and webhooks               | R9      | CF-76-CF-83 |
| Self-hosting and security         | R10     | CF-84-CF-86 |
| Validation and release            | R11     | CF-87-CF-90 |

Any new capability or release must first update this ledger, `DELIVERY.md`, `ACCEPTANCE.md`, the project and documentation READMEs, and every affected domain document before code changes begin.
