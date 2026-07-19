# Phase 9 Candle Quality Evidence

Every public candle batch is checked for duplicate or conflicting duplicate entries, out-of-order arrival, gaps, invalid OHLCV ranges or decimal values, and UTC-open-time alignment. Reconciliation also records REST and public-stream disagreement without overwriting a conflicting completed candle.

The inspector retains every current finding with UTC evidence and a specific handling note. Invalid OHLCV candles remain in the in-memory source evidence but are not plotted, so they cannot corrupt chart scaling. Quality findings are not silently discarded or treated as trading signals.

This packet adds no credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, alerts, or background requests.
