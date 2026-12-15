/**
 * Read Emotion/MUI stylesheet rules that match an element, including media queries.
 * jsdom does not apply those media queries to getComputedStyle, so laptop layout
 * tests assert the authored style contract instead of pixel positions.
 */
import { getStyleEntries, selectorMatches } from '@/test/css-rule-index';

/** @returns {{ media: string, value: string }[]} */
export function styleDeclarations(element, property) {
  if (!element) {
    return [];
  }
  const found = [];
  for (const entry of getStyleEntries()) {
    const value = entry.style.getPropertyValue(property);
    if (!value) {
      continue;
    }
    if (!selectorMatches(element, entry.selectorText)) {
      continue;
    }
    found.push({ media: entry.media, value: value.trim() });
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
