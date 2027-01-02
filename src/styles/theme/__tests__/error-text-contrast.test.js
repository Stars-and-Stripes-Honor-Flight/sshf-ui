import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import { ThemeProvider } from '@mui/material/styles';

import { contrastRatio } from '@/lib/color-contrast';

import { colorSchemes } from '../color-schemes';
import { createTheme } from '../create-theme';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

const LIGHT_ERROR_TEXT_VAR = 'var(--mui-palette-error-text)';
const LIGHT_ERROR_TEXT_HEX = '#bb241a';
const LIGHT_ERROR_MAIN = '#f04438';
const DARK_ERROR_MAIN = '#f97970';
const WHITE = '#ffffff';

function rgbToHex(value) {
  const match = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!match) {
    return null;
  }
  return `#${[match[1], match[2], match[3]].map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`;
}

function resolveCssColor(value) {
  let current = String(value ?? '').trim();
  for (let depth = 0; depth < 6; depth += 1) {
    const variable = current.match(/^var\(\s*(--[^,\s)]+)\s*(?:,\s*([^)]+))?\)$/);
    if (!variable) {
      break;
    }
    const fromDom = getComputedStyle(document.documentElement).getPropertyValue(variable[1]).trim();
    current = fromDom || String(variable[2] ?? '').trim();
  }
  if (current.startsWith('#')) {
    return current.toLowerCase();
  }
  const hex = rgbToHex(current);
  if (hex) {
    return hex;
  }
  throw new Error(`Unable to resolve color "${value}" (stopped at "${current}")`);
}

function renderWithMode(ui, mode) {
  localStorage.clear();
  return render(
    <ThemeProvider theme={theme} defaultMode={mode} storageWindow={null}>
      {ui}
    </ThemeProvider>
  );
}

function ErrorField({ focused = false }) {
  return (
    <FormControl error>
      <InputLabel htmlFor="mail-call-notes" focused={focused}>
        Mail Call Notes
      </InputLabel>
      <OutlinedInput id="mail-call-notes" />
      <FormHelperText>Mail Call Notes is required</FormHelperText>
    </FormControl>
  );
}

function expectLightErrorTextContrast(element) {
  const computed = getComputedStyle(element).color;
  const resolved = resolveCssColor(computed);

  expect(contrastRatio(resolved, WHITE)).toBeGreaterThanOrEqual(4.5);
  expect(
    computed === LIGHT_ERROR_TEXT_VAR || resolved === LIGHT_ERROR_TEXT_HEX || contrastRatio(resolved, WHITE) >= 4.5
  ).toBe(true);
}

describe('light-mode error text contrast (Refs #324)', () => {
  test('keeps light error.main for fills and borders', () => {
    const schemes = colorSchemes({ primaryColor: 'honorFlightBlue' });

    expect(schemes.light.palette.error.main).toBe(LIGHT_ERROR_MAIN);
    expect(contrastRatio(LIGHT_ERROR_MAIN, WHITE)).toBeLessThan(4.5);
  });

  test.each([
    ['unfocused InputLabel', false],
    ['focused InputLabel', true],
  ])('%s error text meets 4.5:1 on white', (_label, focused) => {
    renderWithMode(<ErrorField focused={focused} />, 'light');

    expectLightErrorTextContrast(screen.getByText('Mail Call Notes'));
  });

  test('focused InputLabel error text meets 4.5:1 after the control is focused', async () => {
    const user = userEvent.setup();
    renderWithMode(<ErrorField />, 'light');

    await user.click(screen.getByRole('textbox', { name: 'Mail Call Notes' }));

    expect(screen.getByRole('textbox', { name: 'Mail Call Notes' })).toHaveFocus();
    expectLightErrorTextContrast(screen.getByText('Mail Call Notes'));
  });

  test.each([
    ['unfocused FormLabel', false],
    ['focused FormLabel', true],
  ])('%s error text meets 4.5:1 on white', (_label, focused) => {
    renderWithMode(
      <FormLabel error focused={focused}>
        Preferred airport
      </FormLabel>,
      'light'
    );

    expectLightErrorTextContrast(screen.getByText('Preferred airport'));
  });

  test('FormHelperText error meets 4.5:1 on white', () => {
    renderWithMode(<ErrorField />, 'light');

    expectLightErrorTextContrast(screen.getByText('Mail Call Notes is required'));
  });

  test('dark-mode error text stays on the current error.main token', () => {
    renderWithMode(
      <>
        <ErrorField focused />
        <FormLabel error focused>
          Preferred airport
        </FormLabel>
      </>,
      'dark'
    );

    expect(resolveCssColor(getComputedStyle(screen.getByText('Mail Call Notes')).color)).toBe(DARK_ERROR_MAIN);
    expect(resolveCssColor(getComputedStyle(screen.getByText('Preferred airport')).color)).toBe(DARK_ERROR_MAIN);
    expect(resolveCssColor(getComputedStyle(screen.getByText('Mail Call Notes is required')).color)).toBe(
      DARK_ERROR_MAIN
    );
    expect(colorSchemes({ primaryColor: 'honorFlightBlue' }).dark.palette.error.main).toBe(DARK_ERROR_MAIN);
  });
});
