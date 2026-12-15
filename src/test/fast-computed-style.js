/**
 * Indexed replacement for JSDOM's `window.getComputedStyle`.
 *
 * JSDOM scans every rule in `document.styleSheets` via `nwsapi` on every
 * `getComputedStyle` call and discards its document cache on any DOM mutation.
 * Emotion inserts hundreds of `.css-*` rules, so `getByRole`, `userEvent`,
 * `toBeVisible`, and MUI effects spent ~40-70% of test CPU time re-scanning
 * unrelated class selectors.
 *
 * This helper:
 * 1. Indexes UA and author stylesheet rules by rightmost `.class` and tag name.
 * 2. Matches common UA and Emotion/MUI selectors in plain JS before falling
 *    back to `nwsapi`.
 * 3. Reuses cached declarations and computed-style proxies across calls until
 *    JSDOM synchronously clears `docImpl._styleCache` on DOM mutations.
 * 4. Resolves color properties lazily so visibility/role queries skip
 *    `cssstyle` and `@asamuzakjp/css-color` work when colors are not read.
 */
import { createRequire } from 'node:module';

const SIMPLE_CLASS_RE = /^\.[A-Za-z_-][A-Za-z0-9_-]*$/;
const SIMPLE_TAG_RE = /^[a-z][a-z0-9-]*$/;
const MULTI_CLASS_RE = /^(?:\.[A-Za-z_-][A-Za-z0-9_-]*){2,}$/;
const TAG_CLASS_RE = /^([a-z][a-z0-9-]*)((?:\.[A-Za-z_-][A-Za-z0-9_-]*)+)$/;
const DESCENDANT_CLASS_RE = /^\.([A-Za-z_-][A-Za-z0-9_-]*)\s+\.([A-Za-z_-][A-Za-z0-9_-]*)$/;
const CHILD_CLASS_RE = /^\.([A-Za-z_-][A-Za-z0-9_-]*)\s*>\s*\.([A-Za-z_-][A-Za-z0-9_-]*)$/;
const CLASS_TOKEN_RE = /\.([A-Za-z_-][A-Za-z0-9_-]*)/;
const TAG_PREFIX_RE = /^([A-Za-z][A-Za-z0-9-]*)/;
const INDEX_KEY_RE = /^\d+$/;

const originalByWindow = new WeakMap();
const installedWindows = new WeakSet();
const nwsapiByDoc = new WeakMap();
const docImplByDoc = new WeakMap();
const fastCacheBySentinel = new WeakMap();

let deps = null;
let cacheEpoch = 0;
let cachedAuthorKey = null;
let cachedAuthorSheets = [];
let cachedAuthorLengths = [];
let cachedAuthorIndex = null;

function initDeps() {
  if (deps) {
    return deps;
  }
  const rootRequire = createRequire(import.meta.url);
  const jsdomRequire = createRequire(rootRequire.resolve('jsdom/package.json'));
  const { CSSStyleDeclaration } = jsdomRequire('cssstyle');
  const cssom = jsdomRequire('rrweb-cssom');
  const nwsapi = jsdomRequire('nwsapi');
  const defaultStyleSheet = jsdomRequire('./lib/jsdom/browser/default-stylesheet');
  const { getSpecifiedColor, getComputedOrUsedColor } = jsdomRequire('./lib/jsdom/living/helpers/colors');
  const { propertiesWithResolvedValueImplemented } = jsdomRequire('./lib/jsdom/living/helpers/style-rules');

  const parsed = cssom.parse(defaultStyleSheet);
  const uaIndex = createEmptyIndex();
  indexRules(parsed.cssRules, uaIndex, { nextOrder: 0, nextRuleId: 0 });

  const resolvedPropertyNames = Object.keys(propertiesWithResolvedValueImplemented);
  const camelToResolvedKebab = Object.create(null);
  for (let i = 0; i < resolvedPropertyNames.length; i += 1) {
    const kebab = resolvedPropertyNames[i];
    const camel = kebab.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    camelToResolvedKebab[camel] = kebab;
  }

  deps = {
    CSSStyleDeclaration,
    getSpecifiedColor,
    getComputedOrUsedColor,
    nwsapi,
    propertiesWithResolvedValueImplemented,
    resolvedPropertyNames,
    camelToResolvedKebab,
    uaIndex,
  };
  return deps;
}

