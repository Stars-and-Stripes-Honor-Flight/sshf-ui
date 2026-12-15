/**
 * @jest-environment node
 *
 * docs/Veteran_Data_Example.json and docs/Guardian_Data_Example.json are on
 * the default branch of the public repository. They must stay synthetic.
 * Production document ids, revisions, and real contact details in those
 * files are readable without the Google sign-in and records:read permission
 * the API requires for the same record shape.
 *
 * Failures name field paths only. They do not print field values.
 */

import fs from 'fs';
import path from 'path';

const EXAMPLE_RECORDS = [
  { file: 'docs/Veteran_Data_Example.json', type: 'Veteran' },
  { file: 'docs/Guardian_Data_Example.json', type: 'Guardian' },
];

const RESERVED_EMAIL_DOMAINS = new Set(['example.com', 'example.org', 'example.net']);
const SYNTHETIC_TEXT = /example|sample/i;
const PHONE_KEYS = new Set(['phone', 'phone_day', 'phone_mbl', 'phone_eve', 'pref_phone']);
const PERSON_NAME_KEYS = new Set(['first', 'middle', 'last', 'nickname']);
const ADDRESS_TEXT_KEYS = new Set(['street', 'city', 'county']);
const FICTIONAL_BIRTH_DATE = '1900-01-01';
const FICTIONAL_ZIP = '00000';
const COUCH_DOCUMENT_ID = /^[a-f0-9]{32}$/;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

function readRecord(relativePath) {
  const absolute = path.join(process.cwd(), relativePath);
  return JSON.parse(fs.readFileSync(absolute, 'utf8'));
}

function walk(node, segments, visit) {
  if (Array.isArray(node)) {
    node.forEach((item, index) => walk(item, [...segments, String(index)], visit));
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      walk(value, [...segments, key], visit);
    }
    return;
  }
  visit(segments, node);
}

function isFictionalPhone(value) {
  const digits = String(value).replace(/\D/g, '');
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (national.length !== 10) {
    return false;
  }
  const exchange = national.slice(3, 6);
  const line = national.slice(6);
  return exchange === '555' && line >= '0100' && line <= '0199';
}

function productionRecordPaths(record) {
  const problems = [];

  if (Object.prototype.hasOwnProperty.call(record, '_rev')) {
    problems.push('_rev');
  }

  walk(record, [], (segments, value) => {
    const key = segments[segments.length - 1];
    const parent = segments[segments.length - 2];
    const fieldPath = segments.join('.');

    if ((key === '_id' || key === 'id') && typeof value === 'string' && COUCH_DOCUMENT_ID.test(value)) {
      problems.push(fieldPath);
    }

    if (typeof value === 'string' && value.includes('@')) {
      const emails = value.match(EMAIL_PATTERN) || [];
      const liveDomain = emails.some((email) => {
        const domain = email.split('@')[1].toLowerCase();
        return !RESERVED_EMAIL_DOMAINS.has(domain);
      });
      if (liveDomain) {
        problems.push(fieldPath);
      }
    }

    if (PHONE_KEYS.has(key) && value != null && String(value).trim() !== '' && !isFictionalPhone(value)) {
      problems.push(fieldPath);
    }

    if (key === 'birth_date' && value !== '' && value !== FICTIONAL_BIRTH_DATE) {
      problems.push(fieldPath);
    }

    const personName = key === 'name' || (parent === 'name' && PERSON_NAME_KEYS.has(key));
    if (personName && typeof value === 'string' && value.trim() !== '' && !SYNTHETIC_TEXT.test(value)) {
      problems.push(fieldPath);
    }

    if (ADDRESS_TEXT_KEYS.has(key) && typeof value === 'string' && value.trim() !== '' && !SYNTHETIC_TEXT.test(value)) {
      problems.push(fieldPath);
    }

    if (key === 'zip' && value != null && String(value).trim() !== '' && String(value) !== FICTIONAL_ZIP) {
      problems.push(fieldPath);
    }

    if (
      (key === 'created_by' || key === 'updated_by') &&
      typeof value === 'string' &&
      value.trim() !== '' &&
      !SYNTHETIC_TEXT.test(value)
    ) {
      problems.push(fieldPath);
    }
  });

  return problems;
}

describe('public example records', () => {
  test.each(EXAMPLE_RECORDS)('$file is a synthetic $type record', ({ file, type }) => {
    const record = readRecord(file);

    expect(record.type).toBe(type);
    expect(productionRecordPaths(record)).toEqual([]);
  });
});
