# Continuous Integration

Specification status: authoritative R0 CI policy  
Implementation status: remote CI verified; required-check enforcement blocked by repository plan  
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

The private repository is [`Tony1185/CandleForge`](https://github.com/Tony1185/CandleForge). Remote CI passed at [`34d345d`](https://github.com/Tony1185/CandleForge/commit/34d345d) in [run `29697500137`](https://github.com/Tony1185/CandleForge/actions/runs/29697500137). Build, quality, Playwright, and aggregate checks passed; dependency review was correctly skipped because this was a push rather than a pull request.

GitHub returned HTTP `403` for both branch-protection and ruleset APIs: this private repository must be made public or use GitHub Pro before either feature can be configured. The workflow cannot enforce a branch rule by itself.

Before CF-05 can become `verified`, the owner must keep the repository private and upgrade to GitHub Pro, or explicitly approve making it public. Then configure `main` to require `CI / Required checks`, require branches to be up to date before merge, and prohibit bypasses for administrators and automation. Record the protected branch and a failed-required-job pull-request proof without exposing secrets.

## Delivery Traceability

- R0 / CF-05: workspace validation, documentation checks, dependency review, artifacts, and required-check aggregation
- R11 / CF-87-CF-90: expanded release validation, hardening, and audited evidence
