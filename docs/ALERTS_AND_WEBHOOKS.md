# Alerts And Webhooks

Specification status: authoritative target  
Implementation status: planned  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Scope

CandleForge evaluates durable source-scoped alert rules while the browser is closed. Every triggered event appears in the in-app alert center and may be delivered to configured HTTPS webhook endpoints.

Initial alert sources:

- Price conditions
- Indicator conditions
- Versioned strategy signals
- Data-quality and source-health conditions

Alerts observe public market and research state only. They do not place orders or invoke private exchange APIs.

## Rule Model

```ts
type AlertRule = {
  id: string;
  revision: number;
  name: string;
  source: SeriesIdentity;
  condition: AlertCondition;
  evaluation: {
    candles: 'final_only' | 'allow_incomplete';
    staleData: 'pause' | 'evaluate_with_warning';
    frequency: 'once' | 'once_per_bar' | 'on_transition';
  };
  destinationIds: string[];
  enabled: boolean;
};
```

Conditions use a validated versioned JSON AST, not arbitrary expressions or user code. Definitions pin indicator or strategy versions and validated parameters. A rule revision is immutable once it creates an event.

Defaults:

- Final candles only
- Pause on stale or unresolved source identity
- Emit on false-to-true transition
- Exact exchange, market, instrument, timeframe, and data source
- No retroactive notification unless explicitly requested by a separately versioned evaluation mode

## Evaluation

The worker owns evaluation. Each rule has a durable watermark containing the last evaluated source revision and condition state. Evaluation and event creation occur transactionally or through an idempotent equivalent.

Event deduplication key:

```text
hash(ruleRevisionId, seriesId, evaluationCandleOpenTime, transition)
```

On restart, the worker resumes from the watermark, reconciles missed source revisions, and does not duplicate existing events. Rules paused by stale data expose the reason and resume evidence.

Incomplete-candle alerts are opt-in, visibly provisional, and may retract or retrigger according to their versioned policy. They never masquerade as final-candle evidence.

## In-App Alert Center

The alert center provides:

- Enabled, paused, stale, failed, and disabled rule states
- Trigger history with source and condition evidence
- Unread and acknowledged event state
- Rule revision and evaluation policy
- Linked chart time, marker, indicator, or strategy evidence
- Webhook destination and delivery status
- Persistent failures and retry state
- Filter and search by source, rule, type, and status

Acknowledgement changes only the owner's in-app review state. It does not change event identity or erase delivery history.

## Webhook Endpoint Model

An endpoint stores:

- Owner-visible name
- HTTPS URL and normalized host metadata
- Generated signing-secret reference
- Enabled state
- Creation and rotation timestamps
- Payload schema version
- Timeout, attempt, and retention policy within system limits

Plaintext secrets are shown only at creation or rotation and are never returned again. Secret ciphertext is encrypted with a deployment master key kept outside PostgreSQL. Logs, errors, exports, audit events, and UI state redact secrets and sensitive URL components.

## Payload

Webhook payloads use canonical JSON and include:

- Schema version
- Event and rule revision IDs
- Event type and UTC timestamp
- Complete source identity
- Evaluation candle or quality evidence
- Indicator or strategy version where applicable
- Condition result and user-defined non-secret message
- Idempotency key
- CandleForge instance identifier that does not reveal a secret

No exchange credentials, internal stack traces, database connection details, signing secrets, or unnecessary provider payloads are included.

## Signing Protocol

Each request includes:

```text
Content-Type: application/json
User-Agent: CandleForge-Webhook/<runtime-version>
X-CandleForge-Event-Id: <event-id>
X-CandleForge-Delivery-Id: <delivery-id>
X-CandleForge-Timestamp: <unix-seconds>
X-CandleForge-Signature: v1=<hex-hmac-sha256>
Idempotency-Key: <stable-delivery-key>
```

Signature input:

```text
<timestamp>.<exact-request-body-bytes>
```

The signature uses the endpoint secret and HMAC-SHA256. Secret rotation creates a new version and a bounded verification overlap only when explicitly configured. Exact protocol fixtures and examples are added by CF-81 before delivery code is accepted.

## Destination Security

