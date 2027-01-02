/**
 * @jest-environment node
 *
 * Spec for `.github/workflows/e2e.yml` concurrency. The Playwright smoke job
 * itself stays unchanged apart from cancelling outdated pull request runs.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workflowPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../e2e.yml');

describe('E2E smoke workflow (.github/workflows/e2e.yml)', () => {
  const rawWorkflow = readFileSync(workflowPath, 'utf8').replace(/\r\n/g, '\n');

  test('cancels outdated pull request runs and leaves main runs alone', () => {
    expect(rawWorkflow).toMatch(/^concurrency:\s*$/m);
    expect(rawWorkflow).toMatch(
      /group:\s*\$\{\{\s*github\.workflow\s*\}\}-\$\{\{\s*github\.event\.pull_request\.number\s*\|\|\s*github\.ref\s*\}\}/
    );
    expect(rawWorkflow).toMatch(
      /cancel-in-progress:\s*\$\{\{\s*github\.event_name\s*==\s*'pull_request'\s*\}\}/
    );
  });

  test('still runs the Playwright smoke job on pull requests and pushes to main', () => {
    expect(rawWorkflow).toMatch(/pull_request:/);
    expect(rawWorkflow).toMatch(/branches:\s*\[main\]|-\s*main/);
    expect(rawWorkflow).toMatch(/name:\s*Playwright smoke/);
    expect(rawWorkflow).toMatch(/npm run test:e2e/);
  });
});
