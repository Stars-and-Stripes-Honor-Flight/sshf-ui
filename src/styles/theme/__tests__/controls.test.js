/** @jest-environment node */

import { createTheme } from '@/styles/theme/create-theme';
import { controls } from '@/styles/theme/controls';

describe('control size tokens', () => {
  test('publishes desktop, mobile, and compact sizes on the theme', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

    expect(theme.controls).toEqual(controls);
    expect(theme.controls.height).toBe('40px');
    expect(theme.controls.heightMobile).toBe('44px');
    expect(theme.controls.heightCompact).toBe('36px');
    expect(theme.controls.fontSize).toBe('0.875rem');
    expect(theme.controls.fontWeight).toBe(500);
    expect(theme.controls.fontWeightSelected).toBe(600);
    expect(theme.controls.paddingInline).toBe('15px');
    expect(theme.controls.radius).toBe('8px');
    expect(theme.controls.minTouchTarget).toBe('44px');
  });
});
