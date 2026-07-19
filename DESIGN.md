# CandleForge Design System

Specification status: authoritative  
Implementation status: target design; current shell is partial  
Last reviewed: 2026-07-19  
Release authority: [`docs/DELIVERY.md`](docs/DELIVERY.md)

## Theme

Dark analytical workstation. The physical scene is a researcher reviewing market structure and historical strategy evidence during a sustained desktop session in a dim, quiet environment. The display must stay legible, compact, and stable for extended analysis.

## Color Strategy

Restrained. Neutral graphite surfaces carry the application. Copper or amber is reserved for current selection and primary operational actions. Blue communicates links and neutral informational actions. Green communicates bullish or successful states; red communicates bearish or destructive states. Green and red always pair with text, symbol, or position.

## Tokens

```css
:root {
  --bg: oklch(0.15 0.008 250);
  --surface: oklch(0.18 0.01 250);
  --surface-raised: oklch(0.215 0.012 250);
  --line: oklch(0.31 0.012 250);
  --ink: oklch(0.94 0.008 250);
  --muted: oklch(0.68 0.016 250);
  --accent: oklch(0.68 0.11 65);
  --info: oklch(0.71 0.1 240);
  --positive: oklch(0.72 0.14 150);
  --negative: oklch(0.66 0.16 25);
  --warning: oklch(0.76 0.13 80);
}
```

## Typography

Use the system sans stack for interface copy. Use tabular numerals and stable numeric widths for all prices, quantities, timestamps, and results. Product typography stays compact: 12px metadata, 13px controls, 14px body, and 16px section labels. Use direct operational language, including "Run backtest", "Cancel run", "Add indicator", "Add drawing", "Lock drawing", "Hide drawings", "Save workspace", "Data stale", "Candle incomplete", "Public stream reconnecting", "Insufficient history", "Strategy incompatible", "Alert paused", "Webhook delivery failed", and "Timeframe unsupported".

## Workstation Layout

The top command bar holds product identity, exchange, market, symbol, timeframe, data status, and workspace actions. The far-left drawing rail is a stable compact vertical technical-drawing toolbar anchored beside the chart workspace, distinct from the instrument panel. The left instrument panel contains watchlists, ranked search, results, market movement, and data status. The center chart canvas receives the majority of available space. The right inspector is contextual to the active instrument, indicator, drawing, strategy, alert, marker, or data-quality selection. The bottom dock is resizable and collapsible for strategy results, orders, fills, trades, alerts, webhook deliveries, and diagnostics.

Mobile reduces to chart-first inspection. It does not force the complete desktop toolbar, panels, or tables into a narrow viewport.

## Components And Interaction

Use one-pixel separators, restrained corner radii, compact controls, minimal shadows, and flat or subtly layered surfaces. Do not place every section in a card, nest ordinary cards, use pills for ordinary buttons, wrap every value in a badge, use modals for routine indicator/drawing/strategy configuration, or replace data tables with metric-card collections.

The drawing rail behaves as a compact professional drafting tool: fixed vertical placement, independently authored compact icons, visible selected tool, accessible names, tooltips, keyboard shortcuts, and no decorative animation. It must not imitate TradingView icons or proprietary interaction design. Drawing state is represented in both the chart and a semantic inspector/list.

Persistent failures remain visible in their relevant context; temporary toasts are never their only representation. Avoid decorative gradients, glow effects, glassmorphism, decorative background art, oversized floating palettes, and decorative animation.

## Chart Interaction

ECharts is a rendering dependency, not the product design. CandleForge owns all surrounding controls, readouts, menus, inspector behavior, state, accessibility, and shortcuts. Do not enable ECharts toolbox, stock theme, default legend, or default tooltip chrome.

Required interactions include pointer-centered zoom, drag pan, crosshair inspection, keyboard candle navigation, follow-latest, price autoscale, marker selection, and semantic drawing manipulation. Interactions must remain stable when stream candles update or earlier history is prepended. Chart navigation never starts a market-data request implicitly.

Candles, indicators, drawings, markers, gaps, provisional values, and quality warnings must remain distinguishable without relying only on hue. The chart retains proportional UTC gaps rather than compressing missing intervals.

## Data-Dense Surfaces

Watchlists and reports use aligned rows and semantic tables, not metric-card grids. Exact matches rank before popularity in search. Orders, fills, trades, alert events, and webhook attempts expose their immutable identity and status. Empty, loading, stale, reconnecting, partial, incompatible, and failed states remain local to the affected surface.

## Responsive And Accessible States

Support default, hover, focus, active, disabled, loading, error, empty, selected, stale, incomplete, reconnecting, and incompatible states where relevant. Keep keyboard focus visible. Use reduced motion. Do not rely on color alone for market direction, warnings, data status, or delivery failures.

The chart has a maintained textual summary of its visible range and a keyboard-controlled focused-candle readout. Drawing anchors and marker details have semantic inspector equivalents. Report tables remain usable at 200% zoom. Mobile keeps source, symbol, timeframe, chart inspection, alerts, and diagnostics while moving secondary controls into explicit drawers.

## Originality

- Do not copy TradingView source, icons, assets, screenshots, layouts, shortcut maps, menu structures, or proprietary interaction sequences.
- Use familiar analytical concepts only through independently designed CandleForge controls.
- Record licenses and notices for ECharts, fonts, and icons at pinned versions.
- Never claim TradingView or Pine compatibility.

## Delivery Traceability

- R2 / CF-18 through CF-23: React workstation migration and application state
- R3 / CF-24 through CF-32: interactive chart and volume
- R4 / CF-33 through CF-38: discovery, watchlists, and workspaces
- R5 / CF-39 through CF-44: indicators and panes
- R6 / CF-45 through CF-52: drawing interactions and accessibility
- R7-R10: strategy, report, alert, and portfolio surfaces
- R11 / CF-84 through CF-90: accessibility, performance, security, and release review

Detailed status and acceptance evidence remain in [`docs/DELIVERY.md`](docs/DELIVERY.md) and [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md).
