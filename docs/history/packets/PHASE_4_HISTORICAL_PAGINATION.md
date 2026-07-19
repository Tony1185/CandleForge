# Phase 4 Historical Pagination

`Load earlier` fetches one public historical page before the earliest normalized source candle in memory.

- The neutral cursor is exclusive: `beforeOpenTimeUtcMs = earliestOpenTimeUtcMs - 1`.
- Binance translates it to public `endTime`.
- OKX translates it to public `after`.
- Source candles are reconciled before the chart is rerendered, preserving source identity and visible duplicate, gap, out-of-order, and provider-disagreement diagnostics.
- Locally aggregated timeframes recompute from the merged source candle sequence, so a complete aggregate can span a page boundary.

Pagination is manual and in-memory. It does not add caching, persistence, polling, WebSockets, credentials, execution, accounts, paper trading, strategies, backtests, or alerts.
