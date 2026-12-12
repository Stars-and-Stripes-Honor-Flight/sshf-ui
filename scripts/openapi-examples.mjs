/**
 * docs/openapi.json is published with the public repository, so its examples
 * must stay on the synthetic vocabulary used across the spec. An example that
 * carries a CouchDB document id, a person or staff name outside that
 * vocabulary, a non-placeholder city, an SSHF- flight label, or a numeric
 * waitlist group looks like a logistics-database record and is dropped.
 */

const DOC_ID = /^[0-9a-f]{32}$/i;
const SYNTHETIC_TOKEN = /\b(?:example|sample|placeholder)\b/i;
const PLACEHOLDER_PERSON = /^(?:john|jane|alex|sam)(?:\s+q\.?)?\s+(?:doe|smith|public|example|sample)$/i;
const PLACEHOLDER_CITY = /^(?:chicago|madison|springfield|new york)(?:\s*,\s*[a-z]{2})?$/i;
const PRODUCTION_FLIGHT = /\bSSHF-[A-Za-z0-9]+\b/;
const PRODUCTION_GROUP = /^\d{2,}-\d+$/;
const PERSON_KEYS = new Set(['name', 'recby', 'pairing']);
const FLIGHT_KEYS = new Set(['flight', 'change', 'name']);

function escapePointer(segment) {
  return String(segment).replaceAll('~', '~0').replaceAll('/', '~1');
}

function splitParenthetical(value) {
  const match = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(value.trim());
  if (!match) {
    return { name: value.trim(), extra: null };
  }
  return { name: match[1].trim(), extra: match[2].trim() };
}

function isSyntheticPersonName(value) {
  if (SYNTHETIC_TOKEN.test(value)) {
    return true;
  }
  return PLACEHOLDER_PERSON.test(splitParenthetical(value).name);
}

function looksLikePersonDisplay(value) {
  return /\s/.test(splitParenthetical(value).name);
}

function isProductionFlightLabel(value) {
  if (typeof value !== 'string' || SYNTHETIC_TOKEN.test(value)) {
    return false;
  }
  return PRODUCTION_FLIGHT.test(value);
}

function isProductionCity(value) {
  const trimmed = value.trim();
  if (!trimmed || SYNTHETIC_TOKEN.test(trimmed) || PLACEHOLDER_CITY.test(trimmed)) {
    return false;
  }
  return true;
}

function isProductionGroup(value) {
  const trimmed = value.trim();
  if (!trimmed || SYNTHETIC_TOKEN.test(trimmed)) {
    return false;
  }
  return PRODUCTION_GROUP.test(trimmed);
}

/**
 * @param {unknown} example
 * @param {string} pointer
 * @returns {{ pointer: string, reason: string }[]}
 */
function inspectExample(example, pointer) {
  /** @type {{ pointer: string, reason: string }[]} */
  const findings = [];
  const push = (at, reason) => findings.push({ pointer: at, reason });

  const considerPerson = (at, value) => {
    if (typeof value !== 'string' || !looksLikePersonDisplay(value)) {
      return;
    }
    if (!isSyntheticPersonName(value)) {
      push(at, 'non-synthetic-person-name');
    }
    const extra = splitParenthetical(value).extra;
    if (extra && isProductionFlightLabel(extra)) {
      push(at, 'production-flight-label');
    }
  };

  const walk = (value, at) => {
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${at}/${index}`));
      return;
    }
    if (!value || typeof value !== 'object') {
      return;
    }

    const first = value['First-Name'] ?? value.first;
    const middle = value['Middle-Name'] ?? value.middle;
    const last = value['Last-Name'] ?? value.last;
    if (typeof first === 'string' || typeof middle === 'string' || typeof last === 'string') {
      const full = [first, middle, last].filter((part) => typeof part === 'string' && part).join(' ');
      considerPerson(`${at}/name`, full);
    }

    for (const [key, child] of Object.entries(value)) {
      const childPointer = `${at}/${escapePointer(key)}`;
      if ((key === 'id' || key === '_id') && typeof child === 'string' && DOC_ID.test(child)) {
        push(childPointer, 'production-document-id');
      }
      if (PERSON_KEYS.has(key) && typeof child === 'string') {
        considerPerson(childPointer, child);
      }
      if (key === 'names' && Array.isArray(child)) {
        child.forEach((item, index) => {
          if (typeof item === 'string') {
            considerPerson(`${childPointer}/${index}`, item);
          }
        });
      }
      if (key === 'city' && typeof child === 'string' && isProductionCity(child)) {
        push(childPointer, 'non-synthetic-city');
      }
      if (FLIGHT_KEYS.has(key) && isProductionFlightLabel(child)) {
        push(childPointer, 'production-flight-label');
      }
      if (key === 'group' && typeof child === 'string' && isProductionGroup(child)) {
        push(childPointer, 'production-group-label');
      }
      walk(child, childPointer);
    }
  };

  if (typeof example === 'string') {
    if (DOC_ID.test(example)) {
      push(pointer, 'production-document-id');
    }
    if (isProductionFlightLabel(example)) {
      push(pointer, 'production-flight-label');
    }
  }
  walk(example, pointer);
  return findings;
}

/**
 * Visits every `example` and named `examples` entry in the spec. `onExample`
 * returns true to drop that example from its parent.
 */
function visitExamples(node, pointer, onExample) {
  if (Array.isArray(node)) {
    node.forEach((item, index) => visitExamples(item, `${pointer}/${index}`, onExample));
    return;
  }
  if (!node || typeof node !== 'object') {
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    const childPointer = `${pointer}/${escapePointer(key)}`;
    if (key === 'example') {
      if (onExample(child, childPointer)) {
        delete node[key];
      }
      continue;
    }
    if (key === 'examples' && child && typeof child === 'object' && !Array.isArray(child)) {
      for (const [name, example] of Object.entries(child)) {
        const examplePointer = `${childPointer}/${escapePointer(name)}`;
        const dropped =
          example && typeof example === 'object' && 'value' in example
            ? onExample(example.value, `${examplePointer}/value`)
            : onExample(example, examplePointer);
        if (dropped) {
          delete child[name];
        }
      }
      if (!Object.keys(child).length) {
        delete node[key];
      }
      continue;
    }
    visitExamples(child, childPointer, onExample);
  }
}

/**
 * @param {unknown} spec
 * @returns {{ pointer: string, reason: string }[]}
 */
export function findProductionRecordExamples(spec) {
  /** @type {{ pointer: string, reason: string }[]} */
  const findings = [];
  visitExamples(structuredClone(spec), '', (example, pointer) => {
    findings.push(...inspectExample(example, pointer));
    return false;
  });
  return findings;
}

/**
 * Returns a copy of the spec with every example that looks like a logistics
 * record removed, plus the JSON pointers of the removed examples.
 *
 * @template T
 * @param {T} spec
 * @returns {{ spec: T, removed: string[] }}
 */
export function stripProductionRecordExamples(spec) {
  const copy = structuredClone(spec);
  /** @type {string[]} */
  const removed = [];
  visitExamples(copy, '', (example, pointer) => {
    if (inspectExample(example, pointer).length) {
      removed.push(pointer);
      return true;
    }
    return false;
  });
  return { spec: copy, removed };
}
