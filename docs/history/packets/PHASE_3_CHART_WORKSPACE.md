# Phase 3 Chart Workspace

The chart workspace exposes source, normalized instrument, and timeframe selection. Changing any selection updates the visible provenance but does not request market data.

`Load history` is the sole market-data action in this packet. It fetches one public historical REST page through the approved read-only transport. The interface distinguishes empty, loading, loaded, cancelled, error, and no-displayable-candle states. The inspector keeps source identity, request path, candle completion, and quality information visible after a response.

The chart renders only returned normalized candles. It does not show illustrative market prices, claim a live feed, or include WebSockets, persistence, execution, accounts, paper trading, strategies, backtests, or alerts.
