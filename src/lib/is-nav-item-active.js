function ruleMatches(pathname, rule) {
  if (rule.type === 'startsWith') {
    return pathname.startsWith(rule.href);
  }

  if (rule.type === 'equals') {
    return pathname === rule.href;
  }

  return false;
}

export function isNavItemActive({ disabled, external, href, matcher, matchers, pathname }) {
  if (disabled || !href || external) {
    return false;
  }

  const hrefMatches = pathname === href;
  const rules = matchers ?? (matcher ? [matcher] : []);

  if (rules.length > 0) {
    return rules.some((rule) => ruleMatches(pathname, rule)) || hrefMatches;
  }

  return hrefMatches;
}