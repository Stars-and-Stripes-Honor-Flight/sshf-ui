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

/**
 * WCAG 2.x AA scan aligned with docs/UI_STANDARDS.md contrast expectations.
 */
export async function expectAccessible(page, options = {}) {
  const { include, exclude, disableRules = [], rules } = options;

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

  expect(
    results.violations,
    results.violations.length ? formatViolations(results.violations) : 'Expected no a11y violations'
  ).toEqual([]);
}