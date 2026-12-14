/**
 * One snapshot of the document's style rules, reused until a sheet grows.
 * Layout tests walk these rules many times per example. Reading cssRules and
 * cssText from jsdom on every call dominated the flight-details roster tests.
 */

let cachedVersion = null;
let cachedEntries = [];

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
}

/** Style rules in document order, including rules nested in @media. */
export function getStyleEntries() {
  const version = sheetVersion();
  if (version === cachedVersion) {
    return cachedEntries;
  }
  const entries = [];
  for (const sheet of document.styleSheets) {
    try {
      collect(sheet.cssRules, '', entries);
    } catch {
      // Ignore sheets the browser will not expose.
    }
  }
  cachedEntries = entries;
  cachedVersion = version;
  return cachedEntries;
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
  const classes = [...element.classList];
  const chunks = [];
  for (const entry of getStyleEntries()) {
    for (const className of classes) {
      if (entry.selectorText.includes(`.${className}`)) {
        chunks.push(entry.cssText);
      }
    }
  }
  return chunks.join('\n');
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