function matchesDontThrow(element, selector) {
  const doc = element.ownerDocument;
  let matcher = nwsapiByDoc.get(doc);
  if (!matcher) {
    matcher = deps.nwsapi({
      document: doc,
      DOMException: doc.defaultView?.DOMException ?? globalThis.DOMException,
    });
    matcher.configure({
      LOGERRORS: false,
      VERBOSITY: false,
      IDS_DUPES: true,
      MIXEDCASE: true,
    });
    nwsapiByDoc.set(doc, matcher);
  }
  return matcher.match(selector, element);
}

function getDocImpl(doc) {
  if (docImplByDoc.has(doc)) {
    return docImplByDoc.get(doc);
  }
  const symbols = Object.getOwnPropertySymbols(doc);
  let found = null;
  for (let i = 0; i < symbols.length; i += 1) {
    const candidate = doc[symbols[i]];
    if (candidate && typeof candidate === 'object' && '_ownerDocument' in candidate && '_styleCache' in candidate) {
      found = candidate;
      break;
    }
  }
  docImplByDoc.set(doc, found);
  return found;
}

function splitSelectors(selectorText) {
  const result = [];
  let parenDepth = 0;
  let bracketDepth = 0;
  let start = 0;
  let inQuote = null;

  for (let i = 0; i < selectorText.length; i += 1) {
    const ch = selectorText[i];
    if (inQuote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '(') {
      parenDepth += 1;
    } else if (ch === ')') {
      if (parenDepth > 0) parenDepth -= 1;
    } else if (ch === '[') {
      bracketDepth += 1;
    } else if (ch === ']') {
      if (bracketDepth > 0) bracketDepth -= 1;
    } else if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      const part = selectorText.slice(start, i).trim();
      if (part) result.push(part);
      start = i + 1;
    }
  }

  const tail = selectorText.slice(start).trim();
  if (tail) result.push(tail);
  return result;
}

function rightmostCompound(selector) {
  let parenDepth = 0;
  let bracketDepth = 0;
  let lastCombinator = -1;
  let inQuote = null;

  for (let i = 0; i < selector.length; i += 1) {
    const ch = selector[i];
    if (inQuote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '(') {
      parenDepth += 1;
    } else if (ch === ')') {
      if (parenDepth > 0) parenDepth -= 1;
    } else if (ch === '[') {
      bracketDepth += 1;
    } else if (ch === ']') {
      if (bracketDepth > 0) bracketDepth -= 1;
    } else if (parenDepth === 0 && bracketDepth === 0) {
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '>' || ch === '+' || ch === '~') {
        lastCombinator = i;
      }
    }
  }

  return selector.slice(lastCombinator + 1);
}

function stripNestedSegments(compound) {
  let out = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let inQuote = null;

  for (let i = 0; i < compound.length; i += 1) {
    const ch = compound[i];
    if (inQuote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '(') {
      parenDepth += 1;
    } else if (ch === ')') {
      if (parenDepth > 0) parenDepth -= 1;
    } else if (ch === '[') {
      bracketDepth += 1;
    } else if (ch === ']') {
      if (bracketDepth > 0) bracketDepth -= 1;
    } else if (parenDepth === 0 && bracketDepth === 0) {
      out += ch;
    }
  }

  return out;
}

function createEmptyIndex() {
  return {
    byClass: new Map(),
    byTag: new Map(),
    universal: [],
  };
}

function pushToBucket(map, key, entry) {
  let list = map.get(key);
  if (!list) {
    list = [];
    map.set(key, list);
  }
  list.push(entry);
}

