/**
 * Parse home-page search text into structured query parts and validate against
 * the search catalog.
 */

import {
  StructuredSearchRequest,
  structuredSearchRequestBookmarkMax,
  structuredSearchRequestConditionsMax,
  structuredSearchRequestTextMax,
} from '@/schemas/generated/structuredSearchRequest.zod';

const TYPE_KEYWORDS = {
  vet: 'Veteran',
  veteran: 'Veteran',
  guardian: 'Guardian',
  gdn: 'Guardian',
};

const ALIASES = {
  flight: { field: 'flight.id', op: 'contains' },
  bus: { field: 'flight.bus', op: 'is' },
  status: { field: 'flight.status', op: 'is' },
  city: { field: 'address.city', op: 'equals' },
};

const MAX_TEXT_WORDS = 4;
const MAX_TEXT_CHARS = structuredSearchRequestTextMax;
const MAX_CONDITIONS = structuredSearchRequestConditionsMax;
const DEFAULT_LIMIT = 25;
const RECORD_TYPES = StructuredSearchRequest.shape.types.unwrap().element.options;
const STRUCTURED_OPERATORS = new Set(
  StructuredSearchRequest.shape.conditions.unwrap().element.shape.op.options
);

export const STRUCTURED_SEARCH_OPERATORS = [...STRUCTURED_OPERATORS];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isTypeKeyword(token) {
  return Object.hasOwn(TYPE_KEYWORDS, token.toLowerCase());
}

function catalogFieldMap(catalog) {
  const map = new Map();
  for (const entry of catalog?.fields ?? []) {
    map.set(entry.field, entry);
  }
  return map;
}

function defaultOpForType(fieldType) {
  switch (fieldType) {
    case 'text':
      return 'contains';
    case 'enum':
    case 'boolean':
      return 'is';
    case 'number':
    case 'date':
      return 'equals';
    default:
      return 'equals';
  }
}

function fold(value) {
  return String(value ?? '').toLowerCase();
}

function resolveFieldKey(key, fieldsByName) {
  const alias = ALIASES[fold(key)];
  if (alias) {
    return alias;
  }
  // Catalog paths keep their exact spelling. `flight.booksOrdered` is a field;
  // `flight.booksordered` stays free text.
  if (fieldsByName.has(key)) {
    const fieldDef = fieldsByName.get(key);
    return { field: fieldDef.field, op: defaultOpForType(fieldDef.type) };
  }
  return null;
}

function isKeyToken(token, fieldsByName) {
  if (!token.includes(':')) {
    return false;
  }
  const key = token.slice(0, token.indexOf(':'));
  if (!key) {
    return false;
  }
  return resolveFieldKey(key, fieldsByName) !== null;
}

export function enumOptionsForField(fieldDef, types) {
  if (!fieldDef) {
    return [];
  }
  if (types?.length === 1 && fieldDef.optionsByRecordType?.[types[0]]) {
    return fieldDef.optionsByRecordType[types[0]];
  }
  return fieldDef.options ?? [];
}

export function isValidIsoDate(raw) {
  if (typeof raw !== 'string' || !DATE_RE.test(raw)) {
    return false;
  }
  const [year, month, day] = raw.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
  );
}

function matchEnumValue(fieldDef, raw, types) {
  const options = enumOptionsForField(fieldDef, types);
  const folded = fold(raw);
  const byValue = options.find((option) => fold(option.value) === folded);
  if (byValue) {
    return byValue.value;
  }
  const byLabel = options.find((option) => fold(option.label) === folded);
  if (byLabel) {
    return byLabel.label;
  }
  return null;
}

function enumValueStillPossible(fieldDef, candidate) {
  const folded = fold(candidate);
  const options = enumOptionsForField(fieldDef, undefined);
  return options.some((option) => {
    const value = fold(option.value);
    const label = fold(option.label);
    return (
      value === folded
      || label === folded
      || label.startsWith(folded)
      || (folded.length > 0 && value.startsWith(folded))
    );
  });
}

