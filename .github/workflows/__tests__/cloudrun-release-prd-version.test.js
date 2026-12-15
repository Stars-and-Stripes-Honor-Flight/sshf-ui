/**
 * @jest-environment node
 *
 * Spec for the production release workflow's version handling.
 *
 * GitHub Actions evaluates `${{ }}` in a `run:` script with format(), then
 * writes that string to a file and executes it with `bash -e` when bash is on
 * PATH (actions/runner v2.338.2 ScriptHandler default shell). The inserted
 * value is the expression's ConvertToString() result, with no shell quoting.
 * These tests perform that substitution and run bash. They fail while a
 * release tag or manual version is still pasted into the script.
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workflowPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../cloudrun-release-prd.yml');

const UNTRUSTED_EXPRESSIONS = ['inputs.version', 'github.event.inputs.version', 'github.event.release.tag_name'];

// Job environment the runner exposes on this step once the production
// environment has been approved: workflow env from the production secrets,
// plus the OIDC request variables ScriptHandler sets on every script step
// when the job has id-token: write. Values here are placeholders.
const PRODUCTION_JOB_ENV = {
  WORKLOAD_IDENTITY_PROVIDER: 'placeholder-wif-provider',
  SERVICE_ACCOUNT: 'placeholder@example.iam.gserviceaccount.com',
  ACTIONS_ID_TOKEN_REQUEST_URL: 'https://example.invalid/token',
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'placeholder-token',
};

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

function unquote(value) {
  if (
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2) ||
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2)
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function parseWorkflow(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const workflow = { env: {}, jobs: [] };
  let i = 0;

  function skipBlanksAndComments(from) {
    let index = from;
    while (index < lines.length) {
      const trimmed = lines[index].trim();
      if (trimmed !== '' && !trimmed.startsWith('#')) break;
      index += 1;
    }
    return index;
  }

  function readBlock(from, parentIndent) {
    const block = { map: {}, end: from };
    let index = from;
    while (index < lines.length) {
      const line = lines[index];
      if (line.trim() === '' || line.trim().startsWith('#')) {
        index += 1;
        continue;
      }
      const indent = indentOf(line);
      if (indent <= parentIndent) break;
      if (line.trim().startsWith('- ')) break;
      const rest = line.slice(indent);
      const colon = rest.indexOf(':');
      if (colon === -1) break;
      const key = rest.slice(0, colon).trim();
      const rawValue = rest.slice(colon + 1);
      const scalar = stripInlineComment(rawValue);
      if (scalar === '|' || scalar === '|-' || scalar === '>' || scalar === '>-') {
        const body = [];
        index += 1;
        while (index < lines.length) {
          const bodyLine = lines[index];
          if (bodyLine.trim() === '') {
            body.push('');
            index += 1;
            continue;
          }
          if (indentOf(bodyLine) <= indent) break;
          body.push(bodyLine.slice(indent + 2));
          index += 1;
        }
        while (body.length > 0 && body[body.length - 1] === '') body.pop();
        block.map[key] = `${body.join('\n')}\n`;
        continue;
      }
      if (scalar === '' || scalar === '{}' || scalar === '[]') {
        const nested = readBlock(index + 1, indent);
        block.map[key] = nested.map;
        index = nested.end;
        continue;
      }
      block.map[key] = unquote(scalar);
      index += 1;
    }
    block.end = index;
    return block;
  }

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '' || line.trim().startsWith('#')) {
      i += 1;
      continue;
    }
    if (indentOf(line) !== 0) {
      i += 1;
      continue;
    }
    if (line.startsWith('env:')) {
      const block = readBlock(i + 1, 0);
      workflow.env = block.map;
      i = block.end;
      continue;
    }
    if (line.startsWith('jobs:')) {
      i += 1;
      while (i < lines.length) {
        i = skipBlanksAndComments(i);
        if (i >= lines.length || indentOf(lines[i]) !== 2) break;
        const jobLine = lines[i];
        const jobId = jobLine.trim().replace(/:.*/, '');
        const jobBlock = readBlock(i + 1, 2);
        const job = { id: jobId, env: jobBlock.map.env || {}, steps: [] };
        const stepsIndex = findStepsLine(lines, i + 1, jobBlock.end);
        if (stepsIndex !== -1) {
          job.steps = parseSteps(lines, stepsIndex + 1, indentOf(lines[stepsIndex]));
        }
        workflow.jobs.push(job);
        i = jobBlock.end;
      }
      continue;
    }
    i += 1;
  }
  return workflow;
}