function addRuleToIndex(index, rule, state) {
  if (!rule.selectorText || !rule.style) {
    return;
  }
  const ruleId = state.nextRuleId;
  state.nextRuleId += 1;

  for (const selector of splitSelectors(rule.selectorText)) {
    const order = state.nextOrder;
    state.nextOrder += 1;

    if (SIMPLE_CLASS_RE.test(selector)) {
      pushToBucket(index.byClass, selector.slice(1), {
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: true,
        fastMatcher: null,
      });
      continue;
    }

    if (SIMPLE_TAG_RE.test(selector)) {
      pushToBucket(index.byTag, selector, {
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: true,
        fastMatcher: null,
      });
      continue;
    }

    if (selector === '[hidden]') {
      index.universal.push({
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: false,
        fastMatcher: (el) => el.hasAttribute('hidden'),
      });
      continue;
    }

    if (selector === ':root') {
      index.universal.push({
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: false,
        fastMatcher: (el) => el === el.ownerDocument.documentElement,
      });
      continue;
    }

    if (selector === 'input[type="hidden"]' || selector === 'input[type=hidden]') {
      pushToBucket(index.byTag, 'input', {
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: false,
        fastMatcher: (el) =>
          el.localName === 'input' && (el.getAttribute('type') || '').toLowerCase() === 'hidden',
      });
      continue;
    }

    if (MULTI_CLASS_RE.test(selector)) {
      const classes = selector.slice(1).split('.');
      const key = classes[classes.length - 1];
      pushToBucket(index.byClass, key, {
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: false,
        fastMatcher: (el) => {
          for (let i = 0; i < classes.length - 1; i += 1) {
            if (!el.classList.contains(classes[i])) return false;
          }
          return true;
        },
      });
      continue;
    }

    const tagClassMatch = TAG_CLASS_RE.exec(selector);
    if (tagClassMatch) {
      const tag = tagClassMatch[1];
      const classes = tagClassMatch[2].slice(1).split('.');
      const key = classes[classes.length - 1];
      pushToBucket(index.byClass, key, {
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: false,
        fastMatcher: (el) => {
          if (el.localName !== tag) return false;
          for (let i = 0; i < classes.length - 1; i += 1) {
            if (!el.classList.contains(classes[i])) return false;
          }
          return true;
        },
      });
      continue;
    }

    const descMatch = DESCENDANT_CLASS_RE.exec(selector);
    if (descMatch) {
      const leftClass = descMatch[1];
      const rightClass = descMatch[2];
      pushToBucket(index.byClass, rightClass, {
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: false,
        fastMatcher: (el) => {
          let parent = el.parentElement;
          while (parent) {
            if (parent.classList.contains(leftClass)) return true;
            parent = parent.parentElement;
          }
          return false;
        },
      });
      continue;
    }

    const childMatch = CHILD_CLASS_RE.exec(selector);
    if (childMatch) {
      const leftClass = childMatch[1];
      const rightClass = childMatch[2];
      pushToBucket(index.byClass, rightClass, {
        order,
        ruleId,
        style: rule.style,
        selector,
        simpleMatch: false,
        fastMatcher: (el) => Boolean(el.parentElement?.classList?.contains(leftClass)),
      });
      continue;
    }

    const stripped = stripNestedSegments(rightmostCompound(selector));
    const entry = {
      order,
      ruleId,
      style: rule.style,
      selector,
      simpleMatch: false,
      fastMatcher: null,
    };

    const classMatch = CLASS_TOKEN_RE.exec(stripped);
    if (classMatch) {
      pushToBucket(index.byClass, classMatch[1], entry);
      continue;
    }

    const tagMatch = TAG_PREFIX_RE.exec(stripped);
    if (tagMatch) {
      pushToBucket(index.byTag, tagMatch[1].toLowerCase(), entry);
      continue;
    }

    index.universal.push(entry);
  }
}

function indexRules(cssRules, index, state) {
  for (let i = 0; i < cssRules.length; i += 1) {
    const rule = cssRules[i];
    if (rule.media) {
      if (Array.prototype.indexOf.call(rule.media, 'screen') !== -1) {
        indexRules(rule.cssRules, index, state);
      }
    } else {
      addRuleToIndex(index, rule, state);
    }
  }
}

function getAuthorIndex(doc) {
  const sheets = doc.styleSheets;
  const count = sheets.length;

  if (
    cachedAuthorIndex &&
    cachedAuthorKey === doc &&
    cachedAuthorSheets.length === count
  ) {
    let unchanged = true;
    for (let i = 0; i < count; i += 1) {
      const sheet = sheets[i];
      let len = -1;
      try {
        len = sheet.cssRules.length;
      } catch {
        len = -1;
      }
      if (sheet !== cachedAuthorSheets[i] || len !== cachedAuthorLengths[i]) {
        unchanged = false;
        break;
      }
    }
    if (unchanged) {
      return cachedAuthorIndex;
    }
  }

  const index = createEmptyIndex();
  const state = { nextOrder: 0, nextRuleId: 0 };
  const nextSheets = [];
  const nextLengths = [];

  for (let i = 0; i < count; i += 1) {
    const sheet = sheets[i];
    nextSheets.push(sheet);
    try {
      const rules = sheet.cssRules;
      nextLengths.push(rules.length);
      indexRules(rules, index, state);
    } catch {
      nextLengths.push(-1);
    }
  }

  cachedAuthorKey = doc;
  cachedAuthorSheets = nextSheets;
  cachedAuthorLengths = nextLengths;
  cachedAuthorIndex = index;
  return index;
}

