import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

function formatViolations(violations) {
  return violations
    .map((violation) => {
      const nodes = violation.nodes.map((node) => node.html).join('\n  ');
      return `${violation.id} (${violation.impact}): ${violation.help}\n  ${nodes}`;
    })
    .join('\n\n');
}

function lastAxeSelector(target) {
  if (typeof target === 'string') {
    return target;
  }
  if (!Array.isArray(target) || target.length === 0) {
    return null;
  }
  return lastAxeSelector(target[target.length - 1]);
}

async function dropExcludedContrastNodes(page, violations, contrastExclude) {
  if (!contrastExclude?.length) {
    return violations;
  }

  const filtered = [];
  for (const violation of violations) {
    if (violation.id !== 'color-contrast') {
      filtered.push(violation);
      continue;
    }

    const keptNodes = [];
    for (const node of violation.nodes) {
      const selector = lastAxeSelector(node.target);
      const excluded = selector
        ? await page.evaluate(
            ({ selector: nodeSelector, contrastExclude: excludeSelectors }) => {
              const element = document.querySelector(nodeSelector);
              if (!element) {
                return false;
              }
              return excludeSelectors.some(
                (excludeSelector) =>
                  element.matches(excludeSelector) || Boolean(element.closest(excludeSelector))
              );
            },
            { selector, contrastExclude }
          )
        : false;
      if (!excluded) {
        keptNodes.push(node);
      }
    }

    if (keptNodes.length) {
      filtered.push({ ...violation, nodes: keptNodes });
    }
  }
  return filtered;
}

/**
 * WCAG 2.x AA scan aligned with docs/UI_STANDARDS.md contrast expectations.
 * `contrastExclude` keeps the full scan, including color-contrast, and drops
 * only matching color-contrast nodes.
 */
export async function expectAccessible(page, options = {}) {
  const { include, exclude, disableRules = [], rules, contrastExclude = [] } = options;

  let builder = new AxeBuilder({ page });
  if (rules?.length) {
    builder = builder.withRules(rules);
  } else {
    builder = builder.withTags(['wcag2a', 'wcag2aa', 'wcag21aa']);
  }

  for (const rule of disableRules) {
    builder = builder.disableRules([rule]);
  }
  if (include) {
    builder = builder.include(include);
  }
  if (exclude) {
    for (const selector of exclude) {
      builder = builder.exclude(selector);
    }
  }

  const results = await builder.analyze();
  const violations = await dropExcludedContrastNodes(page, results.violations, contrastExclude);

  expect(
    violations,
    violations.length ? formatViolations(violations) : 'Expected no a11y violations'
  ).toEqual([]);
}
