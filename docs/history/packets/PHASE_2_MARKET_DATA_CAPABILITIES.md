# Phase 2 Market-Data Capabilities

Phase 2 establishes pure normalized contracts and deterministic fixtures. It does not connect to providers, load market data, create exchange adapters, or expose a UI.

## Official Documentation Reviewed

- Binance USD-M kline REST: `https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Kline-Candlestick-Data`
- Binance USD-M kline WebSocket: `https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams/Kline-Candlestick-Streams`
- OKX market-data candlesticks: `https://www.okx.com/docs-v5/en/#rest-api-market-data-get-candlesticks`
- OKX public candlestick channel: `https://www.okx.com/docs-v5/en/#websocket-api-public-channel-candlesticks-channel`

The Phase 2 runtime does not call these endpoints. Provider adapters remain a separate approved packet.

## Capability Matrix

| Timeframe             | Binance USD-M | OKX USDT swap                                   | Notes                                                           |
| --------------------- | ------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| 1m, 3m, 5m, 15m, 30m  | Native        | Native                                          | Provider bar values differ in case for hourly-or-larger values. |
| 1h, 2h, 4h, 6h, 12h   | Native        | Native                                          | Normalize to lowercase `h`.                                     |
| 8h                    | Native        | Locally aggregated from complete OKX 1h candles | UTC 8-hour bucket. Keep source identity `okx` throughout.       |
| 1d, 3d, 1w, 1M        | Native        | Native                                          | Normalize timestamps to UTC; month is a UTC calendar bucket.    |
| Any unlisted interval | Unsupported   | Unsupported                                     | Must not be exposed as supported.                               |

## Contract Rules

- A candle has explicit exchange, market, normalized instrument, timeframe, and data-source identity.
- Cache identity is `exchange:market:normalizedInstrument:timeframe:dataSourceId`.
- A normalized batch rejects mixed series identities.
- Duplicate candles are retained once and produce a quality issue; conflicting duplicates also produce a quality issue.
- Gaps are reported. Incomplete candles cannot be used for historical backtests.
- Local aggregation may only consume complete candles from the same source series. Weekly and monthly rules are UTC-based.

## Deferred

- Instrument provider parsing and precision mapping
- Historical pagination and rate limiting
- WebSocket subscriptions, recovery, and REST catch-up
- Provider error normalization
- Data persistence and UI exposure
