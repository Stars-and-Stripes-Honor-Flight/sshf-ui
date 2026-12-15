import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Response and schema examples in docs/openapi.json are published with the
 * public repository. They must stay on the same synthetic vocabulary the rest
 * of the spec already uses. A logistics-database paste shows up as a CouchDB
 * document id, a person or staff name outside that vocabulary, a city outside
 * the placeholder cities, an SSHF flight label, or a numeric waitlist group.
 *
 * A replacement passes when:
 * - document ids are not 32-character hex strings
 * - person and staff names are Example/Sample/Placeholder wording or
 *   John|Jane|Alex|Sam + optional Q + Doe|Smith|Public|Example|Sample
 * - cities are Example/Sample/Placeholder wording, or Chicago, Madison,
 *   Springfield, or New York, with an optional state
 * - flight labels do not use the SSHF- operations prefix unless the value
 *   also says example, sample, or placeholder
 * - group labels are not numeric logistics keys such as 853-3
 */

const DOC_ID = /^[0-9a-f]{32}$/i;
const SYNTHETIC_TOKEN = /\b(?:example|sample|placeholder)\b/i;
const PLACEHOLDER_PERSON = /^(?:john|jane|alex|sam)(?:\s+q\.?)?\s+(?:doe|smith|public|example|sample)$/i;
const PLACEHOLDER_CITY = /^(?:chicago|madison|springfield|new york)(?:\s*,\s*[a-z]{2})?$/i;
const PRODUCTION_FLIGHT = /\bSSHF-[A-Za-z0-9]+\b/;
const PRODUCTION_GROUP = /^\d{2,}-\d+$/;
const PERSON_KEYS = new Set(['name', 'recby', 'pairing']);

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
 * @param {unknown} spec
 * @returns {{ pointer: string, reason: string }[]}
 */
