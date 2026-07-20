# Market Data

Specification status: authoritative target  
Implementation status: partial prototype  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Scope

Initial sources:

| Exchange | Market               | Catalog  | Historical candles | Public stream |
| -------- | -------------------- | -------- | ------------------ | ------------- |
| Binance  | USD-M USDT perpetual | required | required           | required      |
| OKX      | USDT swap            | required | required           | required      |

Support is capability-driven. A UI control appears only when provider evidence and adapter fixtures classify it as native or locally aggregated.

## Candle Contract

```ts
type CandleV2 = SeriesIdentity & {
  openTimeUtcMs: number;
  closeTimeUtcMs: number;
  open: DecimalString;
  high: DecimalString;
  low: DecimalString;
  close: DecimalString;
  baseVolume?: DecimalString;
  quoteVolume?: DecimalString;
  contractVolume?: DecimalString;
  takerBuyBaseVolume?: DecimalString;
  takerBuyQuoteVolume?: DecimalString;
  tradeCount?: number;
  isFinal: boolean;
  revision: number;
  providerEventTimeUtcMs?: number;
  receivedAtUtcMs: number;
};
```

Decimal strings use canonical non-exponent notation. Authoritative aggregation, comparisons, snapshots, indicators, and research accounting use the approved decimal library. Binary floating point is allowed only as a validated transient chart projection.

Volume labels always identify unit and source. Binance and OKX fields are preserved rather than collapsed into one ambiguous `volume` field.

## CF-06 Migration Policy

CF-06 introduces a contract migration without changing provider transport ownership or authoritative arithmetic.

- `instrumentId` is the stable key `<exchange>:<market>:<nativeInstrumentId>`. It uses the provider-native instrument component, not a display symbol.
- `dataSourceVersion` is the semantic version of the normalized provider mapping. The current Binance USD-M and OKX swap mappings start at `1.0.0`; incompatible mapping changes require a version increment.
- A candle revision is a positive integer. `isFinal` replaces the prototype's `isComplete`; `receivedAtUtcMs` is required and `providerEventTimeUtcMs` remains optional.
- Legacy V1 migration derives native IDs only for the supported USDT perpetual/swap identity patterns. It rejects unknown legacy source IDs rather than inventing a stable identity.
- Legacy Binance `volume` projects to `baseVolume`; legacy OKX `volume` projects to `contractVolume`. A V2-to-V1 projection rejects a candle with no unambiguous compatible volume field.
- The V1 and flat-current bridges remain explicit compatibility views. New source identity keys use `instrumentId` and `dataSourceVersion`, never a display symbol.

## Timeframes

Timeframes are one of:

- Fixed duration
- UTC calendar week
- UTC calendar month

Weekly and monthly boundaries never use generic epoch-duration flooring. Native provider semantics remain documented separately from local aggregation boundaries. Locally aggregated candles use complete lower-timeframe candles from exactly the same source series and carry derivation provenance.

## Catalogs And Search

Catalog refresh records native IDs, normalized display IDs, status, precision, tick size, quantity rules, contract value, and source revision. Numeric-prefixed assets and valid provider symbols must not be rejected by an alphabetic-only display parser.

Inactive or delisted instruments remain addressable for historical reports and workspaces. They are not silently removed from watchlists.

## Historical Ingestion

- Page with provider-correct exclusive cursors and maximum limits.
- Deduplicate by full series identity and open time.
- Stop non-advancing pagination.
- Honor endpoint-specific rate weights and retry hints.
- Use bounded concurrency and jittered retries for retryable failures.
- Persist raw request identity and normalized revision evidence.
- Quarantine invalid candles from research snapshots.
- Abort superseded interactive requests without cancelling durable worker ingestion.

## Public Streams

The worker validates event type, native instrument, channel, interval, and expected source before normalization. Subscription acknowledgements and unrelated events do not mutate a series. Invalid or mismatched events create diagnostics and are rejected.

Provider lifecycle handling includes heartbeats, connection lifetime, bounded reconnects, subscription restoration, shutdown, and ownership coordination. A socket opening does not erase repeated-flapping evidence prematurely.

## Reconciliation

Reconciliation compares revisions by full source identity and open time.

- A final candle cannot regress to incomplete.
- Conflicting final candles retain evidence and produce a quality issue.
- Reconnect recovery covers the complete missed UTC range, not one arbitrary page.
- Current and historical projections select an explicit revision policy.
- API and browser revision gaps trigger REST reconciliation.
- Incomplete revisions may be retained for diagnostics but are excluded from default historical research.

## Quality Evidence

Quality types include:

- Gap
- Duplicate and duplicate conflict
- Invalid OHLCV
- Timestamp misalignment
- Out-of-order arrival
- Finality regression
- REST/stream disagreement
- Stale stream
- Unexpected provider message

Each issue records series identity, severity, affected UTC range, structured evidence, detection time, and resolution state. Quality evidence is available through API, chart markers, diagnostics, snapshots, reports, and alerts.

## Snapshots

A research snapshot pins every required series, UTC range, maximum revision watermark, candle count, content hash, derivation policy, and quality policy. Snapshot hashes use canonical field ordering and decimal serialization. Referenced revisions are retention-locked.

Default research policy:

- Final candles only
- Reject unresolved conflicting final revisions
- Reject gaps unless a run explicitly allows them with a warning
- Record every accepted warning in the report identity

## API And Stream Behavior

`GET /v1/instruments` supports query, exchange, market, status, cursor, and limit. Search ranking is deterministic and exact identity matches rank before popularity.

`GET /v1/candles` requires full source scope and returns candles, timeframe provenance, quality summary, series revision, and opaque pagination cursors.

Browser stream candle events carry full identity, full candle revision, and series revision. Ambiguous patches are not accepted.

## Current Risks To Resolve

- Weekly epoch-floor alignment
- Fixed-duration monthly parsing
- Missing stream symbol/channel verification
- Complete-to-incomplete regression
- Ambiguous provider volume
- JavaScript `Number` aggregation
- One-page reconnect recovery
- Browser CORS and provider-rate dependence
- Missing durable snapshots and retention

Decimal.js 10.6.0 is the approved future arithmetic dependency in [`adr/0004-contracts-and-decimals.md`](adr/0004-contracts-and-decimals.md). JavaScript `Number` aggregation remains a visible prototype limitation until CF-08 proves canonical decimal arithmetic.

## Current Workspace Boundary

CF-02 places the existing provider parsing, aggregation, quality, historical, stream, timeframe, transport, and candle modules in `packages/market-data`. The package remains framework-independent and keeps the prototype behavior unchanged. CF-03 adds V1 validation and a tested compatibility bridge around the current flat candle shape. CF-06 establishes the V2 migration boundary while retaining explicit V1 and flat-current projections; decimal arithmetic remains CF-08 work.

## Delivery Traceability

- R0 / CF-02: framework-independent market-data workspace package with behavior preserved
- R0 / CF-03: shared source, decimal, and timeframe contracts
- R1 / CF-06: stable instrument identity, CandleV2, and compatibility migration
- R1 / CF-06-CF-17: CandleV2, timeframes, decimals, adapters, lifecycle, persistence, worker, API, and cutover
- R3 / CF-30-CF-31: chart quality and volume projections
- R7 / CF-56: immutable snapshot implementation
- R8 / CF-69: multi-series snapshot identity
- R9 / CF-76-CF-79: alert evaluation against source revisions
- R11 / CF-88: ingestion and recovery performance validation

Release evidence must satisfy DATA gates in [`ACCEPTANCE.md`](ACCEPTANCE.md) before `FEATURES.md` changes from `partial` or `planned` to `verified`.
