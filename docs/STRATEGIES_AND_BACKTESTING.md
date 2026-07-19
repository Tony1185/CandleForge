# Strategies And Backtesting

Specification status: authoritative target  
Implementation status: planned  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Scope

CandleForge runs independently authored, reviewed, immutable strategy modules against immutable market-data snapshots. It supports analytical overlays, deterministic single-series tests, multi-timeframe tests, independent multi-symbol batches, and shared-capital portfolio tests.

The system does not execute uploaded arbitrary JavaScript, universal Pine Script, live orders, paper accounts, or simulated live sessions. Historical orders, fills, positions, and trades are research records only.

## Strategy SDK

The SDK is pure TypeScript and imports no React, Fastify, persistence, provider, network, wall-clock, or nondeterministic random code.

```ts
interface StrategyDefinition {
  metadata: StrategyMetadata;
  manifest: StrategyManifest;
  evaluate(context: StrategyContext, state: StrategyState): StrategyResult;
}

interface StrategyManifest {
  familyId: string;
  implementationId: string;
  sourceVersion: string;
  runtimeVersion: string;
  sourceHash: string;
  requiredSeries: RequiredSeries[];
  minimumHistory: Record<string, number>;
  inputs: StrategyInputDefinition[];
  capabilities: {
    long: boolean;
    short: boolean;
    multiTimeframe: boolean;
    multiSymbol: boolean;
    portfolio: boolean;
  };
  limitations: string[];
}
```

`StrategyContext` exposes only data available at the current deterministic event time, approved indicator primitives, validated inputs, prior state, and a seeded deterministic random source when explicitly needed.

Strategy results may contain:

- Updated state
- Signals
- Historical order intents
- Risk decisions
- Alert intents
- Semantic visualizations

## Registry And Provenance

- A strategy family has stable identity.
- A strategy version is immutable and pins implementation, source hash, runtime, manifest, and limitations.
- Presets pin an exact version, source scope, inputs, and compatibility constraints.
- Aliases resolve to immutable versions and never silently change behavior.
- Input schema changes require a new version or explicit migration.
- Source intake records ownership, license, location, hash, review, static analysis, supported semantics, and fixtures.
- An unverified source artifact cannot enter the executable registry.

No named strategy is promised by this plan. OP WH+ or any other external strategy remains blocked until an authorized source artifact and provenance review exist.

## Analysis Overlays

Strategy analysis evaluates signals and visualizations without creating fills or performance claims. Visualizations use semantic contracts for lines, points, bands, zones, labels, stops, and targets. Each item pins the strategy version, analysis identity, source series, UTC coordinates, decimal price coordinates, and accessible label.

Backtest overlays are separate and reference persisted historical orders, fills, and trades. The UI never conflates analysis intent with a filled historical record.

## Backtest Specification

```ts
type BacktestSpec = {
  strategyVersionId: string;
  snapshotId: string;
  range: { fromUtcMs: number; toUtcMs: number };
  inputs: Record<string, unknown>;
  initialCapital: DecimalString;
  seed: string;
  executionModel: ExecutionModel;
  riskModel: RiskModel;
};
```

A run pins strategy and runtime versions, every required series, snapshot hashes, UTC range, complete-candle policy, inputs, capital, seed, fill assumptions, fees, slippage, funding, risk policy, quality warnings, and report schema version.

## Deterministic Event Model

1. Load and hash-verify the immutable snapshot.
2. Reject incompatible strategy, source, timeframe, or quality policy.
3. Sort source events by deterministic UTC and series keys.
4. Publish all series events eligible at a timestamp.
5. Expose only candles closed at or before that event time.
6. Update approved indicators.
7. Evaluate the strategy once according to its primary-event policy.
8. Sort intents by an explicit deterministic key.
9. Apply risk, sizing, capital, and exposure decisions.
10. Apply the versioned fill model.
11. Record orders, fills, trades, equity, drawdown, warnings, and visualizations.
12. Calculate versioned metrics and a canonical result hash.

Output hashes exclude database-generated IDs and wall-clock completion timestamps. Repeated execution with identical pinned inputs must produce equivalent canonical output across processes and supported operating systems.

## Initial Execution Policy

The first policy version uses:

- Strategy evaluation on the primary candle close
- Earliest market fill at the next eligible candle open
- No same-close fill for a signal generated at that close
- Final candles only
- Explicit conservative handling when OHLC cannot determine same-bar stop/target order
- Explicit gap handling rather than hidden price improvement
- Versioned fees, slippage, funding, rounding, and quantity rules

CF-58 must approve exact fill fixtures before implementation. Alternate policies may be added as new versions; old reports remain reproducible.

## Historical Records

The engine records:

