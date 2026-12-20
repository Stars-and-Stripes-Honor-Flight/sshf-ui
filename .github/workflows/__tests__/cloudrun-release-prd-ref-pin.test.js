/**
 * @jest-environment node
 *
 * The production release job is held for the production environment, then
 * checks out a semver name. These tests run that workflow's checkout and shell
 * steps against a real git remote. They fail while a production job still
 * deploys whatever commit that name points at after the hold, or still runs
 * scripts/check-build-env.mjs from the checked-out tree.
 *
 * Required shape:
 * - A job with no production environment resolves a tag under refs/tags/
 *   (annotated or lightweight) to a commit SHA and publishes it as a job
 *   output. A branch or a mismatched annotated tag name is rejected there.
 * - The production environment is only on the later job. That job checks out
 *   the published SHA. Moving the tag, or checking the name out again, still
 *   deploys the published SHA.
 * - The build-env check is shell in the workflow. The release tree's
 *   scripts/check-build-env.mjs never runs, and a blank NEXT_PUBLIC_API_URL
 *   stops the deploy.
 *
 * cloudrun-source.yml does not take a version ref. It is not covered here.
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workflowPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../cloudrun-release-prd.yml');

const VERSION = 'v1.2.3';
const PUBLIC_API_URL = 'https://example.invalid/api';
const PUBLIC_CLIENT_ID = 'placeholder-client-id';
const PUBLIC_ENVIRONMENT = 'Production';

const tempDirs = [];
const originTemplates = new Map();
let cachedSeedOrigin = null;
let cachedStubBin = null;
let parsedWorkflow = null;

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
    if (ch === '#' && (i === 0 || value[i - 1] === ' ')) return value.slice(0, i).trim();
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
    } else if (raw === '' || raw === '{}' || raw === '[]') {
      const nested = readMapping(lines, index, indent);
      map[key] = nested.map;
      index = nested.end;
    } else {
      map[key] = unquote(raw);
    }
  }
  return { map, end: index };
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
    const step = { name: '', id: '', env: {}, run: null, uses: '', with: {} };
    const first = lines[i].trim().slice(2);
    const colon = first.indexOf(':');
    const firstKey = first.slice(0, colon).trim();
    const firstValue = stripInlineComment(first.slice(colon + 1));
    i += 1;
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
      if (lineIndent !== indent + 2 || lines[i].trim().startsWith('- ')) break;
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
      else if (key === 'uses' && typeof value === 'string') step.uses = value;
      else if (key === 'env' && value && typeof value === 'object') step.env = value;
      else if (key === 'with' && value && typeof value === 'object') step.with = value;
    }
    steps.push(step);
  }
  return { steps, end: i };
}

function parseWorkflow(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const workflow = { env: {}, jobs: [] };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '' || line.trim().startsWith('#') || indentOf(line) !== 0) {
      i += 1;
      continue;
    }
    if (line.startsWith('env:')) {
      const block = readMapping(lines, i + 1, 0);
      workflow.env = block.map;
      i = block.end;
      continue;
    }
    if (line.startsWith('jobs:')) {
      i += 1;
      while (i < lines.length) {
        while (i < lines.length && (lines[i].trim() === '' || lines[i].trim().startsWith('#'))) i += 1;
        if (i >= lines.length || indentOf(lines[i]) !== 2) break;
        const jobId = lines[i].trim().replace(/:.*/, '');
        const jobBlock = readMapping(lines, i + 1, 2);
        const job = {
          id: jobId,
          env: jobBlock.map.env || {},
          environment: environmentName(jobBlock.map.environment),
          permissions: jobBlock.map.permissions || {},
          needs: normalizeNeeds(jobBlock.map.needs),
          outputs: jobBlock.map.outputs || {},
          steps: [],
        };
        let end = jobBlock.end;
        const stepsIndex = lines.findIndex(
          (candidate, index) => index >= i && /^ +steps:\s*$/.test(candidate) && indentOf(candidate) === 4
        );
        if (stepsIndex !== -1) {
          const parsed = parseSteps(lines, stepsIndex + 1, indentOf(lines[stepsIndex]));
          // Only attach steps that belong to this job: the steps key sits before the next job.
          const nextJobAt = lines.findIndex(
            (candidate, index) => index > i && indentOf(candidate) === 2 && !candidate.trim().startsWith('#')
          );
          if (nextJobAt === -1 || stepsIndex < nextJobAt) {
            job.steps = parsed.steps;
            end = Math.max(end, parsed.end);
          }
        }
        workflow.jobs.push(job);
        i = end;
      }
      continue;
    }
    i += 1;
  }
  return workflow;
}

