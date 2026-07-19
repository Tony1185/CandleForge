# Phase 8 Stream Observability

The public-stream inspector exposes its live connection timestamp, last accepted candle timestamp, freshness, recovery result, and the latest rejected-payload outcome. These values are derived only from the active user-enabled public stream and in-memory recovery flow; they do not start polling or persist session data.

Watchdog health remains active after a malformed public payload. A rejected update is recorded for inspection, while the socket stays eligible for stale detection. The next valid update resolves that issue visibly and restores the normal loaded status.

This packet adds no credentials, private APIs, execution, account data, paper trading, persistence, strategies, backtests, alerts, or background data activity while disconnected.