- `BacktestOrder`: intent, eligibility, type, side, quantity, prices, status, and rejection reason
- `BacktestFill`: order identity, UTC fill time, price, quantity, fee, and slippage
- `BacktestTrade`: direction, entries, partial exits, final exit, realized result, and attribution
- `EquityPoint`: cash, marked value, exposure, and total equity
- `DrawdownPoint`: peak, current equity, absolute drawdown, and percentage drawdown
- `RiskDecision`: accepted, resized, or rejected intent with policy evidence

Decimal arithmetic and instrument precision rules apply throughout. Database IDs do not determine event order.

## Multi-Timeframe Testing

Required series use named roles:

```ts
type RequiredSeries = {
  role: string;
  symbol: '$selected' | string;
  timeframe: string;
  purpose: 'primary' | 'indicator' | 'filter' | 'risk';
};
```

Rules:

- Strategy execution follows primary-series events.
- A higher-timeframe candle becomes available only when it closes.
- Forming higher-timeframe values are never backfilled into earlier decisions.
- Warm-up is calculated per role.
- Every role is snapshot-pinned.
- Exchange and source cannot differ silently.
- Aggregated series retain derivation provenance.
- Missing auxiliary data follows the run's explicit reject or pause policy.

## Independent Multi-Symbol Batch Testing

Batch mode evaluates a matrix:

```text
strategy version x symbol x timeframe x parameter set
```

Every cell is an independent immutable backtest with separate capital, fills, result identity, and warnings. Batch reports compare cells but do not pool capital or imply portfolio behavior. Scheduling order cannot affect an individual result.

## Shared-Capital Portfolio Testing

Portfolio mode uses one synchronized event clock and shared accounting across symbols. It pins:

- Equal-time event publication policy
- Intent ordering and tie-break rules
- Shared cash and reserved buying power
- Simultaneous fill and capital-contention policy
- Per-symbol, sector/group, and total exposure limits where configured
- Correlated-position and maximum-position policies
- Marking and stale-series policy
- Missing-session, delisting, and unavailable-instrument behavior
- Portfolio fees, funding, slippage, and risk attribution

All source events sharing a timestamp are published before strategy evaluation where the policy requires a consistent cross-sectional view. Stable series keys, never database retrieval order, break ties. Portfolio reports reconcile total equity to cash and per-symbol marked positions at every point.

## Reports

Every completed run exposes:

- Immutable run and snapshot identity
- Strategy version, source hash, runtime, inputs, and limitations
- Execution and risk assumptions
- Data-quality warnings
- Versioned metrics and formula descriptions
- Equity and drawdown series
- Semantic orders, fills, trades, and risk decisions
- Per-symbol and per-timeframe attribution when applicable
- Strategy visualizations and chart markers
- JSON reproducibility export
- Separate CSV exports for orders, fills, trades, metrics, equity, and drawdown

Statistics such as Sharpe ratio are not added until sampling, annualization, risk-free, missing-data, and zero-variance policies are documented and fixture-tested.

## Jobs And Cancellation

Backtests run in a worker role separate from ingestion when deployed at scale. Jobs are idempotent, observable, bounded, and cancellable between deterministic event chunks. Cancellation records partial lifecycle evidence but never publishes a completed report. Retrying the same idempotency key cannot create duplicate completed runs.

## Tests

- Golden strategy and indicator fixtures
- No-future-data invariant
- Same-timestamp ordering
- Long, short, staged, partial, stop, target, fee, funding, slippage, and rejection cases
- Same-bar ambiguity and gap fixtures
- Full versus incremental indicator parity
- Repeat execution in one and separate processes
- Shuffled database retrieval order
- Supported Linux and Windows runtime comparison
- MTF close-boundary fixtures
- Batch isolation
- Portfolio capital contention and accounting reconciliation
- Cancellation and idempotency
- Export-to-record reconciliation

## Delivery Traceability

- R7 / CF-53-CF-55: SDK, registry, persistence, analysis, and overlays
- R7 / CF-56: immutable snapshots
- R7 / CF-57: deterministic event timeline
- R7 / CF-58-CF-60: fills, accounting, risk, execution costs, and jobs
- R7 / CF-61-CF-65: metrics, reports, exports, and markers
- R7 / CF-66: cross-process determinism and release evidence
- R8 / CF-67-CF-69: required-series roles, MTF scheduling, and multi-series snapshots
- R8 / CF-70-CF-71: independent batch runner and comparison reports
- R8 / CF-72-CF-75: shared-capital event loop, allocation, risk, reports, and determinism
- R11 / CF-88: research load and performance validation

Research policy changes require documentation and versioned fixtures before OpenCode changes engine behavior.
