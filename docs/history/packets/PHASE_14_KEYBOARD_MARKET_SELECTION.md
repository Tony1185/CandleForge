# Phase 14 Keyboard Market Selection

`Ctrl/⌘ K` now focuses and selects the normalized instrument field advertised in the command bar. Enter commits a valid selection, while Escape restores the last committed instrument and returns focus without changing the drawing tool.

Keyboard selection changes only local UI state. Public catalog and historical candle requests still require the explicit `Verify and load` action.

This packet adds no credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, alerts, or background requests.