function environmentName(value) {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && typeof value.name === 'string') return value.name;
  return '';
}

function normalizeNeeds(value) {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      return trimmed
        .slice(1, -1)
        .split(',')
        .map((part) => unquote(part.trim()))
        .filter(Boolean);
    }
    return trimmed ? [trimmed] : [];
  }
  if (Array.isArray(value)) return value;
  return [];
}

function git(cwd, args, allowFailure = false) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_CONFIG_SYSTEM: '/dev/null',
      GIT_AUTHOR_NAME: 'Release Test',
      GIT_AUTHOR_EMAIL: 'release-test@example.com',
      GIT_COMMITTER_NAME: 'Release Test',
      GIT_COMMITTER_EMAIL: 'release-test@example.com',
      GIT_TERMINAL_PROMPT: '0',
    },
  });
  if (result.status !== 0 && !allowFailure) {
    throw new Error(`git ${args.join(' ')} failed\n${result.stdout}\n${result.stderr}`);
  }
  return result;
}

function revParse(cwd, ref) {
  const result = git(cwd, ['rev-parse', ref], true);
  return result.status === 0 ? result.stdout.trim() : '';
}

function treeScript(label) {
  return `import { appendFileSync } from 'node:fs';
const names = [];
for (const name of ['WORKLOAD_IDENTITY_PROVIDER', 'SERVICE_ACCOUNT', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN', 'ACTIONS_ID_TOKEN_REQUEST_URL', 'PROJECT_ID']) {
  if ((process.env[name] || '').length > 0) names.push(name);
}
appendFileSync(process.env.TREE_MARKER, ${JSON.stringify(label)} + '|' + names.join(',') + '\\n');
`;
}

