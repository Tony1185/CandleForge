# ADR 0004: Contracts And Decimal Arithmetic

Specification status: accepted target decision  
Implementation status: Zod installed; decimal.js installation deferred to CF-08  
Last reviewed: 2026-07-19  
Release authority: [`../DELIVERY.md`](../DELIVERY.md)

## Context

Boundary validation must be shared without framework coupling, and authoritative market or research arithmetic must not rely on JavaScript binary floating point. CF-03 already establishes V1 Zod contracts; CF-08 owns the arithmetic migration.

## Decision

Use Zod 4.4.3 for versioned boundary schemas and decimal.js 10.6.0 for authoritative decimal arithmetic. Store and transport canonical decimal strings. Binary `Number` remains limited to validated transient chart projections until CF-08 proves the replacement.

| Package      | Version | SPDX license | npm integrity                                                                                     |
| ------------ | ------- | ------------ | ------------------------------------------------------------------------------------------------- |
| `zod`        | 4.4.3   | MIT          | `sha512-ytENFjIJFl2UwYglde2jchW2Hwm4GJFLDiSXWdTrJQBIN9Fcyp7n4DhxJEiWNAJMV1/BqWfW/kkg71UDcHJyTQ==` |
| `decimal.js` | 10.6.0  | MIT          | `sha512-YpgQiITW3JXGntzdUmyUR1V812Hn8T1YVXhCu+wO3OpS4eU9l4YdD3qjyiKdV6mvV29zapkMeD390UVEf2lkUg==` |

Zod 4.4.3 is installed by `@candleforge/contracts`. decimal.js remains a documentation pin until CF-08 records its resolved lockfile integrity and arithmetic fixtures.

## Alternatives

- TypeBox or Valibot: rejected because Zod is already validated by CF-03 and provides the required shared schema boundary.
- `big.js` or `bignumber.js`: rejected pending evidence because decimal.js is selected for CF-08's explicit rounding and serialization policy.
- Native `Number` for authority: rejected because rounding, aggregation, and research reproducibility require decimal semantics.

## Risks And Fallback

| Risk                                                        | Required gate                                       | Fallback                                                                                        |
| ----------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Schema migration breaks V1 payloads or leaks business rules | CF-03 / `CONTRACT-01` and future migration fixtures | Preserve V1 fixtures and add a superseding schema version; never silently reinterpret payloads. |
| Browser bundle impact from runtime validation               | R11 / `PERF-01`                                     | Move validation to the narrowest required boundary only after preserving contract fixtures.     |
| Decimal rounding or serialization drift                     | CF-08 / `DATA-04`                                   | Block authoritative arithmetic migration; retain documented prototype limitations.              |
| Global decimal configuration changes results                | CF-08 golden fixtures and runtime-version records   | Reject the configuration and pin an explicit replacement policy.                                |

## Install Policy

CF-03's Zod lockfile entry is current evidence. CF-08 installs decimal.js 10.6.0 exactly, records lockfile integrity, and proves canonical decimal arithmetic before its use becomes authoritative.

## Delivery Traceability

- R0 / CF-03: versioned Zod contracts
- R0 / CF-04: version and license approval
- R1 / CF-08: decimal arithmetic migration and golden fixtures
- R11 / CF-89: final license and dependency provenance audit
