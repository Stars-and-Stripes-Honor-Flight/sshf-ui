/**
 * Width-based matchMedia mock for MUI breakpoint queries.
 * Call restore() from afterEach so later tests see the original matchMedia.
 */

function queryMatches(query, width) {
  const text = String(query);
  const min = text.match(/min-width:\s*([\d.]+)px/i);
  const max = text.match(/max-width:\s*([\d.]+)px/i);

  if (!min && !max) {
    return false;
  }
  if (min && width < Number(min[1])) {
    return false;
  }
  if (max && width > Number(max[1])) {
    return false;
  }
  return true;
}

export function mockViewport(width = 1280) {
  const originalMatchMedia = window.matchMedia;
  const originalInnerWidth = window.innerWidth;

  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });

  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: queryMatches(query, width),
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));

  return function restoreViewport() {
    window.matchMedia = originalMatchMedia;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalInnerWidth,
    });
  };
}

export const DESKTOP_VIEWPORT_WIDTH = 1280;
export const MOBILE_VIEWPORT_WIDTH = 390;