export function findProductionRecordExamples(spec) {
  /** @type {{ pointer: string, reason: string }[]} */
  const findings = [];

  const visitExample = (value, pointer) => {
    walk(value, pointer);
  };

  const push = (pointer, reason) => {
    findings.push({ pointer, reason });
  };

  const considerPerson = (pointer, value) => {
    if (typeof value !== 'string' || !looksLikePersonDisplay(value)) {
      return;
    }
    if (!isSyntheticPersonName(value)) {
      push(pointer, 'non-synthetic-person-name');
    }
    const extra = splitParenthetical(value).extra;
    if (extra && isProductionFlightLabel(extra)) {
      push(pointer, 'production-flight-label');
    }
  };

  const walk = (value, pointer) => {
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${pointer}/${index}`));
      return;
    }
    if (!value || typeof value !== 'object') {
      return;
    }

    const record = /** @type {Record<string, unknown>} */ (value);
    const first = record['First-Name'] ?? record.first;
    const middle = record['Middle-Name'] ?? record.middle;
    const last = record['Last-Name'] ?? record.last;
    if (typeof first === 'string' || typeof middle === 'string' || typeof last === 'string') {
      const full = [first, middle, last].filter((part) => typeof part === 'string' && part).join(' ');
      considerPerson(`${pointer}/name`, full);
    }

    for (const [key, child] of Object.entries(record)) {
      const childPointer = `${pointer}/${escapePointer(key)}`;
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
      if (
        (key === 'flight' || key === 'change' || key === 'name') &&
        typeof child === 'string' &&
        isProductionFlightLabel(child)
      ) {
        push(childPointer, 'production-flight-label');
      }
      if (key === 'group' && typeof child === 'string' && isProductionGroup(child)) {
        push(childPointer, 'production-group-label');
      }
      walk(child, childPointer);
    }
  };

  const collect = (node, pointer) => {
    if (Array.isArray(node)) {
      node.forEach((item, index) => collect(item, `${pointer}/${index}`));
      return;
    }
    if (!node || typeof node !== 'object') {
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      const childPointer = `${pointer}/${escapePointer(key)}`;
      if (key === 'example') {
        visitExample(child, childPointer);
        continue;
      }
      if (key === 'examples' && child && typeof child === 'object' && !Array.isArray(child)) {
        for (const [name, example] of Object.entries(child)) {
          const examplePointer = `${childPointer}/${escapePointer(name)}`;
          if (example && typeof example === 'object' && 'value' in example) {
            visitExample(example.value, `${examplePointer}/value`);
          } else {
            visitExample(example, examplePointer);
          }
        }
        continue;
      }
      collect(child, childPointer);
    }
  };

  collect(spec, '');
  return findings;
}

function loadCommittedSpec() {
  const specPath = path.join(process.cwd(), 'docs', 'openapi.json');
  return JSON.parse(readFileSync(specPath, 'utf8'));
}

describe('OpenAPI examples do not publish logistics records', () => {
  test('accepts the placeholder vocabulary used by the other examples', () => {
    const spec = {
      paths: {
        '/search': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: {
                      rows: [
                        {
                          id: 'doc1',
                          value: {
                            name: 'John Smith',
                            city: 'Chicago',
                            flight: 'F23',
                            pairing: 'Jane Doe',
                            pairingId: 'guard1',
                          },
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
        },
        '/waitlist': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    examples: {
                      veterans: {
                        value: [
                          {
                            _id: 'vet123',
                            name: { first: 'John', last: 'Smith' },
                            address: { city: 'Chicago', state: 'IL' },
                          },
                        ],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          VeteranApp: {
            example: {
              _id: 'a1b2c3',
              name: { first: 'John', middle: 'Q', last: 'Public' },
              address: { city: 'Madison', email: 'john@example.com' },
              emerg_contact: { name: 'Jane Public' },
            },
          },
        },
      },
    };

    expect(findProductionRecordExamples(spec)).toEqual([]);
  });

  test('flags document ids, identities, cities, flight labels, and groups pasted from logistics records', () => {
    const spec = {
      paths: {
        '/recent-activity': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: [
                      {
                        id: 'a'.repeat(32),
                        name: 'Pat Sampleton',
                        city: 'Smallville, WI',
                        recby: 'Casey Operator',
                        change: 'changed flight from: None to: SSHF-Demo1',
                      },
                    ],
                  },
                },
              },
            },
          },
        },
        '/flights': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: [{ _id: 'b'.repeat(32), name: 'SSHF-DemoFlight', flight_date: '2011-11-05' }],
                  },
                },
              },
            },
          },
        },
        '/waitlist/veteran-groups': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: [{ group: '853-9', names: ['Riley Quinlan (SSHF-Demo1)', 'Alex Public'] }],
                  },
                },
              },
            },
          },
        },
      },
    };

    const findings = findProductionRecordExamples(spec);

    expect(findings).toEqual([
      {
        pointer: '/paths/~1recent-activity/get/responses/200/content/application~1json/example/0/id',
        reason: 'production-document-id',
      },
      {
        pointer: '/paths/~1recent-activity/get/responses/200/content/application~1json/example/0/name',
        reason: 'non-synthetic-person-name',
      },
      {
        pointer: '/paths/~1recent-activity/get/responses/200/content/application~1json/example/0/city',
        reason: 'non-synthetic-city',
      },
      {
        pointer: '/paths/~1recent-activity/get/responses/200/content/application~1json/example/0/recby',
        reason: 'non-synthetic-person-name',
      },
      {
        pointer: '/paths/~1recent-activity/get/responses/200/content/application~1json/example/0/change',
        reason: 'production-flight-label',
      },
      {
        pointer: '/paths/~1flights/get/responses/200/content/application~1json/example/0/_id',
        reason: 'production-document-id',
      },
      {
        pointer: '/paths/~1flights/get/responses/200/content/application~1json/example/0/name',
        reason: 'production-flight-label',
      },
      {
        pointer: '/paths/~1waitlist~1veteran-groups/get/responses/200/content/application~1json/example/0/group',
        reason: 'production-group-label',
      },
      {
        pointer: '/paths/~1waitlist~1veteran-groups/get/responses/200/content/application~1json/example/0/names/0',
        reason: 'non-synthetic-person-name',
      },
      {
        pointer: '/paths/~1waitlist~1veteran-groups/get/responses/200/content/application~1json/example/0/names/0',
        reason: 'production-flight-label',
      },
    ]);
  });

  test('still flags a production document id when the surrounding example uses placeholder names', () => {
    const spec = {
      paths: {
        '/flights': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: [{ _id: 'c'.repeat(32), name: 'Example Flight', flight_date: '2011-11-05' }],
                  },
                },
              },
            },
          },
        },
      },
    };

    expect(findProductionRecordExamples(spec)).toEqual([
      {
        pointer: '/paths/~1flights/get/responses/200/content/application~1json/example/0/_id',
        reason: 'production-document-id',
      },
    ]);
  });

  test('accepts synthetic replacements for those same operations', () => {
    const spec = {
      paths: {
        '/recent-activity': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: [
                      {
                        id: 'example-guardian-1',
                        name: 'Jane Doe',
                        city: 'Springfield, IL',
                        recby: 'Example Staff',
                        change: 'changed flight from: None to: F23',
                      },
                    ],
                  },
                },
              },
            },
          },
        },
        '/flights': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: [{ _id: 'example-flight-1', name: 'F23', flight_date: '2011-11-05', completed: true }],
                  },
                },
              },
            },
          },
        },
        '/waitlist/veteran-groups': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    example: [{ group: 'example-group-1', names: ['John Smith (F23)', 'Alex Public'] }],
                  },
                },
              },
            },
          },
        },
      },
    };

    expect(findProductionRecordExamples(spec)).toEqual([]);
  });

  test('the committed public spec has no logistics-database examples', () => {
    expect(findProductionRecordExamples(loadCommittedSpec())).toEqual([]);
  });
});