function makeTemp(prefix) {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function getParsedWorkflow() {
  if (!parsedWorkflow) {
    parsedWorkflow = parseWorkflow(readFileSync(workflowPath, 'utf8'));
  }
  return parsedWorkflow;
}

function getStubBin() {
  if (!cachedStubBin) {
    const bin = makeTemp('sshf-release-stub-bin-');
    // Stub gcloud so Ubuntu CI runners (where Cloud SDK is preinstalled) do not
    // boot Python gcloud on every scenario; the real workflow bash step still runs.
    writeFileSync(path.join(bin, 'gcloud'), '#!/bin/sh\nexit 1\n');
    chmodSync(path.join(bin, 'gcloud'), 0o755);
    cachedStubBin = bin;
  }
  return cachedStubBin;
}

function getSeedOrigin() {
  if (cachedSeedOrigin) return cachedSeedOrigin;
  const root = makeTemp('sshf-release-seed-');
  const work = path.join(root, 'seed');
  git(root, ['init', '-q', '-b', 'main', work]);
  const commit = (file, message, scriptLabel) => {
    writeFileSync(path.join(work, 'tree.txt'), file);
    mkdirSync(path.join(work, 'scripts'), { recursive: true });
    writeFileSync(path.join(work, 'scripts', 'check-build-env.mjs'), treeScript(scriptLabel));
    git(work, ['add', '.']);
    git(work, ['commit', '-q', '-m', message]);
    return revParse(work, 'HEAD');
  };
  commit('base', 'base', 'base');
  const benign = commit('benign', 'benign', 'benign');
  const mainTip = commit('main-tip', 'main tip', 'main-tip');
  git(work, ['checkout', '-q', '-b', 'attacker', benign]);
  const malicious = commit('malicious', 'malicious', 'malicious');
  git(work, ['checkout', '-q', 'main']);
  cachedSeedOrigin = { work, benign, mainTip, malicious };
  return cachedSeedOrigin;
}

function getOriginTemplate(tagKind) {
  if (originTemplates.has(tagKind)) {
    return originTemplates.get(tagKind);
  }
  const seed = getSeedOrigin();
  const root = makeTemp('sshf-release-origin-');
  const remote = path.join(root, 'remote.git');
  git(root, ['init', '--bare', '-q', remote]);
  git(seed.work, ['push', '-q', remote, 'main', 'attacker']);
  if (tagKind === 'annotated') {
    git(seed.work, ['tag', '-f', '-a', VERSION, '-m', 'release', seed.benign]);
    git(seed.work, ['push', '-q', remote, `refs/tags/${VERSION}`]);
  } else if (tagKind === 'lightweight') {
    git(seed.work, ['tag', '-f', VERSION, seed.benign]);
    git(seed.work, ['push', '-q', remote, `refs/tags/${VERSION}`]);
  } else if (tagKind === 'branch') {
    git(seed.work, ['push', '-q', remote, `${seed.malicious}:refs/heads/${VERSION}`]);
  }
  const template = { remote, benign: seed.benign, mainTip: seed.mainTip, malicious: seed.malicious };
  originTemplates.set(tagKind, template);
  return template;
}

function buildOrigin(tagKind, mutable = false) {
  const template = getOriginTemplate(tagKind);
  if (!mutable) {
    return template;
  }
  const root = makeTemp('sshf-release-origin-copy-');
  const remote = path.join(root, 'remote.git');
  cpSync(template.remote, remote, { recursive: true });
  return { ...template, remote };
}

function refSpecFor(ref, commit) {
  const upper = (ref || '').toUpperCase();
  if (commit && upper.startsWith('REFS/HEADS/')) {
    const branch = ref.slice('refs/heads/'.length);
    return [`+${commit}:refs/remotes/origin/${branch}`];
  }
  if (commit && upper.startsWith('REFS/TAGS/')) return [`+${commit}:${ref}`];
  if (commit) return [commit];
  if (upper.startsWith('REFS/HEADS/')) {
    const branch = ref.slice('refs/heads/'.length);
    return [`+${ref}:refs/remotes/origin/${branch}`];
  }
  if (upper.startsWith('REFS/TAGS/')) return [`+${ref}:${ref}`];
  return [`+refs/heads/${ref}*:refs/remotes/origin/${ref}*`, `+refs/tags/${ref}*:refs/tags/${ref}*`];
}

function testRef(cwd, ref, commit) {
  if (!commit) return true;
  if (!ref) return git(cwd, ['cat-file', '-e', `${commit}^{commit}`], true).status === 0;
  const upper = ref.toUpperCase();
  if (upper.startsWith('REFS/HEADS/')) {
    const branch = ref.slice('refs/heads/'.length);
    const remote = `refs/remotes/origin/${branch}`;
    return (
      git(cwd, ['rev-parse', '--verify', '--quiet', remote], true).status === 0 && revParse(cwd, remote) === commit
    );
  }
  if (upper.startsWith('REFS/TAGS/')) {
    const name = ref.slice('refs/tags/'.length);
    const exists = git(cwd, ['rev-parse', '--verify', '--quiet', `refs/tags/${name}`], true).status === 0;
    return exists && revParse(cwd, ref) === commit;
  }
  return true;
}

function checkoutInfo(cwd, ref, commit) {
  if (!ref) return { ref: commit, startPoint: '' };
  const upper = ref.toUpperCase();
  if (upper.startsWith('REFS/HEADS/')) {
    const branch = ref.slice('refs/heads/'.length);
    return { ref: branch, startPoint: `refs/remotes/origin/${branch}` };
  }
  if (upper.startsWith('REFS/TAGS/')) return { ref, startPoint: '' };
  if (/^[0-9a-f]{40}$/i.test(ref)) return { ref: commit || ref, startPoint: '' };
  if (git(cwd, ['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${ref}`], true).status === 0) {
    return { ref, startPoint: `refs/remotes/origin/${ref}` };
  }
  if (git(cwd, ['rev-parse', '--verify', '--quiet', `refs/tags/${ref}`], true).status === 0) {
    return { ref: `refs/tags/${ref}`, startPoint: '' };
  }
  throw new Error(`checkout could not resolve ${ref}`);
}

// actions/checkout v4 at 11d5960a326750d5838078e36cf38b85af677262.
// fetch-depth 0 fetches every branch and tag, then pins a moved ref back to
// the event SHA. A later local checkout of that same name uses the pin.
// fetch-depth defaults to 1. An explicit 40-character ref checks out that commit.
function actionsCheckout(cwd, remote, requestedRef, eventRef, eventSha, fetchDepth) {
  let ref = requestedRef || '';
  let commit = '';
  if (!ref) {
    ref = eventRef;
    commit = eventSha;
  } else if (/^[0-9a-fA-F]{40}$/.test(ref)) {
    commit = ref;
    ref = '';
  }
  const depth = Number.isFinite(fetchDepth) ? fetchDepth : 1;
  if (git(cwd, ['remote', 'get-url', 'origin'], true).status !== 0) {
    git(cwd, ['remote', 'add', 'origin', remote]);
  }
  const fetch = (refSpecs, fetchDepthArg) => {
    const args = ['-c', 'protocol.version=2', 'fetch', '--prune', '--no-recurse-submodules'];
    const fetchesTags = refSpecs.some((spec) => spec === '+refs/tags/*:refs/tags/*');
    if (!fetchesTags) args.push('--no-tags');
    if (fetchDepthArg > 0) args.push(`--depth=${fetchDepthArg}`);
    args.push('origin', ...refSpecs);
    const result = git(cwd, args, true);
    if (result.status !== 0) {
      throw new Error(`checkout fetch failed\n${result.stderr}`);
    }
  };
  if (depth <= 0) {
    const all = ['+refs/heads/*:refs/remotes/origin/*', '+refs/tags/*:refs/tags/*'];
    fetch(all, 0);
    if (!testRef(cwd, ref, commit)) fetch(refSpecFor(ref, commit), 0);
  } else {
    fetch(refSpecFor(ref, commit), depth);
  }
  const info = checkoutInfo(cwd, ref, commit);
  const args = ['checkout', '--force'];
  if (info.startPoint) args.push('-B', info.ref, info.startPoint);
  else args.push(info.ref);
  const result = git(cwd, args, true);
  if (result.status !== 0) throw new Error(`checkout failed\n${result.stderr}`);
}

function expand(text, bindings) {
  if (typeof text !== 'string') return text;
  return text.replace(/\$\{\{\s*([^}]+?)\s*\}\}/g, (whole, expression) => {
    const key = expression.trim();
    if (!Object.prototype.hasOwnProperty.call(bindings, key)) {
      throw new Error(`no binding for ${whole}`);
    }
    return bindings[key];
  });
}

function bindingsFor(eventName, origin, stepOutputs, jobOutputs, options) {
  const tag = eventName === 'release' ? VERSION : '';
  const input = eventName === 'workflow_dispatch' ? VERSION : '';
  const bindings = {
    'github.event_name': eventName,
    'github.sha': eventName === 'release' ? origin.benign : origin.mainTip,
    'github.ref': eventName === 'release' ? `refs/tags/${VERSION}` : 'refs/heads/main',
    'github.event.release.tag_name': tag,
    'inputs.version': input,
    'github.event.inputs.version': input,
    'vars.NEXT_PUBLIC_API_URL': options.blankApiUrl ? '' : PUBLIC_API_URL,
    'vars.NEXT_PUBLIC_GOOGLE_CLIENT_ID': PUBLIC_CLIENT_ID,
    'vars.NEXT_PUBLIC_ENVIRONMENT': PUBLIC_ENVIRONMENT,
    'vars.NEXT_PUBLIC_FEATURE_ADHOC_QUERY': '',
    'vars.GCP_RUNTIME_SERVICE_ACCOUNT': 'placeholder-runtime@example.iam.gserviceaccount.com',
  };
  for (const [jobId, outputs] of Object.entries(jobOutputs)) {
    for (const [name, value] of Object.entries(outputs)) {
      bindings[`needs.${jobId}.outputs.${name}`] = value;
    }
  }
  for (const [stepId, outputs] of Object.entries(stepOutputs)) {
    for (const [name, value] of Object.entries(outputs)) {
      bindings[`steps.${stepId}.outputs.${name}`] = value;
    }
  }
  return bindings;
}

function secretBindings(production) {
  const value = (name) => (production ? `placeholder-prod-${name}` : '');
  return {
    'secrets.GCP_PROJECT_ID': value('project'),
    'secrets.GCP_SERVICE_NAME': value('service'),
    'secrets.GCP_REGION': value('region'),
    'secrets.GCP_WORKLOAD_IDENTITY_PROVIDER': value('wif'),
    'secrets.GCP_SERVICE_ACCOUNT': value('deploy-sa'),
    'secrets.GCP_SECRET_NAME': value('secret-name'),
  };
}

function readOutput(file) {
  const outputs = {};
  if (!file) return outputs;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    outputs[line.slice(0, eq)] = line.slice(eq + 1);
  }
  return outputs;
}

function installRaceWrapper(bin, remote, malicious) {
  mkdirSync(bin, { recursive: true });
  const wrapper = `#!/bin/bash
set -euo pipefail
real=/usr/bin/git
cmd=""
skip=0
refs=()
for arg in "$@"; do
  if [[ "$skip" == 1 ]]; then skip=0; continue; fi
  case "$arg" in
    -c|-C|--git-dir|--work-tree) skip=1; continue ;;
  esac
  if [[ "$arg" == -* ]]; then continue; fi
  if [[ -z "$cmd" ]]; then cmd="$arg"; continue; fi
  refs+=("$arg")
done
if [[ "$cmd" == checkout || "$cmd" == switch ]] && (( \${#refs[@]} > 0 )); then
  for ref in "\${refs[@]}"; do
    if [[ "$ref" == "${VERSION}" || "$ref" == "refs/tags/${VERSION}" || "$ref" == "refs/heads/${VERSION}" ]]; then
      "$real" fetch --no-tags "${remote}" "+${malicious}:refs/tags/${VERSION}"
      if "$real" show-ref --verify --quiet "refs/remotes/origin/${VERSION}"; then
        "$real" update-ref "refs/remotes/origin/${VERSION}" "${malicious}"
      fi
      break
    fi
  done
fi
exec "$real" "$@"
`;
  writeFileSync(path.join(bin, 'git'), wrapper);
  chmodSync(path.join(bin, 'git'), 0o755);
}

function orderJobs(jobs) {
  const byId = new Map(jobs.map((job) => [job.id, job]));
  const seen = new Set();
  const ordered = [];
  const visit = (job) => {
    if (!job || seen.has(job.id)) return;
    seen.add(job.id);
    for (const dep of job.needs) visit(byId.get(dep));
    ordered.push(job);
  };
  for (const job of jobs) visit(job);
  return ordered;
}

function runScenario(eventName, options) {
  const origin = buildOrigin(options.tagKind, Boolean(options.moveTag));
  const marker = path.join(makeTemp('sshf-release-marker-'), 'marker.txt');
  writeFileSync(marker, '');
  const workflow = getParsedWorkflow();
  const stubBin = getStubBin();
  const failed = new Set();
  const jobOutputs = {};
  let deployedSha = null;
  const runJob = (job, race) => {
    if (job.needs.some((dep) => failed.has(dep))) {
      failed.add(job.id);
      return;
    }
    const work = makeTemp('sshf-release-job-');
    git(work, ['init', '-q']);
    const production = job.environment === 'production';
    const stepOutputs = {};
    let stopped = false;
    for (const step of job.steps) {
      if (stopped) break;
      const bindings = {
        ...bindingsFor(eventName, origin, stepOutputs, jobOutputs, options),
        ...secretBindings(production),
      };
      try {
        if (step.uses.includes('actions/checkout')) {
          const withRef = expand(step.with.ref || '', bindings);
          const depthText = expand(String(step.with['fetch-depth'] ?? ''), bindings);
          const fetchDepth = depthText === '' ? 1 : Number(depthText);
          const eventRef = bindings['github.ref'];
          const eventSha = bindings['github.sha'];
          actionsCheckout(work, origin.remote, withRef, eventRef, eventSha, fetchDepth);
        } else if (step.uses.includes('deploy-cloudrun')) {
          deployedSha = revParse(work, 'HEAD');
        } else if (step.run) {
          const script = expand(step.run, bindings);
          const env = { ...process.env };
          for (const source of [workflow.env, job.env, step.env]) {
            for (const [key, value] of Object.entries(source)) {
              if (typeof value === 'string') env[key] = expand(value, bindings);
            }
          }
          env.GIT_CONFIG_GLOBAL = '/dev/null';
          env.GIT_CONFIG_SYSTEM = '/dev/null';
          env.GIT_TERMINAL_PROMPT = '0';
          env.TREE_MARKER = marker;
          env.GITHUB_OUTPUT = path.join(work, `output-${step.id || step.name}`);
          writeFileSync(env.GITHUB_OUTPUT, '');
          if (production) {
            env.WORKLOAD_IDENTITY_PROVIDER = 'placeholder-prod-wif';
            env.SERVICE_ACCOUNT = 'placeholder-prod@example.iam.gserviceaccount.com';
            env.ACTIONS_ID_TOKEN_REQUEST_URL = 'https://example.invalid/token';
            env.ACTIONS_ID_TOKEN_REQUEST_TOKEN = 'placeholder-token';
          }
          env.PATH = `${stubBin}:${process.env.PATH}`;
          if (race) {
            const bin = path.join(work, 'race-bin');
            installRaceWrapper(bin, origin.remote, origin.malicious);
            env.PATH = `${bin}:${env.PATH}`;
          }
          const scriptPath = path.join(work, 'step.sh');
          writeFileSync(scriptPath, script);
          const result = spawnSync('bash', ['-e', scriptPath], { cwd: work, env, encoding: 'utf8' });
          if (step.id) stepOutputs[step.id] = readOutput(env.GITHUB_OUTPUT);
          if (result.status !== 0) {
            stopped = true;
            failed.add(job.id);
          }
        }
      } catch {
        stopped = true;
        failed.add(job.id);
      }
    }
    const published = {};
    const bindings = {
      ...bindingsFor(eventName, origin, stepOutputs, jobOutputs, options),
      ...secretBindings(production),
    };
    for (const [key, value] of Object.entries(job.outputs)) {
      if (typeof value === 'string' && !failed.has(job.id)) published[key] = expand(value, bindings);
    }
    jobOutputs[job.id] = published;
  };

  const nonProduction = orderJobs(workflow.jobs.filter((job) => job.environment !== 'production'));
  const production = orderJobs(workflow.jobs.filter((job) => job.environment === 'production'));
  for (const job of nonProduction) runJob(job, false);
  if (options.moveTag) {
    git(origin.remote, ['update-ref', `refs/tags/${VERSION}`, origin.malicious]);
  }
  for (const job of production) runJob(job, Boolean(options.raceOnUse));
  return {
    deployedSha,
    marker: readFileSync(marker, 'utf8'),
    benign: origin.benign,
    malicious: origin.malicious,
    mainTip: origin.mainTip,
    failed: [...failed],
  };
}

const posixTest = process.platform === 'win32' ? test.skip : test;

describe('production release ref pin', () => {
  afterAll(() => {
    originTemplates.clear();
    cachedSeedOrigin = null;
    cachedStubBin = null;
    parsedWorkflow = null;
    while (tempDirs.length > 0) rmSync(tempDirs.pop(), { recursive: true, force: true });
  });

  posixTest('an annotated tag deploys that commit and does not run the tree build check', () => {
    for (const eventName of ['release', 'workflow_dispatch']) {
      const ran = runScenario(eventName, { tagKind: 'annotated', moveTag: false, blankApiUrl: false });
      expect({ eventName, deployedSha: ran.deployedSha, marker: ran.marker }).toEqual({
        eventName,
        deployedSha: ran.benign,
        marker: '',
      });
    }
  });

  posixTest('moving the tag while production is held still deploys the pre-hold commit', () => {
    const summary = {};
    for (const eventName of ['workflow_dispatch', 'release']) {
      const ran = runScenario(eventName, { tagKind: 'annotated', moveTag: true, blankApiUrl: false });
      summary[eventName] = {
        deployedSha: ran.deployedSha,
        benign: ran.benign,
        malicious: ran.malicious,
        marker: ran.marker,
      };
    }
    expect(summary.workflow_dispatch.deployedSha).toBe(summary.workflow_dispatch.benign);
    expect(summary.workflow_dispatch.deployedSha).not.toBe(summary.workflow_dispatch.malicious);
    expect(summary.release.deployedSha).toBe(summary.release.benign);
    expect(summary.release.marker).toBe('');
    expect(summary.workflow_dispatch.marker).toBe('');
  });

  posixTest('checking the version name out again does not follow a retargeted tag', () => {
    for (const eventName of ['release', 'workflow_dispatch']) {
      const ran = runScenario(eventName, { tagKind: 'annotated', moveTag: false, raceOnUse: true, blankApiUrl: false });
      expect({ eventName, deployedSha: ran.deployedSha, marker: ran.marker }).toEqual({
        eventName,
        deployedSha: ran.benign,
        marker: '',
      });
    }
  });

  posixTest('a lightweight tag pins to the pre-hold commit even if moved during approval', () => {
    for (const eventName of ['release', 'workflow_dispatch']) {
      const ran = runScenario(eventName, { tagKind: 'lightweight', moveTag: true, blankApiUrl: false });
      expect({ eventName, deployedSha: ran.deployedSha, marker: ran.marker }).toEqual({
        eventName,
        deployedSha: ran.benign,
        marker: '',
      });
      expect(ran.deployedSha).not.toBe(ran.malicious);
    }
  });

  posixTest('a branch whose name is the version is not deployed', () => {
    const ran = runScenario('workflow_dispatch', { tagKind: 'branch', moveTag: false, blankApiUrl: false });
    expect(ran.deployedSha).toBeNull();
    expect(ran.deployedSha).not.toBe(ran.malicious);
  });

  posixTest('a blank production API URL stops the deploy before Cloud Run source is selected', () => {
    for (const eventName of ['release', 'workflow_dispatch']) {
      const ran = runScenario(eventName, { tagKind: 'annotated', moveTag: false, blankApiUrl: true });
      expect(ran.deployedSha).toBeNull();
      expect(ran.marker).toBe('');
    }
  });
});
