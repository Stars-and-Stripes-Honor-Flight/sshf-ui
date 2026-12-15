/**
 * One snapshot of the document's style rules, reused until a sheet grows.
 * Layout tests walk these rules many times per example. Reading cssRules and
 * cssText from jsdom on every call dominated the flight-details roster tests.
 */

const CLASS_TOKEN_RE = /\.([A-Za-z0-9_-]+)/g;

let cachedVersion = null;
let cachedEntries = [];
let cachedByClass = new Map();

function sheetVersion() {
  const parts = [];
  for (const sheet of document.styleSheets) {
    try {
      parts.push(sheet.cssRules.length);
    } catch {
      parts.push('x');
    }
  }
  return parts.join(',');
}

function collect(rules, media, out) {
  for (const rule of rules) {
    if (rule.type === 4) {
      collect(rule.cssRules, rule.conditionText || rule.media?.mediaText || '', out);
      continue;
    }
    if ((rule.type === 12 || rule.type === 99) && rule.cssRules) {
      collect(rule.cssRules, media, out);
      continue;
    }
    if (rule.cssRules && !rule.selectorText) {
      collect(rule.cssRules, media, out);
      continue;
    }
    if (!rule.style || !rule.selectorText) {
      continue;
    }
    out.push({
      index: out.length,
      selectorText: rule.selectorText,
      cssText: rule.cssText,
      media: media || '',
      style: rule.style,
    });
  }
}

export function invalidateStyleRuleCache() {
  cachedVersion = null;
  cachedEntries = [];
  cachedByClass = new Map();
}

function ensureStyleCache() {
  const version = sheetVersion();
  if (version === cachedVersion) {
    return;
  }
  const entries = [];
  for (const sheet of document.styleSheets) {
    try {
      collect(sheet.cssRules, '', entries);
    } catch {
      // Ignore sheets the browser will not expose.
    }
  }
  const byClass = new Map();
  for (const entry of entries) {
    const seen = new Set();
    for (const match of entry.selectorText.matchAll(CLASS_TOKEN_RE)) {
      const className = match[1];
      if (seen.has(className)) {
        continue;
      }
      seen.add(className);
      let list = byClass.get(className);
      if (!list) {
        list = [];
        byClass.set(className, list);
      }
      list.push(entry);
    }
  }
  cachedEntries = entries;
  cachedByClass = byClass;
  cachedVersion = version;
}

/** Style rules in document order, including rules nested in @media. */
export function getStyleEntries() {
  ensureStyleCache();
  return cachedEntries;
}

/** Deduplicated style entries whose selector references any class in `classList`, in document order. */
export function getEntriesForClasses(classList) {
  if (!classList?.length) {
    return [];
  }
  ensureStyleCache();
  const seen = new Set();
  const matches = [];
  for (const className of classList) {
    const bucket = cachedByClass.get(className);
    if (!bucket) {
      continue;
    }
    for (const entry of bucket) {
      if (!seen.has(entry.index)) {
        seen.add(entry.index);
        matches.push(entry);
      }
    }
  }
  matches.sort((a, b) => a.index - b.index);
  return matches;
}

/**
 * cssText of every rule whose selector mentions one of the element's classes.
 * A rule is repeated once per matching class, in class-list order, matching
 * the roster tests that joined those strings and matched them with a regex.
 */
export function classCss(element) {
  if (!element?.classList?.length) {
    return '';
  }
  ensureStyleCache();
  const classes = [...element.classList];
  const pairs = [];
  for (let classIdx = 0; classIdx < classes.length; classIdx += 1) {
    const bucket = cachedByClass.get(classes[classIdx]);
    if (!bucket) {
      continue;
    }
    for (const entry of bucket) {
      pairs.push({ entryIndex: entry.index, classIdx, cssText: entry.cssText });
    }
  }
  pairs.sort((a, b) => a.entryIndex - b.entryIndex || a.classIdx - b.classIdx);
  return pairs.map((item) => item.cssText).join('\n');
}

export function selectorMatches(element, selectorText) {
  return selectorText.split(',').some((part) => {
    const selector = part.trim();
    if (!selector) {
      return false;
    }
    try {
      return element.matches(selector);
    } catch {
      return false;
    }
  });
}
