/**
 * Read Emotion/MUI stylesheet rules that match an element, including media queries.
 * jsdom does not apply those media queries to getComputedStyle, so laptop layout
 * tests assert the authored style contract instead of pixel positions.
 */

function visitRules(rules, media, visit) {
  for (const rule of rules) {
    if (rule.type === 4) {
      visitRules(rule.cssRules, rule.conditionText || rule.media?.mediaText || '', visit);
      continue;
    }
    if ((rule.type === 12 || rule.type === 99) && rule.cssRules) {
      visitRules(rule.cssRules, media, visit);
      continue;
    }
    if (!rule.style || !rule.selectorText) {
      continue;
    }
    visit(rule, media || '');
  }
}

function selectorMatches(element, selectorText) {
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

/** @returns {{ media: string, value: string }[]} */
export function styleDeclarations(element, property) {
  if (!element) {
    return [];
  }
  const found = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    visitRules(rules, '', (rule, media) => {
      if (!selectorMatches(element, rule.selectorText)) {
        return;
      }
      const value = rule.style.getPropertyValue(property);
      if (value) {
        found.push({ media, value: value.trim() });
      }
    });
  }
  return found;
}

/** Declarations from `element` through `stop`, self first. */
export function declaredUntil(element, property, stop) {
  const found = [];
  let node = element;
  while (node) {
    found.push(...styleDeclarations(node, property));
    if (node === stop) {
      break;
    }
    node = node.parentElement;
  }
  return found;
}

/** Nearest element (self first) that declares `property`, not walking past `stop`. */
export function nearestDeclared(element, property, stop) {
  let node = element;
  while (node) {
    const found = styleDeclarations(node, property);
    if (found.length > 0) {
      return { node, found };
    }
    if (node === stop) {
      break;
    }
    node = node.parentElement;
  }
  return { node: element, found: [] };
}

export function declaresValue(element, property, value) {
  return styleDeclarations(element, property).some((entry) => entry.value === value);
}

/** Smallest element that contains every member and none of the outsiders. */
export function exclusiveContainer(members, outsiders) {
  let node = members[0]?.parentElement ?? null;
  while (node) {
    const containsMembers = members.every((member) => node.contains(member));
    const containsOutsider = outsiders.some((outsider) => node.contains(outsider));
    if (containsMembers && !containsOutsider) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}
