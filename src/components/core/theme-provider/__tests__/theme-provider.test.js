import * as React from 'react';
import { render } from '@testing-library/react';

import { SettingsProvider } from '@/contexts/settings';
import { createTheme } from '@/styles/theme/create-theme';

import { ThemeProvider } from '../theme-provider';

jest.mock('next/navigation', () => ({
  useServerInsertedHTML: () => {},
}));

jest.mock('@/styles/theme/create-theme', () => {
  const actual = jest.requireActual('@/styles/theme/create-theme');
  return {
    ...actual,
    createTheme: jest.fn((config) => actual.createTheme(config)),
  };
});

describe('ThemeProvider', () => {
  test('builds the theme once until the palette inputs change', () => {
    const { rerender } = render(
      <SettingsProvider settings={{ primaryColor: 'honorFlightBlue', direction: 'ltr' }}>
        <ThemeProvider>
          <span>Roster</span>
        </ThemeProvider>
      </SettingsProvider>
    );

    expect(createTheme).toHaveBeenCalledTimes(1);

    rerender(
      <SettingsProvider settings={{ primaryColor: 'honorFlightBlue', direction: 'ltr', language: 'en' }}>
        <ThemeProvider>
          <span>Roster</span>
        </ThemeProvider>
      </SettingsProvider>
    );

    expect(createTheme).toHaveBeenCalledTimes(1);

    rerender(
      <SettingsProvider settings={{ primaryColor: 'honorFlightBlue', direction: 'rtl' }}>
        <ThemeProvider>
          <span>Roster</span>
        </ThemeProvider>
      </SettingsProvider>
    );

    expect(createTheme).toHaveBeenCalledTimes(2);
    expect(createTheme).toHaveBeenLastCalledWith({
      primaryColor: 'honorFlightBlue',
      direction: 'rtl',
    });
  });
});