function collectFieldValue(tokens, startIndex, fieldsByName, key) {
  const token = tokens[startIndex];
  const colon = token.indexOf(':');
  const initial = token.slice(colon + 1);
  const parts = initial ? [initial] : [];
  let next = startIndex + 1;

  const resolved = resolveFieldKey(key, fieldsByName);
  const fieldDef = resolved ? fieldsByName.get(resolved.field) : null;

  if (fieldDef?.type === 'enum') {
    while (next < tokens.length) {
      const candidate = parts.join(' ');
      const options = enumOptionsForField(fieldDef, undefined);
      const folded = fold(candidate);
      const isExact = options.some(
        (option) => fold(option.value) === folded || fold(option.label) === folded
      );
      if (isExact) {
        break;
      }
      if (isKeyToken(tokens[next], fieldsByName) || isTypeKeyword(tokens[next])) {
        break;
      }
      const extended = parts.concat(tokens[next]).join(' ');
      if (!enumValueStillPossible(fieldDef, extended)) {
        break;
      }
      parts.push(tokens[next]);
      next += 1;
    }
    return { rawValue: parts.join(' '), nextIndex: next };
  }

  while (next < tokens.length && !isKeyToken(tokens[next], fieldsByName) && !isTypeKeyword(tokens[next])) {
    parts.push(tokens[next]);
    next += 1;
  }
  return { rawValue: parts.join(' '), nextIndex: next };
}

function coerceTypedValue(fieldDef, raw, types) {
  if (!fieldDef) {
    return null;
  }

  switch (fieldDef.type) {
    case 'text':
      return raw;
    case 'enum': {
      if (!raw) {
        return null;
      }
      return matchEnumValue(fieldDef, raw, types);
    }
    case 'number': {
      if (raw === '') {
        return null;
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        return null;
      }
      return num;
    }
    case 'date': {
      if (!isValidIsoDate(raw)) {
        return null;
      }
      return raw;
    }
    case 'boolean': {
      if (raw === 'true') {
        return true;
      }
      if (raw === 'false') {
        return false;
      }
      return null;
    }
    default:
      return null;
  }
}

function tryCondition(keyToken, fieldsByName, types) {
  const colon = keyToken.indexOf(':');
  const key = keyToken.slice(0, colon);
  const valuePart = keyToken.slice(colon + 1);
  const resolved = resolveFieldKey(key, fieldsByName);
  if (!resolved) {
    return null;
  }
  const fieldDef = fieldsByName.get(resolved.field);
  const coerced = coerceTypedValue(fieldDef, valuePart, types);
  if (coerced === null && fieldDef?.type !== 'text') {
    return null;
  }
  if (fieldDef?.type === 'text' && valuePart === '' && !Object.hasOwn(ALIASES, fold(key))) {
    return null;
  }
  const value = fieldDef?.type === 'text' ? valuePart : coerced;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return { field: resolved.field, op: resolved.op, value };
}

function fieldDefForKey(key, fieldsByName) {
  const resolved = resolveFieldKey(key, fieldsByName);
  if (!resolved) {
    return null;
  }
  return fieldsByName.get(resolved.field) ?? null;
}

function allEnumForms(fieldDef) {
  const forms = [];
  const push = (options) => {
    for (const option of options ?? []) {
      forms.push(option.value, option.label);
    }
  };
  push(fieldDef.options);
  if (fieldDef.optionsByRecordType) {
    for (const options of Object.values(fieldDef.optionsByRecordType)) {
      push(options);
    }
  }
  return forms;
}

/**
 * A trailing space finishes a value only when another word cannot still belong
 * to it. Text runs until the next known key. An enum can still grow while the
 * candidate is a proper prefix of a longer option (`bus:Alpha ` → Alpha Green).
 * Prefix checks ignore case, matching `matchEnumValue`.
 */