function getDocStyleCache(doc) {
  const authorIndex = getAuthorIndex(doc);
  const docImpl = getDocImpl(doc);
  if (!docImpl) {
    return {
      authorIndex,
      declCache: new Map(),
      computedCache: null,
    };
  }

  const current = docImpl._styleCache;
  const existing = current ? fastCacheBySentinel.get(current) : null;
  if (existing && existing.epoch === cacheEpoch && existing.authorIndex === authorIndex) {
    return existing;
  }

  const sentinel = new WeakMap();
  docImpl._styleCache = sentinel;
  const bucket = {
    epoch: cacheEpoch,
    authorIndex,
    declCache: new WeakMap(),
    computedCache: new WeakMap(),
  };
  fastCacheBySentinel.set(sentinel, bucket);
  return bucket;
}

function applyStyleProperties(declaration, style) {
  for (let i = 0; i < style.length; i += 1) {
    const property = style[i];
    const value = style.getPropertyValue(property);
    if (value === 'unset') {
      declaration.removeProperty(property);
    } else {
      declaration.setProperty(property, value, style.getPropertyPriority(property));
    }
  }
}

function collectCandidates(index, element) {
  const buckets = [];
  if (index.universal.length > 0) {
    buckets.push(index.universal);
  }
  const tagName = (element.localName || element.tagName || '').toLowerCase();
  const tagBucket = tagName ? index.byTag.get(tagName) : null;
  if (tagBucket) {
    buckets.push(tagBucket);
  }
  const classes = element.classList;
  if (classes && classes.length > 0) {
    for (let i = 0; i < classes.length; i += 1) {
      const classBucket = index.byClass.get(classes[i]);
      if (classBucket) {
        buckets.push(classBucket);
      }
    }
  }

  if (buckets.length === 0) {
    return null;
  }
  if (buckets.length === 1) {
    return buckets[0];
  }

  const merged = [];
  for (let i = 0; i < buckets.length; i += 1) {
    const bucket = buckets[i];
    for (let j = 0; j < bucket.length; j += 1) {
      merged.push(bucket[j]);
    }
  }
  merged.sort((a, b) => a.order - b.order);
  return merged;
}

function applyIndex(declaration, index, element) {
  const candidates = collectCandidates(index, element);
  if (!candidates) {
    return;
  }

  let lastRuleId = -1;
  const isHtml = element.namespaceURI === 'http://www.w3.org/1999/xhtml';

  for (let i = 0; i < candidates.length; i += 1) {
    const entry = candidates[i];
    if (entry.ruleId === lastRuleId) {
      continue;
    }
    let matched;
    if (entry.simpleMatch) {
      matched = isHtml || matchesDontThrow(element, entry.selector);
    } else if (entry.fastMatcher) {
      matched = entry.fastMatcher(element);
    } else {
      matched = matchesDontThrow(element, entry.selector);
    }
    if (matched) {
      lastRuleId = entry.ruleId;
      applyStyleProperties(declaration, entry.style);
    }
  }
}

function getDeclarationForElement(element, authorIndex, declCache) {
  const cached = declCache.get(element);
  if (cached) {
    return cached;
  }

  const declaration = new deps.CSSStyleDeclaration();

  applyIndex(declaration, deps.uaIndex, element);
  applyIndex(declaration, authorIndex, element);

  if (element.style && element.style.length > 0) {
    applyStyleProperties(declaration, element.style);
  }

  declCache.set(element, declaration);
  return declaration;
}

function getSpecifiedValue(element, property, authorIndex, declCache) {
  const { initial, inherited, computedValue } = deps.propertiesWithResolvedValueImplemented[property];
  const cascade = getDeclarationForElement(element, authorIndex, declCache).getPropertyValue(property);

  if (cascade !== '') {
    if (computedValue === 'computed-color') {
      return deps.getSpecifiedColor(cascade);
    }
    return cascade;
  }

  if (inherited && element.parentElement !== null) {
    return getComputedValue(element.parentElement, property, authorIndex, declCache);
  }

  return initial;
}

