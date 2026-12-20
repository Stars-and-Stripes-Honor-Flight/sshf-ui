/**
 * @jest-environment node
 *
 * Spec for `.github/workflows/run-tests.yml` (Issue #452, Part 2).
 *
 * Verifies the `test` job runs across both `ubuntu-latest` and `windows-latest`
 * (`fail-fast: false`), triggers on `push` to `main` to warm `.jest-cache`,
 * keeps Lint/Typecheck/Production build Ubuntu-only, runs `npm test` with
 * `--coverage` on Ubuntu only and without `--coverage` on Windows (consistent
 * env on both), and scopes the Jest transform cache per runner OS.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workflowPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../run-tests.yml');

function indentOf(line) {
  return line.match(/^[ ]*/)[0].length;
}

function stripInlineComment(value) {
  let quote = null;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || value[i - 1] === ' ')) {
      return value.slice(0, i).trim();
    }
  }
  return value.trim();
}

function parseScalar(rawValue) {
  const value = stripInlineComment(rawValue);
  if (
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2) ||
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2)
  ) {
    return value.slice(1, -1);
  }
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => parseScalar(item));
  }
  return value;
}

function parseYamlLines(lines, startIndex, parentIndent) {
  const firstNonEmpty = skipIgnored(lines, startIndex);
  if (firstNonEmpty >= lines.length) {
    return { value: {}, end: firstNonEmpty };
  }
  const firstIndent = indentOf(lines[firstNonEmpty]);
  if (lines[firstNonEmpty].trim().startsWith('- ') && firstIndent >= parentIndent) {
    return parseList(lines, firstNonEmpty, firstIndent);
  }
  if (firstIndent <= parentIndent) {
    return { value: {}, end: firstNonEmpty };
  }
  return parseMapping(lines, firstNonEmpty, parentIndent);
}

function skipIgnored(lines, from) {
  let index = from;
  while (index < lines.length) {
    const trimmed = lines[index].trim();
    if (trimmed !== '' && !trimmed.startsWith('#')) break;
    index += 1;
  }
  return index;
}

function collectBlockScalar(lines, from, keyIndent) {
  const body = [];
  let index = from;
  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === '') {
      body.push('');
      index += 1;
      continue;
    }
    if (indentOf(line) <= keyIndent) break;
    body.push(line.slice(keyIndent + 2));
    index += 1;
  }
  while (body.length > 0 && body[body.length - 1] === '') body.pop();
  return { value: body.join('\n'), end: index };
}

function parseMapping(lines, from, parentIndent) {
  const map = {};
  let index = from;
  while (index < lines.length) {
    index = skipIgnored(lines, index);
    if (index >= lines.length) break;
    const line = lines[index];
    const indent = indentOf(line);
    if (indent <= parentIndent || line.trim().startsWith('- ')) break;

    const rest = line.slice(indent);
    const colon = rest.indexOf(':');
    if (colon === -1) break;
    const key = rest.slice(0, colon).trim();
    const rawValue = stripInlineComment(rest.slice(colon + 1));
    index += 1;

    if (rawValue === '|' || rawValue === '|-' || rawValue === '>' || rawValue === '>-') {
      const block = collectBlockScalar(lines, index, indent);
      map[key] = block.value;
      index = block.end;
    } else if (rawValue === '') {
      const nested = parseYamlLines(lines, index, indent);
      map[key] = nested.value;
      index = nested.end;
    } else {
      map[key] = parseScalar(rawValue);
    }
  }
  return { value: map, end: index };
}

function parseList(lines, from, listIndent) {
  const items = [];
  let index = from;
  while (index < lines.length) {
    index = skipIgnored(lines, index);
    if (index >= lines.length) break;
    const line = lines[index];
    const indent = indentOf(line);
    if (indent < listIndent || !line.trim().startsWith('- ')) break;
    if (indent > listIndent) break;

    const afterDash = line.slice(indent + 2);
    const trimmed = afterDash.trim();
    index += 1;

    const colon = trimmed.indexOf(':');
    if (colon !== -1 && !trimmed.startsWith("'") && !trimmed.startsWith('"')) {
      const itemMap = {};
      const key = trimmed.slice(0, colon).trim();
      const rawValue = stripInlineComment(trimmed.slice(colon + 1));
      const childIndent = indent + 2;

      if (rawValue === '|' || rawValue === '|-' || rawValue === '>' || rawValue === '>-') {
        const block = collectBlockScalar(lines, index, indent);
        itemMap[key] = block.value;
        index = block.end;
      } else if (rawValue === '') {
        const nested = parseYamlLines(lines, index, childIndent);
        itemMap[key] = nested.value;
        index = nested.end;
      } else {
        itemMap[key] = parseScalar(rawValue);
      }

      const rest = parseMapping(lines, index, indent);
      Object.assign(itemMap, rest.value);
      index = rest.end;
      items.push(itemMap);
    } else {
      items.push(parseScalar(trimmed));
    }
  }
  return { value: items, end: index };
}