function valueCanTakeAnotherWord(fieldDef, candidate) {
  if (!fieldDef) {
    return false;
  }
  if (fieldDef.type === 'text') {
    return true;
  }
  if (fieldDef.type !== 'enum') {
    return false;
  }
  const prefix = `${fold(candidate)} `;
  return allEnumForms(fieldDef).some((form) => fold(form).startsWith(prefix));
}

function walkSegments(input, catalog, initialTypes) {
  const fieldsByName = catalogFieldMap(catalog);
  // Whitespace after a colon is optional: `bus: Alpha` and `bus:Alpha` both
  // start at the key token and keep reading words until the value is finished
  // or the next token is a known key.
  const tokens = (input ?? '').trim().split(/\s+/).filter(Boolean);
  const segments = [];
  let types = initialTypes;
  let index = 0;

  while (index < tokens.length) {
    const token = tokens[index];

    if (isTypeKeyword(token)) {
      types = [TYPE_KEYWORDS[token.toLowerCase()]];
      segments.push({
        kind: 'keyword',
        raw: token,
        types,
        valid: true,
        canTakeAnotherWord: false,
      });
      index += 1;
      continue;
    }

    if (isKeyToken(token, fieldsByName)) {
      const colon = token.indexOf(':');
      const key = token.slice(0, colon);
      const { rawValue, nextIndex } = collectFieldValue(tokens, index, fieldsByName, key);
      const condition = tryCondition(`${key}:${rawValue}`, fieldsByName, types);
      const fieldDef = fieldDefForKey(key, fieldsByName);
      segments.push({
        kind: 'field',
        raw: tokens.slice(index, nextIndex).join(' '),
        condition,
        valid: Boolean(condition),
        canTakeAnotherWord: valueCanTakeAnotherWord(fieldDef, rawValue),
      });
      index = nextIndex;
      continue;
    }

    segments.push({
      kind: 'text',
      raw: token,
      valid: false,
      canTakeAnotherWord: false,
    });
    index += 1;
  }

  return { segments, trailingWhitespace: /\s$/.test(input ?? '') };
}

function segmentFinished(segment, { isLast, flush, trailingWhitespace }) {
  if (!segment.valid) {
    return false;
  }
  if (!isLast || flush) {
    return true;
  }
  return trailingWhitespace && !segment.canTakeAnotherWord;
}

function validationReasons({ types, text, conditions }, catalog) {
  const reasons = [];
  const wordCount = text?.trim() ? text.trim().split(/\s+/).length : 0;
  if (wordCount > MAX_TEXT_WORDS) {
    reasons.push(`Free text is limited to ${MAX_TEXT_WORDS} words.`);
  }
  if (text && text.length > MAX_TEXT_CHARS) {
    reasons.push(`Free text is limited to ${MAX_TEXT_CHARS} characters.`);
  }
  if ((conditions?.length ?? 0) > MAX_CONDITIONS) {
    reasons.push(`At most ${MAX_CONDITIONS} filter conditions are allowed.`);
  }
  for (const condition of conditions ?? []) {
    if (!STRUCTURED_OPERATORS.has(condition.op)) {
      reasons.push(`Operator ${condition.op} is not a supported search operator.`);
    }
  }

  const fieldsByName = catalogFieldMap(catalog);
  if (types?.length === 1) {
    for (const condition of conditions ?? []) {
      const fieldDef = fieldsByName.get(condition.field);
      if (fieldDef && !fieldDef.recordTypes.includes(types[0])) {
        reasons.push(
          `Field ${condition.field} does not apply to ${types[0]} records (allowed: ${fieldDef.recordTypes.join(', ')}).`
        );
      }
    }
  }

  return reasons;
}

export function parseSearchText(input, catalog = null) {
  const { segments } = walkSegments(input, catalog);
  let types;
  const conditions = [];
  const textParts = [];

  for (const segment of segments) {
    if (segment.kind === 'keyword') {
      types = segment.types;
      continue;
    }
    if (segment.kind === 'field' && segment.condition) {
      conditions.push(segment.condition);
      continue;
    }
    textParts.push(segment.raw);
  }

  const text = textParts.join(' ');
  const reasons = validationReasons({ types, text, conditions }, catalog);
  const validation = { valid: reasons.length === 0, reasons };

  const result = { text, conditions, validation };
  if (types) {
    result.types = types;
  }
  return result;
}

