# ADR 0001: Web Runtime

Specification status: accepted target decision  
Implementation status: pinned; React installation deferred to CF-18  
Last reviewed: 2026-07-19  
Release authority: [`../DELIVERY.md`](../DELIVERY.md)

## Context

The current workstation is a client-only Vite prototype. R2 requires a component runtime without introducing server rendering or changing accepted shell behavior during the foundation release.

## Decision

Use React 19.2.7 and React DOM 19.2.7 with Vite 8.1.5. Use Vite only for the client application; do not introduce Next.js, server rendering, or a second build system.

| Package     | Version | SPDX license | npm integrity                                                                                     |
| ----------- | ------- | ------------ | ------------------------------------------------------------------------------------------------- |
| `react`     | 19.2.7  | MIT          | `sha512-HNe9WslTbXmFK8o8cmwgAeJFSBvt1bPdHCVKtaaV+WlAN36mpT4hcRpwbf3fY56ar2oIXzsBpOAiIRHAdY0OlQ==` |
| `react-dom` | 19.2.7  | MIT          | `sha512-t0BRVXvbiE/o20Hfw669rLbMCDWtYZLvmJigy2f0MxsXF+71pxhR3xOkspmsO8h3ZlNzyibAmtCa3l4lYKk6gQ==` |
| `vite`      | 8.1.5   | MIT          | `sha512-7ULLwsCdYx/nRyrpiEwvqb5TFHrMVZyBt+rg/OAXT7rgj/z+DtTDyKFeLAdDkubDVDKD8jOsndmy7m55XcfUsw==` |

Vite 8.1.5 is already installed for `@candleforge/web`; React and React DOM remain documentation pins until CF-18 updates the lockfile.

## Alternatives

- Retain the vanilla Vite shell permanently: rejected because the R2 workstation needs durable component and application state boundaries.
- Next.js or another SSR framework: rejected because the workstation has no server-rendering requirement and would add an unrelated runtime boundary.
- A different client bundler: rejected because the existing Vite workflow is validated and migration cost adds no product value.

## Risks And Fallback

| Risk                                  | Required gate                                | Fallback                                                                   |
| ------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------- |
| Shell or responsive regression        | CF-18 / `API-01`                             | Retain the validated vanilla Vite shell; do not cut over to React.         |
| Bundle or plugin drift                | CF-18 visual, functional, and build evidence | Remove unapproved plugins and remain on the documented Vite baseline.      |
| React state commits stale market data | CF-19 / `API-02`                             | Block API-mode UI adoption until cancellation and stale-result tests pass. |

## Install Policy

CF-18 adds exact versions to `apps/web/package.json`, records resolved lockfile integrity, and proves visual and functional parity. Any replacement requires a superseding ADR.

## Delivery Traceability

- R0 / CF-04: version and license approval
- R2 / CF-18-CF-23: React migration and API cutover
- R11 / CF-89: final dependency provenance audit
