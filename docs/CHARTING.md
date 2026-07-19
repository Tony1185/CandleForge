# Charting And Indicators

Specification status: authoritative target  
Implementation status: static SVG prototype; interactive engine planned  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Scope

The chart is the primary analytical surface. It renders validated source-scoped candles, volume, indicators, strategy visualizations, historical research markers, alert evidence, data-quality evidence, and CandleForge drawings.

ECharts 6.1.0 is the approved target renderer only through a CandleForge-owned adapter for Canvas lifecycle, device-pixel ratio, axes, grids, clipping, candlesticks, bars, lines, and low-level hit events. CandleForge owns state, viewport semantics, calculations, overlays, drawings, accessibility, controls, styling, and interaction policy. The exact license, alternatives, risks, and fallback gates are in [`adr/0003-chart-renderer.md`](adr/0003-chart-renderer.md).

Do not enable ECharts toolbox, stock theme, default legend, default tooltip UI, indicator formulas, or persisted graphic objects.

## Proof Gate

Before production integration, a bounded ECharts proof must verify:

- Continuous UTC spacing and proportional missing intervals
- Midpoint candle placement and stable candle widths
- Earlier-history prepend without viewport movement
- Same-candle replacement without viewport reset
- New-candle follow-latest behavior
- Pixel-to-time and pixel-to-price conversion for drawing anchors
- Multiple synchronized panes
- Modular bundle size, memory disposal, and update performance
- License and NOTICE obligations at the pinned version

If any critical gate fails, keep the renderer port and replace only the adapter with custom Canvas. Domain and persistence contracts must not contain ECharts types.

## Module Boundaries

```text
chart-core/
  contracts
  projection
  viewport
  scales
  panes
  controller
  scheduler
  accessibility
  overlays
  markers
  renderer-port

apps/web/chart/renderers/echarts/
  runtime
  option-builder
  event-bridge
  theme
```

The controller receives immutable source revisions. It owns no REST calls, provider sockets, catalogs, or reconciliation.

## Input Contract

```ts
type ChartDataUpdate = {
  seriesKey: string;
  revision: number;
  candles: readonly CandleV2[];
  issues: readonly DataQualityIssue[];
  origin: 'historical_rest' | 'public_stream' | 'reconciled_rest';
  tickSize: DecimalString;
  timeframe: TimeframeDefinition;
};
```

Mixed series, invalid decimals, unsafe timestamps, and regressing revisions are rejected before projection. Authoritative decimal strings convert to finite numbers only at the renderer boundary.

## Viewport

```ts
type ViewportState = {
  fromUtcMs: number;
  toUtcMs: number;
  price: {
    mode: 'auto' | 'manual';
    scale: 'linear' | 'log';
    minimum?: DecimalString;
    maximum?: DecimalString;
  };
  followLatest: boolean;
};
```

Rules:

- Initial load fits a bounded latest range with right padding.
- UTC gaps retain real elapsed width.
- Manual pan disables follow-latest.
- Appends move the viewport only when follow-latest is active.
- Replacing a forming candle never moves the viewport.
- Prepending history preserves the prior left anchor's screen coordinate.
- Resize preserves semantic UTC and price domains.
- Visible valid candles and visible price overlays determine automatic price range.
- Log scale rejects non-positive domains.
- Viewport persistence is keyed by full chart and series identity.

Chart pan, zoom, and crosshair never cause implicit market-data requests. Earlier history is an explicit user or controlled prefetch action with visible state.

## Interaction

Pointer behavior:

- Drag pans in cursor mode.
- Wheel and pinch zoom around pointer time.
- Hover displays CandleForge-owned crosshair and readout.
- Marker click selects semantic evidence in the inspector.
- Drawing mode delegates pointer capture to the drawing layer.
- Price-axis interaction changes manual range without mutating data.

Keyboard behavior on a focused chart:

- Left and Right move the focused candle.
- Shift+Left and Shift+Right pan a meaningful range.
- Plus and Minus zoom around the focused candle.
- Home and End move to range boundaries.
- `A` restores price autoscale.
- `F` restores follow-latest.
- Enter opens focused marker or drawing details.
- Escape cancels the active transient operation.

Exact shortcuts may change through accessibility testing, but they remain independently specified and documented.

## Panes

- Price pane: candles, price overlays, strategy overlays, drawings, and markers
- Volume pane: explicit volume unit, Volume SMA, and relative volume
- Oscillator panes: RSI, MACD, ATR, and future compatible studies
- Shared UTC crosshair and aligned time axis
- Independently scalable value axes
- Resizable pane boundaries persisted in workspaces
- Reduced mobile pane count with explicit access to hidden studies

