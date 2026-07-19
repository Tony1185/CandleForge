# Phase 5 Public Instrument Catalog

`Load instruments` is a manual public metadata request for the currently selected exchange.

- Binance uses `GET /fapi/v1/exchangeInfo` and retains USDT perpetual contracts.
- OKX uses `GET /api/v5/public/instruments?instType=SWAP` and retains USDT-settled swaps.
- The catalog normalizes active and inactive contracts with their tick size, quantity step, and minimum quantity.
- Historical candle loading is disabled until the selected normalized instrument appears as active in the current source catalog.

Catalogs are source-scoped and retained only in memory. This packet adds no credentials, private endpoints, connected accounts, execution, paper trading, WebSockets, persistence, strategies, backtests, or alerts.
