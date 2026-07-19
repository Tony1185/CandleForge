# Continuous Integration

Specification status: authoritative R0 CI policy  
Implementation status: CF-05 implemented; remote required-check enforcement pending  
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

The repository currently has no Git remote, so branch protection cannot be configured or evidenced locally. Before CF-05 can become `verified`, the owner must configure the remote default branch to require `CI / Required checks`, require branches to be up to date before merge, and prohibit bypasses for administrators and automation.

The workflow itself cannot enforce a branch rule. The required GitHub setting is a deployment-side gate, not a repository file. The owner must record the remote URL, protected branch, required status, and a pull-request proof in CF-05 evidence without exposing secrets.

## Delivery Traceability

- R0 / CF-05: workspace validation, documentation checks, dependency review, artifacts, and required-check aggregation
- R11 / CF-87-CF-90: expanded release validation, hardening, and audited evidence