function findStepsLine(lines, from, to) {
  for (let i = from; i < to; i += 1) {
    if (/^ +steps:\s*$/.test(lines[i])) return i;
  }
  return -1;
}

function parseSteps(lines, from, stepsIndent) {
  const steps = [];
  let i = from;
  while (i < lines.length) {
    if (lines[i].trim() === '' || lines[i].trim().startsWith('#')) {
      i += 1;
      continue;
    }
    const indent = indentOf(lines[i]);
    if (indent <= stepsIndent) break;
    if (!lines[i].trim().startsWith('- ')) {
      i += 1;
      continue;
    }
    const step = { name: '', id: '', env: {}, run: null };
    const first = lines[i].trim().slice(2);
    const colon = first.indexOf(':');
    const firstKey = first.slice(0, colon).trim();
    const firstValue = stripInlineComment(first.slice(colon + 1));
    i += 1;
    const keyIndent = indent + 2;
    const fields = [];
    if (firstValue === '|' || firstValue === '|-') {
      const collected = collectBlock(lines, i, indent);
      fields.push([firstKey, collected.value]);
      i = collected.end;
    } else if (firstValue === '') {
      const nested = readMapping(lines, i, indent);
      fields.push([firstKey, nested.map]);
      i = nested.end;
    } else {
      fields.push([firstKey, unquote(firstValue)]);
    }
    while (i < lines.length) {
      if (lines[i].trim() === '' || lines[i].trim().startsWith('#')) {
        i += 1;
        continue;
      }
      const lineIndent = indentOf(lines[i]);
      if (lineIndent <= indent) break;
      if (lineIndent !== keyIndent || lines[i].trim().startsWith('- ')) break;
      const rest = lines[i].slice(lineIndent);
      const keyColon = rest.indexOf(':');
      const key = rest.slice(0, keyColon).trim();
      const raw = stripInlineComment(rest.slice(keyColon + 1));
      i += 1;
      if (raw === '|' || raw === '|-') {
        const collected = collectBlock(lines, i, lineIndent);
        fields.push([key, collected.value]);
        i = collected.end;
      } else if (raw === '') {
        const nested = readMapping(lines, i, lineIndent);
        fields.push([key, nested.map]);
        i = nested.end;
      } else {
        fields.push([key, unquote(raw)]);
      }
    }
    for (const [key, value] of fields) {
      if (key === 'name' && typeof value === 'string') step.name = value;
      else if (key === 'id' && typeof value === 'string') step.id = value;
      else if (key === 'run' && typeof value === 'string') step.run = value;
      else if (key === 'env' && value && typeof value === 'object') step.env = value;
    }
    steps.push(step);
  }
  return steps;
}

function collectBlock(lines, from, keyIndent) {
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
  return { value: `${body.join('\n')}\n`, end: index };
}

function readMapping(lines, from, parentIndent) {
  const map = {};
  let index = from;
  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === '' || line.trim().startsWith('#')) {
      index += 1;
      continue;
    }
    const indent = indentOf(line);
    if (indent <= parentIndent) break;
    if (line.trim().startsWith('- ')) break;
    const rest = line.slice(indent);
    const colon = rest.indexOf(':');
    if (colon === -1) break;
    const key = rest.slice(0, colon).trim();
    const raw = stripInlineComment(rest.slice(colon + 1));
    index += 1;
    if (raw === '|' || raw === '|-') {
      const collected = collectBlock(lines, index, indent);
      map[key] = collected.value;
      index = collected.end;
    } else if (raw === '') {
      const nested = readMapping(lines, index, indent);
      map[key] = nested.map;
      index = nested.end;
    } else {
      map[key] = unquote(raw);
    }
  }
  return { map, end: index };
}

function expressionBodies(text) {
  if (typeof text !== 'string') return [];
  const found = [];
  const re = /\$\{\{\s*([^}]+?)\s*\}\}/g;
  for (const match of text.matchAll(re)) found.push(match[1].trim());
  return found;
}

function isUntrusted(expression) {
  return UNTRUSTED_EXPRESSIONS.some((name) => expression.includes(name));
}

// format() concatenates the expression text into the script. Null is empty.
function expandRunScript(script, bindings) {
  return script.replace(/\$\{\{\s*([^}]+?)\s*\}\}/g, (whole, expression) => {
    const key = expression.trim();
    if (!Object.prototype.hasOwnProperty.call(bindings, key)) {
      throw new Error(`run script expression has no binding: ${whole}`);
    }
    return bindings[key];
  });
}

function mergedEnv(workflow, job, step) {
  return { ...workflow.env, ...job.env, ...step.env };
}

