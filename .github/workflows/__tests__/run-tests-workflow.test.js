/**
 * @jest-environment node
 *
 * Spec for `.github/workflows/run-tests.yml`.
 *
 * Verifies PR CI still runs the full Jest suite on ubuntu-latest and
 * windows-latest, shards those jobs, keeps lint/typecheck/build on one Ubuntu
 * job, collects coverage on push to main only, cancels outdated PR runs, caches
 * node_modules and the Jest transform directory, and never skips Windows or
 * uses changed-file test selection.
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

function summarizeJob(job = {}) {
  return {
    name: job.name ?? null,
    if: job.if ?? null,
    runsOn: job['runs-on'] ?? null,
    failFast: job.strategy?.['fail-fast'] ?? null,
    matrixOs: job.strategy?.matrix?.os ?? [],
    matrixShard: job.strategy?.matrix?.shard ?? [],
    steps: Array.isArray(job.steps) ? job.steps : [],
  };
}

export function parseRunTestsWorkflow(rawText) {
  const normalized = rawText.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const doc = parseMapping(lines, 0, -1).value;
  const jobs = {};
  for (const [jobId, job] of Object.entries(doc.jobs ?? {})) {
    jobs[jobId] = summarizeJob(job);
  }

  return {
    pushBranches: doc.on?.push?.branches ?? [],
    pullRequestBranches: doc.on?.pull_request?.branches ?? [],
    pullRequestPaths: doc.on?.pull_request?.paths ?? null,
    pushPaths: doc.on?.push?.paths ?? null,
    concurrency: doc.concurrency ?? null,
    jobs,
  };
}

function findStep(steps, name) {
  return steps.find((step) => step.name === name);
}

function findInstallStep(steps) {
  return steps.find((step) => typeof step.run === 'string' && /\bnpm ci\b/.test(step.run));
}

function findNodeModulesCache(steps) {
  return steps.find((step) => step.name === 'Cache node_modules');
}

function findJestCacheRestore(steps) {
  return steps.find((step) => step.name === 'Restore Jest transform cache');
}

function findJestCacheSave(steps) {
  return steps.find((step) => step.name === 'Save Jest transform cache');
}

describe('Run Tests workflow (.github/workflows/run-tests.yml)', () => {
  const rawWorkflow = readFileSync(workflowPath, 'utf8');
  const workflow = parseRunTestsWorkflow(rawWorkflow);
  const qualityJob = workflow.jobs.quality;
  const testJob = workflow.jobs.test;
  const coverageJob = workflow.jobs.coverage;

  test('cancels outdated pull request runs and leaves main runs alone', () => {
    expect(workflow.concurrency).toEqual(
      expect.objectContaining({
        group: expect.stringContaining('github.workflow'),
        'cancel-in-progress': "${{ github.event_name == 'pull_request' }}",
      })
    );
    expect(workflow.concurrency.group).toMatch(/pull_request\.number\s*\|\|\s*github\.ref/);
  });

  test('runs Jest shards on ubuntu-latest and windows-latest with fail-fast disabled', () => {
    expect(workflow.pushBranches).toContain('main');
    expect(workflow.pullRequestBranches).toContain('main');
    expect(workflow.pullRequestPaths).toBeNull();
    expect(workflow.pushPaths).toBeNull();
    expect(testJob).toBeDefined();
    expect(testJob.runsOn).toBe('${{ matrix.os }}');
    expect(testJob.failFast).toBe(false);
    expect(testJob.matrixOs).toEqual(expect.arrayContaining(['ubuntu-latest', 'windows-latest']));
    expect(testJob.matrixShard).toEqual(['1', '2', '3']);
  });

  test('keeps Lint, Typecheck, and Production build on a single Ubuntu quality job', () => {
    expect(qualityJob).toBeDefined();
    expect(qualityJob.runsOn).toBe('ubuntu-latest');
    for (const stepName of ['Lint', 'Typecheck', 'Production build']) {
      const step = findStep(qualityJob.steps, stepName);
      expect(step).toBeDefined();
      expect(step.if).toBeUndefined();
    }
    expect(findStep(testJob.steps, 'Lint')).toBeUndefined();
    expect(findStep(testJob.steps, 'Typecheck')).toBeUndefined();
    expect(findStep(testJob.steps, 'Production build')).toBeUndefined();
  });

  test('runs every Jest shard without coverage and without changed-file selection', () => {
    const step = findStep(testJob.steps, 'Run tests');
    expect(step).toBeDefined();
    expect(step.run).toMatch(/\bnpm test\b/);
    expect(step.run).toContain('--shard=${{ matrix.shard }}/3');
    expect(step.run).not.toContain('--coverage');
    expect(step.run).not.toMatch(/changedSince|onlyChanged/);
    expect(step.env).toEqual(
      expect.objectContaining({
        NODE_ENV: 'test',
        TZ: 'America/Chicago',
      })
    );
    expect(rawWorkflow).not.toMatch(/--changedSince|--onlyChanged/);
  });

  test('collects coverage on push to main only, in a full unsharded Ubuntu job', () => {
    expect(coverageJob).toBeDefined();
    expect(coverageJob.runsOn).toBe('ubuntu-latest');
    expect(coverageJob.if).toMatch(/github\.event_name\s*==\s*'push'/);
    expect(coverageJob.if).toMatch(/github\.ref\s*==\s*'refs\/heads\/main'/);
    const step = findStep(coverageJob.steps, 'Run tests with coverage');
    expect(step).toBeDefined();
    expect(step.run).toMatch(/\bnpm test\b/);
    expect(step.run).toContain('--coverage');
    expect(step.run).not.toContain('--shard=');
    expect(step.env).toEqual(
      expect.objectContaining({
        NODE_ENV: 'test',
        TZ: 'America/Chicago',
      })
    );
  });

  test('caches node_modules by OS, Node version, and lockfile, and skips npm ci on a hit', () => {
    for (const job of [qualityJob, testJob, coverageJob]) {
      const cacheStep = findNodeModulesCache(job.steps);
      expect(cacheStep).toBeDefined();
      expect(cacheStep.uses).toMatch(/^actions\/cache@v4$/);
      expect(cacheStep.with?.path).toBe('node_modules');
      expect(cacheStep.with?.key).toContain('${{ runner.os }}');
      expect(cacheStep.with?.key).toContain('node20');
      expect(cacheStep.with?.key).toContain("hashFiles('package-lock.json')");

      const installStep = findInstallStep(job.steps);
      expect(installStep).toBeDefined();
      expect(installStep.run).toContain('npm ci --prefer-offline --no-audit --no-fund');
      expect(installStep.if).toMatch(/cache-hit\s*!=\s*'true'/);
    }
  });

  test('restores the Jest transform cache from .jest-cache and saves it even after a failed test step', () => {
    for (const job of [testJob, coverageJob]) {
      const restoreStep = findJestCacheRestore(job.steps);
      expect(restoreStep).toBeDefined();
      expect(restoreStep.uses).toMatch(/^actions\/cache\/restore@v4$/);
      expect(restoreStep.with?.path).toBe('.jest-cache');
      expect(restoreStep.with?.key).toContain('${{ runner.os }}');
      expect(restoreStep.with?.['restore-keys']).toContain('${{ runner.os }}');

      const saveStep = findJestCacheSave(job.steps);
      expect(saveStep).toBeDefined();
      expect(saveStep.uses).toMatch(/^actions\/cache\/save@v4$/);
      expect(saveStep.if).toMatch(/always\(\)/);
      expect(saveStep.with?.path).toBe('.jest-cache');
      expect(saveStep.with?.key).toBe(restoreStep.with?.key);
    }
  });

  test('uses only GitHub-owned actions', () => {
    const uses = [...rawWorkflow.matchAll(/uses:\s*(\S+)/g)].map((match) => match[1]);
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) {
      expect(action.startsWith('actions/')).toBe(true);
    }
  });

  test('parses CRLF checkouts identically to LF checkouts', () => {
    const lf = rawWorkflow.replace(/\r\n/g, '\n');
    const crlf = lf.replace(/\n/g, '\r\n');
    expect(parseRunTestsWorkflow(crlf)).toEqual(parseRunTestsWorkflow(lf));
  });
});
