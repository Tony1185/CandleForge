# Phase 2 Local Aggregation

Only `okx` `8h` is locally aggregated in the current capability matrix. The implementation accepts complete, contiguous `1h` candles from exactly one OKX source series.

## Rules

- Input must match exchange, market, normalized instrument, source timeframe, and data-source identity.
- Incomplete input rejects aggregation. Missing input suppresses the derived candle rather than filling a gap.
- An `8h` candle starts at UTC 00:00, 08:00, or 16:00.
- Weekly and monthly UTC boundary helpers start Monday 00:00 UTC and the first day of the UTC month. These intervals are native in the current matrix and are not locally emitted.
- Derived candle identity retains the same exchange/market/instrument and appends `:aggregate:1h` to the source ID.

No binary float price is persisted. This first deterministic implementation uses JavaScript number conversion only to combine fixture decimal strings; a decimal arithmetic policy is still required before market-data persistence or strategy evaluation.
