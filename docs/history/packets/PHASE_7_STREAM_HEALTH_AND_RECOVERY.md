# Phase 7 Stream Health And Recovery

Public updates are watched only while the user-enabled stream is live. If no candle update arrives within the 90-second freshness window, the stream is marked stale and the existing injected public stream boundary reconnects with capped deterministic backoff.

After a successful reconnect, CandleForge fetches one recent public REST candle page and reconciles it into the in-memory source series. This closes missed-update gaps without crossing exchange, instrument, timeframe, or data-source identity boundaries. Historical data remains available during stale, reconnecting, and recovery-failure states.

The watchdog and catch-up request stop when the user disconnects updates, changes selection, or loads another historical page. This packet adds no polling while disconnected, credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, or alerts.
