# Phase 16 Visible Candle Gaps

Displayed candle and volume positions are now scaled from UTC candle spans rather than array index. Missing intervals therefore occupy their actual time range instead of being compressed between adjacent candles.

Each detected gap is rendered as a restrained missing-data band and appears in the chart summary, mobile diagnostics, canvas label, and accessible chart summary. Gap detection remains source-scoped and public-read-only.

This packet adds no credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, alerts, or background requests.
