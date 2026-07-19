# Self-Hosting And Security

Specification status: authoritative target  
Implementation status: planned  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Deployment Scope

The initial supported deployment is one CandleForge instance for one owner. It runs:

- Static React/Vite web assets
- Fastify API and browser WebSocket service
- PostgreSQL
- Ingestion, alert, and webhook worker
- Backtest and report worker, optionally as a separate process
- TLS reverse proxy or equivalent deployment edge

Container deployment is the primary documented path. Native development remains supported. Production provider and alert workers must continue running while the browser is closed.

PostgreSQL 18.4, Fastify 5.10.0, Kysely 0.29.4, and pg-boss 12.26.1 are approved target pins in [`adr/0002-api-data-jobs.md`](adr/0002-api-data-jobs.md). They are not installed or deployment-ready until their R1 and R10 acceptance gates pass.

## Single-Owner Identity

- One owner principal, no public registration, invitations, teams, or collaboration
- First-run setup uses a one-time local setup token
- Owner password is stored with an approved memory-hard password hash
- Authenticated sessions use secure, HTTP-only, same-site cookies
- State-changing requests require CSRF protection where browser semantics require it
- Login, setup, reset, and sensitive configuration are rate-limited and audited
- Password reset is a local administrative operation, not an email workflow
- API and WebSocket authorization use the same owner identity
- Health endpoints expose no sensitive configuration or data

Remote exposure requires owner authentication and TLS. Binding without authentication to a non-loopback interface is rejected or requires an explicit unsafe-development override that cannot be mistaken for production.

## Configuration And Secrets

Configuration is validated at process startup. Required secret material includes:

- Database credentials
- Session-signing or encryption keys
- Webhook master encryption key
- Initial setup token when uninitialized

Secrets are supplied through environment or an approved secret mount, never committed, emitted in logs, returned by diagnostics, or included in exports. `.env.example` contains names and safe descriptions only.

The webhook master key remains outside PostgreSQL. Rotation follows a versioned re-encryption procedure with backup and rollback evidence. Exchange credentials do not exist because all provider integration is public and read-only.

## Network Boundaries

- Browser connects only to the CandleForge origin after R2 cutover.
- Worker connects only to allowlisted public Binance and OKX endpoints plus validated owner webhook destinations.
- PostgreSQL is not publicly exposed.
- API and workers run with least-privilege database roles where practical.
- Webhook egress applies [`ALERTS_AND_WEBHOOKS.md`](ALERTS_AND_WEBHOOKS.md) destination controls.
- Reverse-proxy headers are trusted only from configured proxies.
- CORS defaults to the CandleForge origin.
- Content Security Policy removes provider origins after browser cutover.

## Data Retention

Retention is explicit for:

- Instrument and source revisions
- Incomplete and final candle revisions
- Quality evidence and provider connection events
- Snapshot-referenced candles
- Workspace and drawing revisions
- Strategy artifacts and validation evidence
- Backtest records and report artifacts
- Alert events and webhook attempts
- Audit events and operational logs

Snapshot-referenced revisions and report identities cannot be deleted by ordinary retention. Cleanup is bounded, observable, and dry-run capable. Destructive administrative operations require backups and explicit confirmation.

## Backup And Restore

Supported backups include PostgreSQL data and deployment configuration metadata, excluding plaintext secrets. Procedures cover:

- Scheduled logical or physical backup appropriate to deployment size
- Encryption and access control
- Retention and integrity verification
- Restore into an isolated validation environment
- Schema and runtime compatibility checks
- Webhook-key availability and post-restore secret validation
- Recovery-point and recovery-time evidence

A release is not self-hosting-ready until a clean-instance restore drill reproduces workspaces, drawings, snapshots, reports, alerts, and delivery history without identity corruption.

## Migrations And Upgrades

- Database migrations are ordered, reviewed, and tested against supported previous versions.
- Application startup refuses an unknown or newer schema.
- Long data migrations run as explicit jobs with progress and restart safety.
- Workspace, drawing, strategy, alert, and report schemas carry versions and pure codecs where applicable.
- Upgrade documentation includes backup, compatibility, migration, health check, and rollback guidance.
- Downgrade is never claimed unless explicitly tested.

## Process Isolation And Availability

Ingestion and alert roles are isolated from CPU-heavy backtests. Queue limits prevent research jobs from exhausting provider, database, memory, or CPU resources. Processes support graceful shutdown, lease recovery, bounded retries, and health/readiness probes.

Availability is best-effort self-hosted operation, not an external SLA. The UI exposes ingestion lag, stale data, worker failures, queue age, and alert pauses rather than hiding outages.

## Observability

Structured logs and bounded metrics cover:

- API request class, latency, and errors
- Browser WebSocket connection and reconciliation
- Provider connection state and ingestion lag
- Database and queue health
- Backtest queue, duration, cancellation, and failures
- Alert evaluation lag
- Webhook queue, latency, retries, and failures
- Backup, cleanup, migration, and restore jobs

Logs exclude credentials, cookies, authorization values, signing keys, complete webhook URLs with sensitive query values, payload bodies, untrusted response bodies, and unnecessary market payloads. Diagnostic exports are schema-validated and redacted.

## Security Controls

- Dependency lockfile, vulnerability review, SBOM, and license inventory
- Secret scanning and forbidden-private-endpoint tests
- Input, import, export, and persisted-schema validation
- Content Security Policy and secure response headers
- Session, CSRF, rate-limit, and WebSocket-origin tests
- SQL parameterization and migration constraints
- Webhook SSRF, redirect, DNS rebinding, timeout, and size tests
- Audit evidence for security-sensitive mutations
- Least-privilege container users and filesystem permissions
- No live-trading, private-provider, or arbitrary-code pathways

## Local Development

The target local stack uses a documented containerized PostgreSQL service and separately runnable web, API, and worker processes. Future commands are introduced by R0-R2 and must not be treated as available before implementation.

Test fixtures never contain real secrets. Live provider smoke tests are optional and separated from deterministic CI. Webhook integration tests use controlled local fixtures that cannot weaken production destination policy.

## Incident And Recovery Runbooks

Runbooks cover:

- Provider outage or semantic change
- Stream flapping and reconciliation backlog
- Database unavailable or storage full
- Worker crash or stuck lease
- Backtest queue overload
- Alert evaluation lag
- Webhook delivery abuse or leaked endpoint secret
- Owner credential reset
- Failed migration
- Backup restoration
- Corrupt workspace or drawing revision

Each runbook identifies detection, containment, recovery, validation, and evidence retention.

## Delivery Traceability

- R0 / CF-04: dependency, database, queue, numeric, and deployment ADRs
- R1 / CF-14-CF-17: durable storage, worker, API, and health foundations
- R2 / CF-23: remove browser-provider network access
- R9 / CF-80-CF-83: encrypted webhook endpoints and egress security
- R10 / CF-84: container deployment, TLS, owner setup, sessions, CSRF, and network policy
- R10 / CF-85: retention, migrations, backups, restore, and upgrade flow
- R10 / CF-86: observability, health, operations, and incident runbooks
- R11 / CF-89-CF-90: security, SBOM, license, originality, and final release audit

Operations or security changes require updates here, in `ARCHITECTURE.md`, `ALERTS_AND_WEBHOOKS.md`, `DELIVERY.md`, `ACCEPTANCE.md`, and both READMEs before implementation.
