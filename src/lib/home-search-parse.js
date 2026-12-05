/**
 * Parse home-page search text into structured query parts and validate against
 * the search catalog.
 */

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
const MAX_TEXT_CHARS = 200;
const MAX_CONDITIONS = 25;
const DEFAULT_LIMIT = 25;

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

function resolveFieldKey(key, fieldsByName) {
  if (Object.hasOwn(ALIASES, key)) {
    return ALIASES[key];
  }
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
  const colon = token.indexOf(':');
  const key = token.slice(0, colon);
  if (Object.hasOwn(ALIASES, key)) {
    return true;
  }
  return fieldsByName.has(key);
}

function enumOptionsForField(fieldDef, types) {
  if (!fieldDef) {
    return [];
  }
  if (types?.length === 1 && fieldDef.optionsByRecordType?.[types[0]]) {
    return fieldDef.optionsByRecordType[types[0]];
  }
  return fieldDef.options ?? [];
}

function matchEnumValue(fieldDef, raw, types) {
  const options = enumOptionsForField(fieldDef, types);
  const byValue = options.find((option) => option.value === raw);
  if (byValue) {
    return byValue.value;
  }
  const byLabel = options.find((option) => option.label === raw);
  if (byLabel) {
    return byLabel.label;
  }
  return null;
}

function enumValueStillPossible(fieldDef, candidate) {
  const options = enumOptionsForField(fieldDef, undefined);
  return options.some(
    (option) =>
      option.value === candidate
      || option.label === candidate
      || option.label.startsWith(candidate)
      || (candidate.length > 0 && option.value.startsWith(candidate))
  );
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
      const isExact = options.some((option) => option.value === candidate || option.label === candidate);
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
      const num = Number(raw);
      if (Number.isNaN(num)) {
        return null;
      }
      return num;
    }
    case 'date': {
      if (!DATE_RE.test(raw)) {
        return null;
      }
      const [year, month, day] = raw.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));
      if (
        date.getUTCFullYear() !== year
        || date.getUTCMonth() !== month - 1
        || date.getUTCDate() !== day
      ) {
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
  if (fieldDef?.type === 'text' && valuePart === '' && !Object.hasOwn(ALIASES, key)) {
    return null;
  }
  const value = fieldDef?.type === 'text' ? valuePart : coerced;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return { field: resolved.field, op: resolved.op, value };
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
  const fieldsByName = catalogFieldMap(catalog);
  const tokens = (input ?? '').trim().split(/\s+/).filter(Boolean);

  let types;
  const conditions = [];
  const textParts = [];

  let index = 0;
  while (index < tokens.length) {
    const token = tokens[index];

    if (isTypeKeyword(token)) {
      types = [TYPE_KEYWORDS[token.toLowerCase()]];
      index += 1;
      continue;
    }

    if (isKeyToken(token, fieldsByName)) {
      const colon = token.indexOf(':');
      const key = token.slice(0, colon);
      const { rawValue, nextIndex: next } = collectFieldValue(tokens, index, fieldsByName, key);
      const condition = tryCondition(`${key}:${rawValue}`, fieldsByName, types);
      if (condition) {
        conditions.push(condition);
      } else {
        textParts.push(tokens.slice(index, next).join(' '));
      }
      index = next;
      continue;
    }

    textParts.push(token);
    index += 1;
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

export function buildStructuredRequest(parsed, catalog = null) {
  const reasons = validationReasons(parsed, catalog);
  if (reasons.length > 0) {
    return { ok: false, reasons };
  }

  const body = { limit: DEFAULT_LIMIT };
  if (parsed.types?.length) {
    body.types = parsed.types;
  }
  if (parsed.text) {
    body.text = parsed.text;
  }
  if (parsed.conditions?.length) {
    body.conditions = parsed.conditions;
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
    if (!options.some((option) => option.value === entry)) {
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
    return `${label}: ${condition.value[0]} – ${condition.value[1]}`;
  }

  let display = condition.value;
  if (fieldDef?.type === 'enum') {
    const options = fieldDef.options ?? [];
    const match = options.find((option) => option.value === condition.value);
    display = match?.label ?? condition.value;
  }
  return `${label}: ${display}`;
}

export function formatTypeChipLabel(type) {
  return type;
}