/**
 * Split a live search box into chips that are finished and text still being
 * typed. One rule for every supported key (record-type keywords, aliases, and
 * full catalog paths; `phone:` is not a key):
 *
 * A token that validates is committed when the user has moved past it — a
 * following token the value did not absorb, Enter/Search (`flush`), or a
 * trailing space. A trailing space does not commit a value that can still
 * take another word (any text value, or an enum prefix such as `bus:Alpha`).
 * Alias keys and record-type keywords match in any case. Catalog paths keep
 * their exact spelling. A space after the colon (`bus: Alpha red`) is the same
 * token. The posted value is the canonical option code when the text matches a
 * code, or the canonical label when it matches a label. Invalid tokens stay in
 * `remainder` exactly as typed.
 */
export function partitionSearchDraft(input, catalog = null, { flush = false, types: initialTypes } = {}) {
  const raw = input ?? '';
  const { segments, trailingWhitespace } = walkSegments(raw, catalog, initialTypes);
  let types;
  const conditions = [];
  const remainderParts = [];
  let committed = false;
  let keptLast = false;

  segments.forEach((segment, index) => {
    const isLast = index === segments.length - 1;
    if (segmentFinished(segment, { isLast, flush, trailingWhitespace })) {
      committed = true;
      if (segment.kind === 'keyword') {
        types = segment.types;
      } else if (segment.condition) {
        conditions.push(segment.condition);
      }
      return;
    }
    remainderParts.push(segment.raw);
    if (isLast) {
      keptLast = true;
    }
  });

  if (!committed) {
    return { conditions: [], remainder: raw };
  }

  let remainder = remainderParts.join(' ');
  if (trailingWhitespace && keptLast) {
    remainder = remainder ? `${remainder} ` : ' ';
  }

  const result = { conditions, remainder };
  if (types) {
    result.types = types;
  }
  return result;
}

function requestTypes(types) {
  const selected = (types ?? []).filter((type) => RECORD_TYPES.includes(type));
  return selected.length ? selected : [...RECORD_TYPES];
}

function contractCondition(condition) {
  const next = { field: condition.field, op: condition.op };
  if (Object.hasOwn(condition, 'value')) {
    next.value = condition.value;
  }
  return next;
}

export function buildStructuredRequest(parsed, catalog = null) {
  const reasons = validationReasons(parsed, catalog);
  if (reasons.length > 0) {
    return { ok: false, reasons };
  }

  const body = { types: requestTypes(parsed.types), limit: DEFAULT_LIMIT };
  if (parsed.text?.trim()) {
    body.text = parsed.text;
  }
  if (parsed.conditions?.length) {
    body.conditions = parsed.conditions.map(contractCondition);
  }
  return { ok: true, body };
}

/**
 * A body safe to POST: only StructuredSearchRequest properties, at least one
 * record type, and a bookmark only when the caller is paging.
 */
export function structuredSearchPayload(source, bookmark) {
  const built = buildStructuredRequest({
    types: source?.types,
    text: source?.text,
    conditions: source?.conditions,
  });
  if (!built.ok) {
    return built;
  }

  const body = { ...built.body };
  if (typeof source?.limit === 'number' && source.limit >= 1 && source.limit <= 100) {
    body.limit = source.limit;
  }
  if (bookmark !== undefined && bookmark !== null && bookmark !== '') {
    if (typeof bookmark !== 'string' || bookmark.length > structuredSearchRequestBookmarkMax) {
      return {
        ok: false,
        reasons: [`Pagination bookmark is limited to ${structuredSearchRequestBookmarkMax} characters.`],
      };
    }
    body.bookmark = bookmark;
  }
  return { ok: true, body };
}