## Volume

The default volume series is a comparable provider field selected by policy, preferably quote volume when both providers supply it. Users can select available base, quote, or contract volume. Every label and tooltip identifies the unit.

Initial volume studies:

- Volume SMA
- Relative volume over a configurable contiguous lookback
- Up/down direction with text and non-color distinction

Taker split may be displayed only when the source provides valid fields. Volume profile and trade delta require separately approved trade-level ingestion and are not inferred from candle volume.

## Indicator Contract

```ts
type IndicatorDefinition = {
  id: string;
  version: number;
  title: string;
  placement: 'price' | 'pane' | 'volume';
  parameters: readonly ParameterDefinition[];
  requiredFields: readonly CandleField[];
  warmup: (parameters: Record<string, unknown>) => number;
  plots: readonly PlotDefinition[];
};
```

Indicator calculations are renderer- and framework-independent. Every definition has full-history and incremental behavior, versioned formulas, input validation, warm-up policy, missing-data behavior, and golden fixtures.

Rules:

- Results align to candle open times.
- Warm-up output is `null`, never zero.
- Invalid candles and gaps break continuity.
- A forming candle may produce an explicitly provisional display value.
- Provisional values cannot become historical backtest evidence.
- Full and incremental results must be equivalent.
- Cache keys include full series identity, definition version, parameters, and input revision.
- Stale calculations are discarded by revision.
- Browser analysis and worker backtests use the same package.

Initial indicators:

| Indicator       | Default                     | Placement     |
| --------------- | --------------------------- | ------------- |
| Volume SMA      | 20                          | Volume        |
| Relative volume | 20                          | Volume        |
| SMA             | 20 close                    | Price         |
| EMA             | 20 close                    | Price         |
| Bollinger Bands | 20, 2 population deviations | Price         |
| RSI             | Wilder 14                   | Separate pane |
| MACD            | 12, 26, 9                   | Separate pane |
| ATR             | Wilder 14                   | Separate pane |
| VWAP            | explicit UTC session policy | Price         |

## Overlays And Markers

Renderer-independent overlays use semantic UTC and decimal price coordinates. Sources include system state, quality evidence, strategies, backtest records, alerts, and drawings.

Layer order:

1. Grid and missing-data bands
2. Volume
3. Candles
4. Indicators
5. Strategy visualizations
6. Last price and system overlays
7. Quality, alert, order, fill, and trade markers
8. Persistent drawings
9. Transient crosshair and drawing handles
10. HTML readout and inspector

Same-time markers aggregate visibly without losing individual semantic records. Historical order and trade markers always identify their backtest run and never imply live execution.

## Accessibility

- The chart host is keyboard focusable.
- A maintained summary describes the visible range, source, timeframe provenance, origin, range, gaps, marker counts, volume unit, latest candle, and active studies.
- A focused-candle row exposes OHLCV and indicator values visually and to assistive technology.
- Pointer crosshair movement is not announced continuously; keyboard movement is.
- Markers and drawings have semantic inspector/list equivalents.
- Up/down, provisional, stale, warning, and error states do not rely only on color.
- Forced colors, reduced motion, 200% zoom, and mobile diagnostics are tested.

## Performance Budgets

Reference targets for one chart:

- 20,000 loaded candles without per-candle DOM nodes
- Approximately 2,000 visible candles
- Volume plus up to 10 indicator plots
- 500 visible markers
- Stream update p95 below 50 ms
- Ordinary pan/zoom frame p95 below 24 ms on reference desktop hardware
- Resize p95 below 100 ms
- No idle repainting
- Stable memory after repeated symbol and timeframe resets

Targets are measured and recorded before they become release claims.

## Delivery Traceability

- R3 / CF-24: ECharts proof and license gate
- R3 / CF-25-CF-30: controller, rendering, viewport, interaction, quality, and accessibility
- R3 / CF-31: richer source-aware volume
- R3 / CF-32: SVG removal and performance gate
- R5 / CF-39-CF-44: indicator contracts, formulas, UI, persistence, and parity
- R6 / CF-45-CF-52: drawing layer integration
- R7 / CF-55 and CF-65: strategy overlays and historical markers
- R11 / CF-87-CF-88: cross-browser, accessibility, and performance validation

Chart or indicator scope changes require pre-implementation updates to this document, `FEATURES.md`, `DELIVERY.md`, and `ACCEPTANCE.md`.
