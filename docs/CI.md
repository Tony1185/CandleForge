# Continuous Integration

Specification status: authoritative R0 CI policy  
Implementation status: CF-05 verified  
Last reviewed: 2026-07-19  
Release authority: [`DELIVERY.md`](DELIVERY.md)

## Required Workflow

[`../.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs on pull requests, pushes to `main`, and manual dispatches. It installs the lockfile with `npm ci` on Node `24.14.1` from [`../.nvmrc`](../.nvmrc).

The required `CI / Required checks` status passes only when these jobs pass:

- Quality checks: format, lint, TypeScript, unit, integration, documentation links and metadata, and npm high-severity dependency audit
- Build: production bundle plus a retained `web-dist` artifact
- Playwright: Chromium workstation tests plus retained failure diagnostics
- Dependency review: GitHub's pull-request dependency diff review at high severity or above

The aggregate job runs even after an upstream failure and reports every failed or skipped required pull-request job as failed. On push events only, the pull-request-only dependency review is explicitly allowed to be skipped.

## Local Parity

```powershell
npm ci
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
npm run docs:check
npm run deps:check
```

`npm run ci` executes the same checks sequentially and fails at the first non-zero command. Playwright browsers must be installed locally before its check; CI installs Chromium explicitly.

## Remote Enforcement

The public repository is [`Tony1185/CandleForge`](https://github.com/Tony1185/CandleForge). Remote CI passed at [`bfe0712`](https://github.com/Tony1185/CandleForge/commit/bfe0712) in [run `29697610783`](https://github.com/Tony1185/CandleForge/actions/runs/29697610783). Build, quality, Playwright, and aggregate checks passed; dependency review was correctly skipped because this was a push rather than a pull request.

`main` requires pull requests, the `Required checks` context from GitHub Actions, and a branch current with `main`. Administrator enforcement, conversation resolution, and force-push and deletion protections are enabled. No user, team, app, or administrator bypass is configured.

PR [#1](https://github.com/Tony1185/CandleForge/pull/1) intentionally failed a unit assertion. GitHub marked it `BLOCKED`, and the aggregate `Required checks` job failed. The PR and its branch were closed and deleted after evidence capture. PR [#2](https://github.com/Tony1185/CandleForge/pull/2) passed all required checks, including Dependency review after Dependency Graph was enabled, and merged at [`29f9a57`](https://github.com/Tony1185/CandleForge/commit/29f9a57).

## Delivery Traceability

- R0 / CF-05: workspace validation, documentation checks, dependency review, artifacts, and required-check aggregation
- R11 / CF-87-CF-90: expanded release validation, hardening, and audited evidence