Production endpoints require HTTPS. Development exceptions are restricted to explicit local test configuration and never enabled by default.

Before every attempt:

- Parse and normalize the URL with an approved URL parser.
- Reject embedded credentials, fragments, unsupported ports, and oversized hosts or paths.
- Resolve all addresses and reject loopback, private, link-local, multicast, reserved, carrier-grade NAT, and cloud metadata ranges for IPv4 and IPv6.
- Pin the validated destination address for the connection or apply equivalent rebinding protection.
- Validate TLS hostname and certificate.
- Send the intended Host/SNI values without trusting redirects.
- Reject every redirect response.
- Bound request body, response body, headers, and total duration.
- Re-validate DNS on every retry.

Proxy configuration cannot bypass the destination policy. SSRF tests cover alternate IP notation, IPv4-mapped IPv6, DNS rebinding fixtures, redirects, and metadata endpoints.

## Delivery Lifecycle

States:

```text
pending
delivering
delivered
retry_scheduled
failed
cancelled
```

The default policy uses a bounded exponential schedule with jitter and no more than five total attempts. Exact delays, timeout, retryable response classes, and retention are configured within documented limits and recorded per delivery policy version.

Retry only network failures, timeouts, rate limits with bounded hints, and approved server failures. Do not retry permanent client failures by default. Every attempt records timing, response class, bounded diagnostic excerpt, failure category, payload hash, and policy version without retaining secrets or unnecessary response content.

The same event and endpoint keep a stable idempotency key across retries. Worker retries and process restarts cannot create duplicate delivery records.

## API

Representative resources:

```text
GET    /v1/alerts
POST   /v1/alerts
GET    /v1/alerts/:id
PUT    /v1/alerts/:id
POST   /v1/alerts/:id/pause
POST   /v1/alerts/:id/resume
DELETE /v1/alerts/:id
GET    /v1/alerts/:id/events

GET    /v1/webhook-endpoints
POST   /v1/webhook-endpoints
PUT    /v1/webhook-endpoints/:id
POST   /v1/webhook-endpoints/:id/rotate-secret
DELETE /v1/webhook-endpoints/:id
GET    /v1/webhook-endpoints/:id/deliveries
```

Mutations require owner authorization, validation, optimistic revisions, and audit evidence. Deleting an endpoint prevents future attempts but retains historical delivery evidence according to retention policy.

## Observability

- Evaluation lag by source and rule
- Paused rules and source-health reason
- Event creation and deduplication counts
- Delivery queue depth and age
- Attempt latency and response class
- Retry and terminal failure counts
- Secret-rotation and endpoint-change audit events

Metrics and logs use bounded labels and never expose secrets, full query strings, payload bodies, or untrusted response bodies.

## Acceptance Summary

- Browser closure does not stop durable evaluation.
- Restarting workers neither misses nor duplicates reconciled events.
- Rules never evaluate another source identity.
- Final-only rules never use forming candles.
- Stale source behavior is visible and policy-correct.
- Every webhook verifies against published signature fixtures.
- Retries preserve event identity and idempotency.
- Private and metadata destinations, redirects, and rebinding attempts are blocked.
- Secrets remain encrypted at rest and absent from logs, API reads, exports, and diagnostics.
- In-app and delivery evidence reconcile to the same alert event.

## Delivery Traceability

- R9 / CF-76: versioned condition AST and rule contracts
- R9 / CF-77: persistence, API, in-app alert center, and acknowledgement
- R9 / CF-78: evaluation worker, watermarks, stale policy, and deduplication
- R9 / CF-79: strategy and data-quality evidence integration
- R9 / CF-80: endpoint model, encryption, and secret rotation
- R9 / CF-81: canonical payload, signatures, idempotency, and delivery worker
- R9 / CF-82: destination validation, SSRF, redirect, DNS, and limit controls
- R9 / CF-83: retry lifecycle, diagnostics, observability, and retention
- R10 / CF-84-CF-86: deployment key management and operations
- R11 / CF-89: security audit and release evidence

Alert or webhook changes require this specification, `FEATURES.md`, `DELIVERY.md`, `ACCEPTANCE.md`, and `SELF_HOSTING_AND_SECURITY.md` to be updated before implementation.
