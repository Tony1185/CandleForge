# Technical Drawings

Specification status: authoritative target  
Implementation status: planned; current toolbar exposes truthful unavailable states  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Scope

CandleForge provides independently designed technical drawing tools over the chart. It does not import TradingView drawing code, icons, serialized formats, or proprietary interaction sequences.

Initial tools:

- Pointer and selection
- Crosshair inspection
- Trend line
- Ray
- Horizontal line
- Vertical line
- Rectangle
- Fibonacci retracement
- Text annotation
- Price note
- Price and date measurement
- Eraser

## Domain Model

```ts
type DrawingPoint = {
  timeUtcMs: number;
  price: DecimalString;
};

type Drawing = {
  id: string;
  schemaVersion: number;
  workspaceId: string;
  chartInstanceId: string;
  scope: DrawingScope;
  kind: DrawingKind;
  points: readonly DrawingPoint[];
  style: DrawingStyle;
  visible: boolean;
  locked: boolean;
  layer: number;
  revision: number;
  createdAtUtcMs: number;
  updatedAtUtcMs: number;
};
```

Coordinates are semantic UTC and decimal price, never viewport pixels. Candle updates, history prepends, resize, zoom, pan, indicators, and timeframe changes never mutate anchors.

## Scope

Every drawing pins exchange, market, instrument, and data-source context. Timeframe scope is one of:

- `all`: display on every timeframe for the same market identity
- `exact`: display only on the saved timeframe
- `higher-or-equal`: display only when the target fixed-duration relationship is valid

Calendar timeframes require explicit compatibility rules. No drawing silently appears on another exchange, market, or instrument.

## Rendering

Persistent drawings render on a CandleForge-owned Canvas layer above the ECharts study and marker layers. A transient Canvas layer renders creation previews, handles, snap guides, and selections. ECharts graphic objects are never persisted.

The chart renderer exposes only coordinate projection and inverse-projection through a renderer-independent port. Drawing geometry and hit testing remain in the `drawings` package.

## Interaction States

```text
idle
creating
selecting
dragging-anchor
dragging-body
resizing
editing-text
measuring
cancelled
```

Pointer capture is released on completion, cancellation, blur, and unmount. Escape cancels the current transient operation. Locked drawings ignore destructive commands. Delete removes selected unlocked drawings through an accessible confirmation policy. Magnet modes snap only during interaction and never rewrite an existing anchor because candle data changed.

## Commands And History

Every committed mutation is a serializable command containing the affected IDs, prior revisions, and reversible payload. Per-workspace undo and redo stacks contain committed drawing commands only.

Supported operations:

- Create, select, move, resize, and delete
- Duplicate
- Lock and unlock
- Hide and show
- Reorder layer
- Edit text and style
- Change timeframe scope
- Undo and redo

The database stores current drawing state and append-only revisions. Optimistic conflicts are visible; concurrent or stale revisions are never silently overwritten.

## Persistence And Exchange

Workspace restoration loads drawings exactly once and filters them by explicit scope. Schema migrations are pure codecs with frozen fixtures.

Initial import and export support CandleForge JSON only. Import validates schema version, identifiers, scope, coordinate limits, text lengths, style tokens, and object-count limits. Unknown or corrupt objects are rejected with item-level evidence; valid objects are not silently discarded.

No external-platform drawing format is promised.

## Accessibility

- Every tool has an accessible name, tooltip, visible selected state, and keyboard path.
- A semantic drawing list mirrors visible drawing identity and state.
- The inspector exposes exact UTC and price anchors, scope, visibility, lock state, and style.
- Keyboard users can select, move by documented increments, edit, lock, hide, reorder, and delete.
- Selection, lock, hidden, warning, and invalid-scope states do not rely only on color.
- Text content remains semantic rather than painted-only information.

## Performance

- Only visible drawing geometry is projected.
- Hit regions are spatially indexed after measured need.
- Base chart updates do not redraw unchanged drawing geometry.
- Selection and transient edits redraw only affected layers.
- Limits on visible drawings and import size are documented and tested.
- WebGL is considered only after Canvas measurement proves a concrete need.

## Acceptance Summary

- Anchors survive candle updates, resize, pan, zoom, history prepend, reload, and valid timeframe changes.
- Undo followed by redo restores byte-equivalent semantic state.
- Locked drawings cannot be mutated accidentally.
- Drawings never cross source scope silently.
- Imported objects are validated before persistence.
- Semantic list and inspector remain equivalent to chart state.
- No TradingView assets, serialization, or copied interaction specifications enter the repository.

## Delivery Traceability

- R3 / CF-25 and CF-28: renderer-independent coordinate and viewport ports
- R4 / CF-36-CF-38: workspace persistence needed by drawings
- R6 / CF-45: contracts, scope, and codecs
- R6 / CF-46: geometry, hit testing, and Canvas layers
- R6 / CF-47-CF-48: initial tool implementations
- R6 / CF-49: selection, lock, hide, and layers
- R6 / CF-50: commands, undo/redo, and durable revisions
- R6 / CF-51: import/export and schema migrations
- R6 / CF-52: accessibility, E2E, performance, and originality review
- R11 / CF-87-CF-89: final accessibility and provenance gates

Drawing scope changes require updates here, in [`DESIGN.md`](../DESIGN.md), `FEATURES.md`, `DELIVERY.md`, and `ACCEPTANCE.md` before OpenCode edits implementation files.
