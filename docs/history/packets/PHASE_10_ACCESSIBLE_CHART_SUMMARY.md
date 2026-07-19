# Phase 10 Accessible Chart Summary

The chart canvas now describes the same plottable candle set shown in SVG. Its accessible text identifies the exchange, instrument, timeframe, UTC window, visible price range, and latest candle OHLCV/completion state. The inspector presents this same summary as compact visible text for desktop investigation.

Invalid OHLCV candles remain excluded from the displayed set, so the chart summary cannot imply data that is not plotted. Loading, empty, and invalid-only states each provide an explicit textual summary.

This packet adds no credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, alerts, or background requests.
