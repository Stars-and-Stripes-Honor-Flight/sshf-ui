/**
 * WCAG 2.x relative luminance and contrast helpers for design-token tests.
 */

/** @param {string} hex `#rrggbb` */
export function hexToRgb(hex) {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) {
    throw new Error(`Expected #rrggbb, got ${hex}`);
  }
  const channels = normalized.match(/.{2}/g).map((part) => parseInt(part, 16) / 255);
  return { r: channels[0], g: channels[1], b: channels[2] };
}

/** @param {string} hex */
export function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  const [lr, lg, lb] = [linearize(r), linearize(g), linearize(b)];
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/**
 * @param {string} foreground `#rrggbb`
 * @param {string} background `#rrggbb`
 */
export function contrastRatio(foreground, background) {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * @param {number} ratio
 * @param {{ largeText?: boolean }} [options]
 */
export function meetsWcagAa(ratio, options = {}) {
  const threshold = options.largeText ? 3 : 4.5;
  return ratio >= threshold;
}

/**
 * Alpha-composite `foreground` over `background` (both `#rrggbb`, alpha 0–1).
 * @returns {string} `#rrggbb`
 */
export function compositeHex(foreground, background, alpha) {
  const fg = hexToRgb(foreground);
  const bg = hexToRgb(background);
  const mix = (f, b) => Math.round((alpha * f + (1 - alpha) * b) * 255);
  const toHex = (value) => value.toString(16).padStart(2, '0');
  return `#${toHex(mix(fg.r, bg.r))}${toHex(mix(fg.g, bg.g))}${toHex(mix(fg.b, bg.b))}`;
}