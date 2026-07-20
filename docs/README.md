# Documentation

Specification status: authoritative index  
Implementation status: active  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Precedence

When documents conflict, use this order:

1. [`../PRODUCT.md`](../PRODUCT.md) defines product scope and exclusions.
2. [`ARCHITECTURE.md`](ARCHITECTURE.md) defines accepted system boundaries and technology direction.
3. Domain specifications define required behavior.
4. [`DELIVERY.md`](DELIVERY.md) defines release sequencing, task IDs, dependencies, and current plan status.
5. [`ACCEPTANCE.md`](ACCEPTANCE.md) defines evidence required to claim completion.
6. [`FEATURES.md`](FEATURES.md) records current evidence-based capability status.
7. Files under [`history/`](history/) are preserved evidence and never current authority.

Planning text does not prove implementation. Source, tests, migrations, runtime evidence, and acceptance records prove implementation.

## Active Documents

| Document                                                         | Authority                                                    |
| ---------------------------------------------------------------- | ------------------------------------------------------------ |
| [`../README.md`](../README.md)                                   | Project entrypoint and current summary                       |
| [`../PRODUCT.md`](../PRODUCT.md)                                 | Scope, users, principles, and exclusions                     |
| [`../DESIGN.md`](../DESIGN.md)                                   | Visual, interaction, responsive, and accessibility system    |
| [`FEATURES.md`](FEATURES.md)                                     | Capability IDs and current status                            |
| [`ARCHITECTURE.md`](ARCHITECTURE.md)                             | Processes, packages, persistence, APIs, and migration        |
| [`MARKET_DATA.md`](MARKET_DATA.md)                               | Exchange adapters, candles, quality, and provenance          |
| [`CHARTING.md`](CHARTING.md)                                     | Interactive chart, volume, indicators, overlays, and markers |
| [`DRAWINGS.md`](DRAWINGS.md)                                     | Technical drawing model and tools                            |
| [`STRATEGIES_AND_BACKTESTING.md`](STRATEGIES_AND_BACKTESTING.md) | Strategies, deterministic tests, batch, and portfolio modes  |
| [`ALERTS_AND_WEBHOOKS.md`](ALERTS_AND_WEBHOOKS.md)               | In-app alerts and secure webhook delivery                    |
| [`SELF_HOSTING_AND_SECURITY.md`](SELF_HOSTING_AND_SECURITY.md)   | Deployment, owner access, secrets, backups, and operations   |
| [`DELIVERY.md`](DELIVERY.md)                                     | OpenCode release plan and task status                        |
| [`ACCEPTANCE.md`](ACCEPTANCE.md)                                 | Completion and release gates                                 |
| [`CI.md`](CI.md)                                                 | CI workflow, local parity commands, and remote merge policy  |
| [`adr/README.md`](adr/README.md)                                 | Approved technology decisions and dependency pins            |
| [`evidence/README.md`](evidence/README.md)                       | Task and release validation evidence                         |
| [`history/README.md`](history/README.md)                         | Archived-document manifest                                   |

## Status Vocabulary

| Status        | Meaning                                                               |
| ------------- | --------------------------------------------------------------------- |
| `implemented` | Code exists, but all release gates may not yet be met                 |
| `partial`     | A useful subset exists                                                |
| `verified`    | Required acceptance evidence is recorded and passing                  |
| `planned`     | Approved target behavior with no implementation claim                 |
| `blocked`     | Approved behavior cannot proceed until a named dependency is resolved |
| `deferred`    | Intentionally outside the current release                             |
| `excluded`    | Product non-goal                                                      |
| `historical`  | Preserved evidence that is not current authority                      |

## OpenCode Documentation Rule

Before implementing a release, OpenCode must:

1. Read this index, `PRODUCT.md`, `DESIGN.md`, `FEATURES.md`, `DELIVERY.md`, `ACCEPTANCE.md`, and affected domain documents.
2. Update `DELIVERY.md` with task scope, dependencies, entry criteria, and expected evidence.
3. Update `FEATURES.md` without claiming implementation prematurely.
4. Update affected domain specifications and their `Delivery Traceability` sections.
5. Update `README.md` and this index when commands, structure, or document authority changes.
6. Stop for documentation review before changing implementation files.

After implementation, OpenCode records validation evidence and updates statuses only when acceptance criteria pass. The complete release plan is maintained once in `DELIVERY.md`; other documents include relevant task references to prevent contradictory copies.

## Delivery Traceability

- R0 / CF-00-CF-01: establish the documentation system and validated Git baseline
- R0 / CF-02: npm workspace migration verified; capability status remains unchanged
- R0 / CF-03: shared contract and compatibility bridge verified
- R0 / CF-04: technology ADR and dependency approval verified
- R0 / CF-05: CI validation and required-check enforcement verified
- R1 / CF-06: CandleV2 and stable-instrument contract migration verified
- Every release R1-R11: update active documents before implementation
- R11 / CF-89: final acceptance audit against this precedence model
