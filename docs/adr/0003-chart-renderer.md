# ADR 0003: Chart Renderer

Specification status: accepted target decision  
Implementation status: pinned; installation deferred to CF-24 proof  
Last reviewed: 2026-07-19  
Release authority: [`../DELIVERY.md`](../DELIVERY.md)

## Context

R3 replaces the static SVG chart with an interactive Canvas renderer while CandleForge retains control of chart state, interactions, accessibility, drawings, and visual design.

## Decision

Use Apache-2.0 licensed ECharts 6.1.0 only behind a CandleForge-owned renderer adapter. Import only required modules. ECharts types, option objects, toolbox controls, default legend, default tooltip chrome, and persisted graphic objects must not escape the adapter.

| Package   | Version | SPDX license | npm integrity                                                                                     |
| --------- | ------- | ------------ | ------------------------------------------------------------------------------------------------- |
| `echarts` | 6.1.0   | Apache-2.0   | `sha512-q0yaFPggC9FUdsWH4blavRWFmxdrIodbkoKNAjJudAI6CA9gNPxHtV2RcZNEepZVlk4yvBYkOkbk6HIVpIyHZA==` |

The distribution NOTICE and the exact modular import set are acceptance artifacts, not yet implementation evidence.

## Alternatives

- Custom Canvas renderer: retained as the approved fallback if the proof gate fails.
- Retain static SVG: rejected as the final renderer because it cannot meet persistent interactive chart requirements.
- TradingView libraries or assets: excluded by product scope and originality requirements.

## Risks And Fallback

| Risk                                                        | Required gate           | Fallback                                              |
| ----------------------------------------------------------- | ----------------------- | ----------------------------------------------------- |
| UTC gaps, midpoint candles, or viewport invariants fail     | CF-24 proof             | Keep the renderer port and implement custom Canvas.   |
| Bundle, memory disposal, or update budget fails             | CF-24 and R3 `CHART-10` | Reject ECharts integration; do not weaken the budget. |
| Coordinate or event bridge cannot support semantic drawings | CF-24 and CF-28         | Reject ECharts adapter before drawing integration.    |
| License or NOTICE evidence is incomplete                    | CF-24 / `CHART-12`      | Do not ship ECharts; use the custom Canvas path.      |

## Install Policy

CF-24 installs exactly 6.1.0, records the resolved lockfile integrity and distribution NOTICE, and runs the bounded proof before any product renderer integration.

## Delivery Traceability

- R0 / CF-04: version and license approval
- R3 / CF-24: renderer proof and go/no-go decision
- R3 / CF-25-CF-32: adapter, interaction, performance, and removal work
- R11 / CF-89: final license and originality audit
