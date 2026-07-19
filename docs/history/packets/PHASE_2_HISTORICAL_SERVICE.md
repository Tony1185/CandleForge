# Phase 2 Historical Service Contracts

This packet contains pure contracts only. It makes no HTTP requests, stores no candles, and opens no WebSocket.

## Pagination

`nextHistoricalCursor` derives its cursor from the final normalized candle. It retains provider identity and records both the final open time and the next UTC millisecond after the final close. The future exchange adapter translates this neutral cursor into provider-specific pagination parameters.

## Request Freshness

Each selection creates `{ seriesKey, revision }`. A response may change state only if both values equal the current request. This prevents an older exchange, instrument, timeframe, or source selection from overwriting a newer one.

## Reconciliation

- REST history and updates must share the exact source identity.
- A new candle is appended.
- An update can replace an incomplete candle.
- A conflicting complete candle creates `provider_disagreement` and does not silently replace history.
- Arrival-order inversions, duplicates, conflicting duplicates, and gaps remain explicit quality issues.
