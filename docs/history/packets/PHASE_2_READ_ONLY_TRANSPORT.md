# Phase 2 Read-only Transport

The transport is an injected boundary. Calling `createReadOnlyTransport` without an executor fails; it has no default `fetch` implementation and cannot connect to a provider by itself.

## Safety Rules

- Only HTTPS `GET` requests to `fapi.binance.com` and `www.okx.com` are permitted.
- Credential-like headers, including Binance and OKX authentication headers, are rejected before execution.
- The boundary does not construct POST, PUT, DELETE, private, trading, account, or exchange-order requests.

## Cancellation and Timeout

Every request receives an `AbortSignal`. A caller can cancel with its own signal. Requests default to a 15-second timeout and fail with `AbortError` on cancellation or timeout.

## Retry Policy

- Retry only normalized HTTP 429 and 5xx failures.
- Honor `retry-after` seconds when present.
- Otherwise use deterministic exponential delays: 500ms, 1000ms, 2000ms, then cap at 10000ms.
- Stop after three attempts by default. A future adapter must surface terminal errors as data-quality state; this packet adds no UI.
