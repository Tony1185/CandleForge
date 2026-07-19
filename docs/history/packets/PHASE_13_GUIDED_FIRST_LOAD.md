# Phase 13 Guided First Load

The primary first-load action is now `Verify and load`. One explicit user action first requests the selected source's public instrument catalog, verifies that the selected contract is active, then requests one public historical candle page. No catalog, historical, or stream request starts before that click.

The separate `Load instruments` action remains available when catalog inspection is wanted without loading history. Inactive or unlisted contracts remain blocked after verification.

This packet adds no credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, alerts, or background requests.