export function shapeCondition(fieldDef, { op, value, valueTo }) {
  const base = { field: fieldDef.field, op };
  if (op === 'is_empty' || op === 'is_not_empty') {
    return base;
  }
  if (op === 'between') {
    if (fieldDef.type === 'date') {
      return { ...base, value: [value, valueTo] };
    }
    return { ...base, value: [Number(value), Number(valueTo)] };
  }
  if (fieldDef.type === 'number') {
    return { ...base, value: Number(value) };
  }
  if (fieldDef.type === 'boolean') {
    const bool = value === true || value === 'true';
    return { ...base, value: bool };
  }
  if (fieldDef.type === 'enum' && Array.isArray(value)) {
    return { ...base, value };
  }
  return { ...base, value };
}

function operatorAllowed(fieldDef, op) {
  return fieldDef.operators?.includes(op);
}

function validateConditionEnum(fieldDef, condition, types) {
  if (fieldDef.type !== 'enum' || condition.op === 'is_empty' || condition.op === 'is_not_empty') {
    return null;
  }
  const options = enumOptionsForField(fieldDef, types);
  const values = Array.isArray(condition.value) ? condition.value : [condition.value];
  for (const entry of values) {
    if (!options.some((option) => option.value === entry || option.label === entry)) {
      return entry;
    }
  }
  return null;
}

export function validateSavedSearch(saved, catalog) {
  const fieldsByName = catalogFieldMap(catalog);
  const types = saved.query?.types;

  for (const condition of saved.query?.conditions ?? []) {
    const fieldDef = fieldsByName.get(condition.field);
    if (!fieldDef) {
      return {
        valid: false,
        needsUpdate: true,
        reason: `Unknown field ${condition.field}`,
      };
    }
    if (!operatorAllowed(fieldDef, condition.op)) {
      return {
        valid: false,
        needsUpdate: true,
        reason: `Operator ${condition.op} is not allowed for ${condition.field}`,
      };
    }
    if (types?.length === 1 && !fieldDef.recordTypes.includes(types[0])) {
      return {
        valid: false,
        needsUpdate: true,
        reason: `Field ${condition.field} does not apply to ${types[0]} records`,
      };
    }
    const badOption = validateConditionEnum(fieldDef, condition, types);
    if (badOption !== null) {
      return {
        valid: false,
        needsUpdate: true,
        reason: `Value ${badOption} is not valid for ${condition.field}`,
      };
    }
  }

  return { valid: true, needsUpdate: false };
}

function formatEnumEntry(fieldDef, entry) {
  const options = fieldDef.options ?? [];
  const match = options.find((option) => option.value === entry);
  return match?.label ?? entry;
}

export function formatConditionChipLabel(condition, catalog) {
  const fieldsByName = catalogFieldMap(catalog);
  const fieldDef = fieldsByName.get(condition.field);
  const label = fieldDef?.label ?? condition.field;

  if (condition.op === 'is_empty') {
    return `${label}: is empty`;
  }
  if (condition.op === 'is_not_empty') {
    return `${label}: is not empty`;
  }
  if (condition.op === 'between') {
    if (Array.isArray(condition.value) && condition.value.length >= 2) {
      return `${label}: ${condition.value[0]} – ${condition.value[1]}`;
    }
    return `${label}: ${condition.value ?? ''}`;
  }

  let display = condition.value;
  if (Array.isArray(condition.value)) {
    display = condition.value
      .map((entry) => (fieldDef?.type === 'enum' ? formatEnumEntry(fieldDef, entry) : entry))
      .join(', ');
  } else if (fieldDef?.type === 'enum') {
    display = formatEnumEntry(fieldDef, condition.value);
  }

  switch (condition.op) {
    case 'is_not':
      return `${label}: is not ${display}`;
    case 'before':
      return `${label}: before ${display}`;
    case 'after':
      return `${label}: after ${display}`;
    case 'starts_with':
      return `${label}: starts with ${display}`;
    case 'wildcard':
      return `${label}: matches ${display}`;
    default:
      return `${label}: ${display}`;
  }
}

export function formatTypeChipLabel(type) {
  return type;
}