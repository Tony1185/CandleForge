# Phase 6 Public Candle Streams

Public candle updates are explicit and disabled until a selected source has an active verified instrument and a loaded historical series.

- Binance uses a public `wss://fstream.binance.com/ws/<instrument>@kline_<interval>` route.
- OKX uses `wss://ws.okx.com:8443/ws/v5/public` with one public candle-channel subscription.
- The socket factory is injected. No socket is created until the user chooses Connect updates.
- Close events preserve historical data, show stale and reconnecting states, retry with capped deterministic backoff, and expose a terminal reconnect failure.
- Stream candles reconcile against the in-memory source series before chart rendering. Local aggregates are rebuilt from complete source candles only.

This packet adds no credentials, private streams, execution, account data, paper trading, persistence, strategies, backtests, or alerts.