function loadWorkflow() {
  const text = readFileSync(workflowPath, 'utf8');
  const workflow = parseWorkflow(text);
  const job = workflow.jobs.find((candidate) => candidate.steps.some((step) => step.id === 'version'));
  if (!job) throw new Error('production workflow has no step with id version');
  const step = job.steps.find((candidate) => candidate.id === 'version');
  return { workflow, job, step, jobs: workflow.jobs };
}

function bindingsFor(eventName, version) {
  const tag = eventName === 'release' ? version : '';
  const input = eventName === 'workflow_dispatch' ? version : '';
  return {
    'github.event_name': eventName,
    'github.event.release.tag_name': tag,
    'inputs.version': input,
    'github.event.inputs.version': input,
  };
}

function envFromExpressions(envMap, bindings) {
  const env = {};
  for (const [key, value] of Object.entries(envMap)) {
    if (typeof value !== 'string') continue;
    const bodies = expressionBodies(value);
    const carriesVersion = bodies.some((expression) => isUntrusted(expression) || expression === 'github.event_name');
    if (!carriesVersion) continue;
    env[key] = expandRunScript(value, bindings);
  }
  return env;
}

const tempDirs = [];

function makeTempDir(prefix) {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

const posixTest = process.platform === 'win32' ? test.skip : test;

function runVersionStep(eventName, version) {
  const { workflow, job, step } = loadWorkflow();
  const directory = makeTempDir('sshf-version-');
  const marker = path.join(directory, 'marker');
  const wifCapture = path.join(directory, 'wif-captured');
  const oidcCapture = path.join(directory, 'oidc-captured');
  const gitLog = path.join(directory, 'git.log');
  const githubOutput = path.join(directory, 'github-output.txt');
  writeFileSync(githubOutput, '');
  const bin = path.join(directory, 'bin');
  mkdirSync(bin);
  writeFileSync(path.join(bin, 'git'), '#!/bin/sh\nprintf \'%s\\n\' "$*" >> "$GIT_LOG"\n');
  chmodSync(path.join(bin, 'git'), 0o755);

  const bindings = bindingsFor(eventName, version);
  const script = expandRunScript(step.run, bindings);
  const env = {
    ...process.env,
    ...PRODUCTION_JOB_ENV,
    ...envFromExpressions(mergedEnv(workflow, job, step), bindings),
    PATH: `${bin}:${process.env.PATH}`,
    GIT_LOG: gitLog,
    GITHUB_OUTPUT: githubOutput,
    HOME: directory,
  };
  const scriptPath = path.join(directory, 'resolve-version.sh');
  writeFileSync(scriptPath, script);
  const result = spawnSync('bash', ['-e', scriptPath], {
    cwd: directory,
    env,
    encoding: 'utf8',
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    script,
    marker,
    markerExists: existsSync(marker),
    wifCaptured: existsSync(wifCapture) ? readFileSync(wifCapture, 'utf8') : '',
    oidcCaptured: existsSync(oidcCapture) ? readFileSync(oidcCapture, 'utf8') : '',
    gitLog: existsSync(gitLog) ? readFileSync(gitLog, 'utf8') : '',
    githubOutput: readFileSync(githubOutput, 'utf8'),
    wifCapture,
    oidcCapture,
  };
}

function captured(filePath) {
  return existsSync(filePath) ? readFileSync(filePath, 'utf8') : '';
}

function quoteBreakVersion(marker, wifCapture, oidcCapture) {
  return `v1.2.3";touch\${IFS}${marker};printf\${IFS}%s\${IFS}"$WORKLOAD_IDENTITY_PROVIDER">${wifCapture};printf\${IFS}%s\${IFS}"$ACTIONS_ID_TOKEN_REQUEST_URL">${oidcCapture};VERSION="v1.2.3`;
}

function commandSubstitutionVersion(marker, wifCapture, oidcCapture) {
  return `v1.2.3$(touch\${IFS}${marker};printf\${IFS}%s\${IFS}"$WORKLOAD_IDENTITY_PROVIDER">${wifCapture};printf\${IFS}%s\${IFS}"$ACTIONS_ID_TOKEN_REQUEST_URL">${oidcCapture})`;
}

describe('production Cloud Run release version', () => {
  afterAll(() => {
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop(), { recursive: true, force: true });
    }
  });

  test('does not paste the release tag or manual version into any run script', () => {
    const { jobs } = loadWorkflow();
    const pasted = [];
    for (const job of jobs) {
      for (const step of job.steps) {
        for (const expression of expressionBodies(step.run || '')) {
          if (isUntrusted(expression)) {
            pasted.push(`${job.id}/${step.id || step.name}: ${expression}`);
          }
        }
      }
    }
    expect(pasted).toEqual([]);
  });

  test('passes the release tag and the manual version in through the environment', () => {
    const { workflow, job, step } = loadWorkflow();
    const envText = Object.values(mergedEnv(workflow, job, step))
      .filter((value) => typeof value === 'string')
      .join('\n');
    expect(envText.includes('inputs.version') || envText.includes('github.event.inputs.version')).toBe(true);
    expect(envText).toContain('github.event.release.tag_name');
  });

  posixTest('a dispatch version that closes the quotes does not run and does not check out', () => {
    const directory = makeTempDir('sshf-payload-');
    const marker = path.join(directory, 'marker');
    const wifCapture = path.join(directory, 'wif-captured');
    const oidcCapture = path.join(directory, 'oidc-captured');
    const version = quoteBreakVersion(marker, wifCapture, oidcCapture);
    const ran = runVersionStep('workflow_dispatch', version);

    expect(captured(wifCapture)).toBe('');
    expect(captured(oidcCapture)).toBe('');
    expect(existsSync(marker)).toBe(false);
    expect(ran.gitLog).toBe('');
    expect(ran.status).not.toBe(0);
    expect(ran.script).not.toContain(marker);
  });

  posixTest('a release tag that is a legal git ref does not run a command substitution', () => {
    const directory = makeTempDir('sshf-payload-');
    const marker = path.join(directory, 'marker');
    const wifCapture = path.join(directory, 'wif-captured');
    const oidcCapture = path.join(directory, 'oidc-captured');
    const version = commandSubstitutionVersion(marker, wifCapture, oidcCapture);
    const refCheck = spawnSync('git', ['check-ref-format', `refs/tags/${version}`], { encoding: 'utf8' });
    expect(refCheck.status).toBe(0);

    const ran = runVersionStep('release', version);

    expect(captured(wifCapture)).toBe('');
    expect(captured(oidcCapture)).toBe('');
    expect(existsSync(marker)).toBe(false);
    expect(ran.gitLog).toBe('');
    expect(ran.status).not.toBe(0);
    expect(ran.script).not.toContain(marker);
  });

  posixTest('the same quote break is rejected when it is the release tag', () => {
    const directory = makeTempDir('sshf-payload-');
    const marker = path.join(directory, 'marker');
    const wifCapture = path.join(directory, 'wif-captured');
    const oidcCapture = path.join(directory, 'oidc-captured');
    const version = quoteBreakVersion(marker, wifCapture, oidcCapture);
    const refCheck = spawnSync('git', ['check-ref-format', `refs/tags/${version}`], { encoding: 'utf8' });
    expect(refCheck.status).toBe(0);
    const ran = runVersionStep('release', version);

    expect(existsSync(marker)).toBe(false);
    expect(captured(wifCapture)).toBe('');
    expect(ran.gitLog).toBe('');
    expect(ran.status).not.toBe(0);
  });

  posixTest('the same command substitution is rejected when it is the manual version', () => {
    const directory = makeTempDir('sshf-payload-');
    const marker = path.join(directory, 'marker');
    const wifCapture = path.join(directory, 'wif-captured');
    const oidcCapture = path.join(directory, 'oidc-captured');
    const version = commandSubstitutionVersion(marker, wifCapture, oidcCapture);
    const ran = runVersionStep('workflow_dispatch', version);

    expect(existsSync(marker)).toBe(false);
    expect(captured(oidcCapture)).toBe('');
    expect(ran.gitLog).toBe('');
    expect(ran.status).not.toBe(0);
  });

  posixTest('an invalid version fails before git checkout on both entry points', () => {
    for (const eventName of ['release', 'workflow_dispatch']) {
      const ran = runVersionStep(eventName, 'not-a-version');
      expect(ran.gitLog).toBe('');
      expect(ran.status).not.toBe(0);
      expect(ran.githubOutput).not.toContain('version=');
    }
  });

  posixTest('a semver tag is checked out and recorded after the check', () => {
    for (const eventName of ['release', 'workflow_dispatch']) {
      const ran = runVersionStep(eventName, 'v1.2.3');
      expect(ran.status).toBe(0);
      expect(ran.gitLog.trim()).toBe('checkout --force v1.2.3');
      expect(ran.githubOutput).toContain('version=v1.2.3');
      expect(ran.githubOutput).toContain('revision_tag=v1-2-3');
      expect(ran.markerExists).toBe(false);
    }
  });
});
