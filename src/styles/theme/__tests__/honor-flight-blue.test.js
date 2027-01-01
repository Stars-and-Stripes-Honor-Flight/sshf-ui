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

function contrastRatio(foreground, background) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('dark Honor Flight primary', () => {
  test('uses navy with white text at WCAG contrast', () => {
    const schemes = colorSchemes({ primaryColor: 'honorFlightBlue' });
    const main = '#003e80';

    expect(schemes.dark.palette.primary.main).toBe(main);
    expect(schemes.dark.palette.primary.contrastText).toBe('var(--mui-palette-common-white)');

    const contrast = 1.05 / (luminance(main) + 0.05);
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

  test('provides accessible foreground tokens without changing filled primary colors', () => {
    const schemes = colorSchemes({ primaryColor: 'honorFlightBlue' });
    const darkPrimary = schemes.dark.palette.primary;
    const lightPrimary = schemes.light.palette.primary;
    const lightInfo = schemes.light.palette.info;

    expect(darkPrimary.main).toBe('#003e80');
    expect(darkPrimary.text).toBe('#66a3ff');
    expect(lightPrimary.text).toBe(lightPrimary.main);
    expect(lightInfo.text).toBe('#145876');
    expect(lightInfo.dark).toBe('#0787b3');

    expect(contrastRatio(darkPrimary.text, '#121517')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkPrimary.text, '#090a0b')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(lightInfo.text, '#e1f5fa')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(lightInfo.text, '#e0ebf0')).toBeGreaterThanOrEqual(4.5);
  });
});
