/**
 * MUI 6 Grid2 encodes `size={{ xs, md }}` as classes such as
 * `MuiGrid2-grid-xs-12` and `MuiGrid2-grid-md-6`. Legacy `xs` / `md` props
 * do not produce those classes. Tests use the classes as the responsive
 * contract: xs 12 means the field stacks full width below the md breakpoint
 * (including a 390px phone), and the md span is the desktop column width.
 */

export function field(container, name) {
  const el = container.querySelector(`[name="${name}"]`);
  if (!el) {
    throw new Error(`No control named ${name}`);
  }
  return el;
}

export function inputRoot(control) {
  return control.closest('.MuiInputBase-root');
}

export function gridItemFor(element) {
  const item = element?.closest?.('.MuiGrid2-root:not(.MuiGrid2-container)');
  if (!item) {
    throw new Error('Expected the control to sit inside a Grid2 item');
  }
  return item;
}

export function span(className, breakpoint) {
  const match = String(className).match(new RegExp(`MuiGrid2-grid-${breakpoint}-(\\d+)`));
  return match ? Number(match[1]) : null;
}

export function expectStackedFullWidth(element) {
  const item = gridItemFor(element);
  expect(span(item.className, 'xs')).toBe(12);
  return item;
}

export function expectDesktopSpan(element, { min, max }) {
  const item = gridItemFor(element);
  const columns = span(item.className, 'md');
  expect(columns).not.toBeNull();
  expect(columns).toBeGreaterThanOrEqual(min);
  expect(columns).toBeLessThanOrEqual(max);
  return item;
}

export function generatedCssFor(element) {
  const selectors = Array.from(element.classList, (className) => `.${className}`);
  const matchingRules = [];

  function collectRules(rules) {
    for (const rule of rules) {
      if (rule.selectorText && selectors.some((selector) => rule.selectorText.includes(selector))) {
        matchingRules.push(rule.cssText);
      }
      if (rule.cssRules) {
        collectRules(rule.cssRules);
      }
    }
  }

  for (const styleSheet of document.styleSheets) {
    collectRules(styleSheet.cssRules);
  }

  return matchingRules.join('\n');
}
