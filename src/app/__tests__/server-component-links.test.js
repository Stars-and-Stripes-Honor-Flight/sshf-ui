/**
 * @jest-environment node
 *
 * next build prerenders Server Components. Passing next/link as MUI's
 * `component` prop fails that step with "Functions cannot be passed directly
 * to Client Components". Jest does not prerender, so this file is the guard.
 */

import fs from 'node:fs';
import path from 'node:path';

const APP_DIR = path.join(process.cwd(), 'src', 'app');

function listJsFiles(dir) {
  const files = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'api') {
        continue;
      }
      files.push(...listJsFiles(fullPath));
      continue;
    }
    if (entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

describe('server component links', () => {
  test('app server modules do not pass next/link as a MUI component prop', () => {
    const offenders = [];

    for (const file of listJsFiles(APP_DIR)) {
      const source = fs.readFileSync(file, 'utf8');
      if (/^\s*['"]use client['"]/.test(source)) {
        continue;
      }
      if (/component=\{(?:RouterLink|NextLink)\}/.test(source)) {
        offenders.push(path.relative(process.cwd(), file).replaceAll('\\', '/'));
      }
    }

    expect(offenders).toEqual([]);
  });
});
