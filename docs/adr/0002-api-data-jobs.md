# ADR 0002: API, Data, And Jobs

Specification status: accepted target decision  
Implementation status: pinned; installation deferred to R1  
Last reviewed: 2026-07-19  
Release authority: [`../DELIVERY.md`](../DELIVERY.md)

## Context

R1 moves authoritative market data out of browser memory into a self-hosted API, PostgreSQL persistence, and durable worker jobs. The implementation must avoid an unnecessary Redis dependency and preserve explicit database constraints and queue ownership.

## Decision

Use Fastify 5.10.0 for REST and browser WebSocket APIs, PostgreSQL 18.4 for durable state, Kysely 0.29.4 for typed query composition, and pg-boss 12.26.1 for PostgreSQL-backed jobs. PostgreSQL is pinned to the current supported 18.x minor release as of 2026-07-19; its container image digest is deferred until CF-84.

| Component  | Version | SPDX license | Registry integrity or official source                                                                                         |
| ---------- | ------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `fastify`  | 5.10.0  | MIT          | `sha512-A9L0ziuWGQHgEEVgF3davQ9vbD93IuX+lo2IsxapQmu5b/Y/ynn9m9K5JHt9dvyJXOFc5iN0Zk5GHEOqnzhWjg==`                             |
| PostgreSQL | 18.4    | PostgreSQL   | [PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/) confirms 18.4 is supported through 2030-11-14. |
| `kysely`   | 0.29.4  | MIT          | `sha512-y5mVgQNkMbs1eK9Xyc0pmNdabN2wHhRYY/5r4W5HrUT1rYCEPeVNSj1RUJeSDKT3U0p+mXCvLgkrFuIafYI6BA==`                             |
| `pg-boss`  | 12.26.1 | MIT          | `sha512-Naj3pwc0CFKZJ77v24m6oAYRf3w22pGdfIT3bjC0YZU4yszRGPJ+XyAssYA+EbyxmniJzCFLZWcL9OEqnJWmuQ==`                             |

`pg-boss` requires Node.js >=22.12.0; the validated Node.js 24.14.1 runtime satisfies that requirement. The PostgreSQL driver package is selected and pinned with CF-14 because it is an implementation detail of the approved Kysely boundary, not a substitute decision.

## Alternatives

- Express or Nest: rejected because Fastify provides the needed typed plugin model without a larger application framework.
- SQLite: rejected because the target needs durable concurrent worker ownership, notifications, and PostgreSQL operations evidence.
- Prisma, Drizzle, or raw SQL only: rejected because Kysely keeps SQL and migrations explicit without introducing a second model layer.
- BullMQ plus Redis or Temporal: rejected because pg-boss uses the approved database and avoids adding Redis before measured need.

## Risks And Fallback

| Risk                                          | Required gate                   | Fallback                                                                              |
| --------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------- |
| API schema or browser reconciliation mismatch | CF-17 / `DATA-12`               | Block API cutover and retain browser-provider mode only as temporary parity evidence. |
| Migration, constraint, or concurrency failure | CF-14 / `DATA-10`               | Keep market data in prototype memory; do not claim durable persistence.               |
| Queue contention, retries, or lease failure   | CF-14-CF-15 worker fixtures     | Block durable job adoption; do not add Redis without a new ADR.                       |
| PostgreSQL major-upgrade incompatibility      | CF-85 upgrade and restore drill | Use documented dump, restore, or `pg_upgrade`; do not replace the database silently.  |

## Install Policy

CF-14 installs exact package versions, records lockfile integrity and a PostgreSQL container digest, then proves disposable-database migrations. CF-17 installs Fastify only when validated market routes and browser fanout are added.

## Delivery Traceability

- R0 / CF-04: version and license approval
- R1 / CF-14-CF-17: persistence, worker, API, and fanout implementation
- R10 / CF-84-CF-85: deployment image digest, backups, upgrades, and restore evidence
- R11 / CF-89: final dependency provenance audit
