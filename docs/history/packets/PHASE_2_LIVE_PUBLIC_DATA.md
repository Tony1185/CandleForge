# Phase 2 Live Public Data

`loadHistoricalCandles` sends one historical candle page through an injected read-only transport. It has no default executor and therefore cannot connect to a provider unless a caller explicitly composes it with `createReadOnlyTransport` and `createJsonFetchExecutor`.

## Approved Requests

- Binance USD-M candles: `GET https://fapi.binance.com/fapi/v1/klines`
- OKX swap candles: `GET https://www.okx.com/api/v5/market/candles`
- Binance USD-M instrument catalog: `GET https://fapi.binance.com/fapi/v1/exchangeInfo`
- OKX swap instrument catalog: `GET https://www.okx.com/api/v5/public/instruments?instType=SWAP`

The transport rejects all other paths, methods, hosts, and credential-like headers before execution. The opt-in fetch executor omits credentials, uses no-store caching, sends no referrer, and rejects redirects.

## Response Handling

- Binance candle completion is calculated from the returned close time and caller-supplied or current UTC time.
- OKX uses its returned confirmation field and documented reverse-chronological pages are normalized to ascending UTC order.
- Provider rows are parsed into the existing source-scoped candle contract, passed through quality normalization, and produce a neutral pagination cursor.
- OKX `8h` requests fetch `1h` source rows and use existing complete-candle local aggregation. No source identities are mixed.

This packet adds no WebSockets, persistence, provider polling loop, UI integration, execution, credentials, paper trading, strategy, backtest, or alert behavior.