function getComputedValue(element, property, authorIndex, declCache) {
  const { computedValue, initial } = deps.propertiesWithResolvedValueImplemented[property];
  if (computedValue === 'as-specified') {
    return getSpecifiedValue(element, property, authorIndex, declCache);
  }

  if (computedValue === 'computed-color') {
    const specifiedValue = getSpecifiedValue(element, property, authorIndex, declCache);
    if (specifiedValue === 'currentcolor') {
      if (property === 'color') {
        if (element.parentElement !== null) {
          return getComputedValue(element.parentElement, 'color', authorIndex, declCache);
        }
        return initial;
      }
      return getComputedValue(element, 'color', authorIndex, declCache);
    }
    return deps.getComputedOrUsedColor(specifiedValue);
  }

  throw new TypeError(`Internal error: unrecognized computed value instruction '${computedValue}'`);
}

function createComputedStyleProxy(elt, rawDecl, authorIndex, declCache) {
  const resolvedCache = Object.create(null);
  let materialized = null;

  function resolveProp(kebabName) {
    if (!(kebabName in resolvedCache)) {
      resolvedCache[kebabName] = getComputedValue(elt, kebabName, authorIndex, declCache);
    }
    return resolvedCache[kebabName];
  }

  function materialize() {
    if (materialized) {
      return materialized;
    }
    const decl = new deps.CSSStyleDeclaration();
    for (let i = 0; i < rawDecl.length; i += 1) {
      const property = rawDecl[i];
      decl.setProperty(property, rawDecl.getPropertyValue(property), rawDecl.getPropertyPriority(property));
    }
    for (let i = 0; i < deps.resolvedPropertyNames.length; i += 1) {
      const property = deps.resolvedPropertyNames[i];
      decl.setProperty(property, resolveProp(property));
    }
    materialized = decl;
    return materialized;
  }

  const getPropertyValue = (name) =>
    name in deps.propertiesWithResolvedValueImplemented ? resolveProp(name) : rawDecl.getPropertyValue(name);
  const getPropertyPriority = (name) => rawDecl.getPropertyPriority(name);

  return new Proxy(rawDecl, {
    get(target, prop) {
      if (prop === 'getPropertyValue') {
        return getPropertyValue;
      }
      if (prop === 'getPropertyPriority') {
        return getPropertyPriority;
      }
      if (
        prop === 'length' ||
        prop === 'item' ||
        prop === 'cssText' ||
        prop === Symbol.iterator ||
        (typeof prop === 'string' && INDEX_KEY_RE.test(prop))
      ) {
        const mat = materialize();
        const value = mat[prop];
        return typeof value === 'function' ? value.bind(mat) : value;
      }
      if (typeof prop === 'string' && prop in deps.camelToResolvedKebab) {
        return resolveProp(deps.camelToResolvedKebab[prop]);
      }
      const value = target[prop];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

/** Clear the cached author stylesheet index and document style caches (called between tests). */
export function invalidateComputedStyleIndex() {
  cacheEpoch += 1;
  cachedAuthorKey = null;
  cachedAuthorSheets = [];
  cachedAuthorLengths = [];
  cachedAuthorIndex = null;
}

/** Return the original JSDOM `getComputedStyle` function for `win`. */
export function getOriginalComputedStyle(win = typeof window !== 'undefined' ? window : undefined) {
  if (!win) {
    return undefined;
  }
  return originalByWindow.get(win) ?? win.getComputedStyle;
}

/** Install the indexed `getComputedStyle` wrapper on `win` (idempotent). */
export function installFastComputedStyle(win = typeof window !== 'undefined' ? window : undefined) {
  if (!win || installedWindows.has(win)) {
    return;
  }

  initDeps();
  const original = win.getComputedStyle;
  originalByWindow.set(win, original);
  installedWindows.add(win);

  win.getComputedStyle = function fastGetComputedStyle(elt, pseudoElt = undefined) {
    if (pseudoElt !== undefined && pseudoElt !== null && pseudoElt !== '') {
      return original.call(win, elt, pseudoElt);
    }
    if (!elt || elt.nodeType !== 1 || !elt.ownerDocument || (win.Element && !(elt instanceof win.Element))) {
      return original.call(win, elt, pseudoElt);
    }

    const bucket = getDocStyleCache(elt.ownerDocument);
    if (bucket.computedCache) {
      const cached = bucket.computedCache.get(elt);
      if (cached) {
        return cached;
      }
    }

    const rawDecl = getDeclarationForElement(elt, bucket.authorIndex, bucket.declCache);
    const proxy = createComputedStyleProxy(elt, rawDecl, bucket.authorIndex, bucket.declCache);
    if (bucket.computedCache) {
      bucket.computedCache.set(elt, proxy);
    }
    return proxy;
  };
}