export function parseRunTestsWorkflow(rawText) {
  const normalized = rawText.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const doc = parseMapping(lines, 0, -1).value;
  const testJob = doc.jobs?.test ?? {};

  return {
    pushBranches: doc.on?.push?.branches ?? [],
    pullRequestBranches: doc.on?.pull_request?.branches ?? [],
    jobs: {
      test: {
        runsOn: testJob['runs-on'] ?? null,
        failFast: testJob.strategy?.['fail-fast'] ?? null,
        matrixOs: testJob.strategy?.matrix?.os ?? [],
        steps: Array.isArray(testJob.steps) ? testJob.steps : [],
      },
    },
  };
}

function findStep(steps, name) {
  return steps.find((step) => step.name === name);
}

describe('Run Tests workflow (.github/workflows/run-tests.yml)', () => {
  const rawWorkflow = readFileSync(workflowPath, 'utf8');
  const workflow = parseRunTestsWorkflow(rawWorkflow);
  const { test: testJob } = workflow.jobs;

  test('runs the test job on a ubuntu-latest and windows-latest matrix with fail-fast disabled', () => {
    expect(workflow.pushBranches).toContain('main');
    expect(workflow.pullRequestBranches).toContain('main');
    expect(testJob.runsOn).toBe('${{ matrix.os }}');
    expect(testJob.failFast).toBe(false);
    expect(testJob.matrixOs).toEqual(expect.arrayContaining(['ubuntu-latest', 'windows-latest']));
  });

  test('keeps Lint, Typecheck, and Production build Ubuntu-only', () => {
    for (const stepName of ['Lint', 'Typecheck', 'Production build']) {
      const step = findStep(testJob.steps, stepName);
      expect(step).toBeDefined();
      expect(step.if).toMatch(/^matrix\.os\s*==\s*['"]ubuntu-latest['"]$/);
    }
  });

  test('runs tests with coverage on Ubuntu only with consistent NODE_ENV and TZ', () => {
    const step = findStep(testJob.steps, 'Run tests with coverage');
    expect(step).toBeDefined();
    expect(step.if).toMatch(/^matrix\.os\s*==\s*['"]ubuntu-latest['"]$/);
    expect(step.run).toMatch(/\bnpm test\b/);
    expect(step.run).toContain('--coverage');
    expect(step.env).toEqual(
      expect.objectContaining({
        NODE_ENV: 'test',
        TZ: 'America/Chicago',
      })
    );
  });

  test('runs tests without coverage on Windows with consistent NODE_ENV and TZ', () => {
    const step = findStep(testJob.steps, 'Run tests');
    expect(step).toBeDefined();
    expect(step.if).toMatch(/^matrix\.os\s*==\s*['"]windows-latest['"]$/);
    expect(step.run).toMatch(/\bnpm test\b/);
    expect(step.run).not.toContain('--coverage');
    expect(step.env).toEqual(
      expect.objectContaining({
        NODE_ENV: 'test',
        TZ: 'America/Chicago',
      })
    );
  });

  test('scopes the Jest transform cache per runner OS', () => {
    const step = findStep(testJob.steps, 'Cache Jest transform');
    expect(step).toBeDefined();
    expect(step.with?.path).toBe('.jest-cache');
    expect(step.with?.key).toContain('${{ runner.os }}');
    expect(step.with?.['restore-keys']).toContain('${{ runner.os }}');
  });

  test('parses CRLF checkouts identically to LF checkouts', () => {
    const lf = rawWorkflow.replace(/\r\n/g, '\n');
    const crlf = lf.replace(/\n/g, '\r\n');
    expect(parseRunTestsWorkflow(crlf)).toEqual(parseRunTestsWorkflow(lf));
  });
});
