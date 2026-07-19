# Architecture Decision Records

Specification status: authoritative R0 decision index  
Implementation status: CF-04 decision baseline verified  
Last reviewed: 2026-07-19  
Release authority: [`../DELIVERY.md`](../DELIVERY.md)

These ADRs approve exact target versions before their named implementation tasks. An approved pin is not an installation claim. Only packages already present in `package-lock.json` have local install evidence; later task evidence must record the exact resolved lockfile integrity, runtime, and acceptance result.

## Approved Baseline

| Component           | Version | License    | Evidence state                                                  |
| ------------------- | ------- | ---------- | --------------------------------------------------------------- |
| React and React DOM | 19.2.7  | MIT        | Registry pin; install deferred to CF-18                         |
| Vite                | 8.1.5   | MIT        | Installed and lockfile-verified                                 |
| Fastify             | 5.10.0  | MIT        | Registry pin; install deferred to CF-17                         |
| PostgreSQL          | 18.4    | PostgreSQL | Official supported-minor record; image digest deferred to CF-84 |
| Kysely              | 0.29.4  | MIT        | Registry pin; install deferred to CF-14                         |
| pg-boss             | 12.26.1 | MIT        | Registry pin; install deferred to CF-14                         |
| ECharts             | 6.1.0   | Apache-2.0 | Registry pin; install and NOTICE proof deferred to CF-24        |
| Zod                 | 4.4.3   | MIT        | Installed and lockfile-verified                                 |
| decimal.js          | 10.6.0  | MIT        | Registry pin; install deferred to CF-08                         |

## Rules

- Install the exact pinned version, never a range, during its named task.
- Record npm tarball integrity at installation. PostgreSQL records an immutable container-image digest at deployment work.
- A pin changes only through a superseding ADR with updated alternatives, risk analysis, and fallback gate.
- SPDX declarations and registry metadata are R0 evidence, not the final SBOM, NOTICE, or transitive-license audit required by R11.

## Records

- [`0001-web-runtime.md`](0001-web-runtime.md): React, React DOM, and Vite
- [`0002-api-data-jobs.md`](0002-api-data-jobs.md): Fastify, PostgreSQL, Kysely, and pg-boss
- [`0003-chart-renderer.md`](0003-chart-renderer.md): ECharts renderer decision
- [`0004-contracts-and-decimals.md`](0004-contracts-and-decimals.md): Zod and decimal.js

## Delivery Traceability

- R0 / CF-04: version, license, alternative, risk, and fallback approval
- R1 / CF-08, CF-14-CF-17: decimal, persistence, worker, and API implementation evidence
- R2 / CF-18: React migration evidence
- R3 / CF-24: ECharts proof and renderer decision
- R11 / CF-89: SBOM, NOTICE, and final license/provenance audit
