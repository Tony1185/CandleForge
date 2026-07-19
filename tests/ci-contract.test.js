import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
const nodeVersion = readFileSync(new URL('../.nvmrc', import.meta.url), 'utf8').trim();

describe('CI contract', () => {
  it('keeps every R0 required check in the local scripts and GitHub workflow', () => {
    const requiredCommands = [
      'npm run format:check',
      'npm run lint',
      'npm run typecheck',
      'npm run test:unit',
      'npm run test:integration',
      'npm run build',
      'npm run test:e2e',
      'npm run docs:check',
      'npm run deps:check'
    ];

    expect(packageJson.scripts).toMatchObject({
      'test:unit': expect.any(String),
      'test:integration': expect.any(String),
      'docs:check': expect.any(String),
      'deps:check': expect.any(String),
      ci: expect.any(String)
    });

    for (const command of requiredCommands) {
      expect(packageJson.scripts.ci).toContain(command);
      expect(workflow).toContain(command);
    }
  });

  it('uses a single gate that fails when any required job does not pass', () => {
    expect(packageJson.packageManager).toBe('npm@11.16.0');
    expect(nodeVersion).toBe('24.14.1');
    expect(workflow).toContain('actions/upload-artifact@v7');
    expect(workflow).toContain('actions/dependency-review-action@v5');
    expect(workflow).toContain('required-checks:');
    expect(workflow).toContain('if: ${{ always() }}');
    expect(workflow).toContain('JSON.parse(process.env.RESULTS)');
  });

  it('intentionally fails to prove branch protection blocks this pull request', () => {
    expect(true).toBe(false);
  });
});
