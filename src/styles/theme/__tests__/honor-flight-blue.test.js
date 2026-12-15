/** @jest-environment node */

import { colorSchemes } from '../color-schemes';

function luminance(hex) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    .map((channel) => parseInt(channel, 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

describe('dark Honor Flight primary', () => {
  test('uses navy with white text at WCAG contrast', () => {
    const schemes = colorSchemes({ primaryColor: 'honorFlightBlue' });
    const main = '#003e80';

    expect(schemes.dark.palette.primary.main).toBe(main);
    expect(schemes.dark.palette.primary.contrastText).toBe('var(--mui-palette-common-white)');

    const contrast = (1.05 / (luminance(main) + 0.05));
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
});
