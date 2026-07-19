# Phase 18 Chart Data Origin

The chart readout and summaries identify the origin of the most recently displayed data: a manually requested historical public REST page, a public stream update, or a public REST reconciliation after stream recovery.

Origin follows the render boundary rather than connection state. Disconnecting a stream does not relabel the last stream-derived candle as historical data, while a subsequent manual history load returns the origin to historical public REST.

This packet adds no credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, alerts, or background requests.
