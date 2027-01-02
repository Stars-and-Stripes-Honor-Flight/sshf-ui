import React from 'react';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';

import { contrastRatio } from '@/lib/color-contrast';

import { createTheme } from '../create-theme';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

const PRIMARY_TEXT_VAR = 'var(--mui-palette-primary-text)';
const DARK_PRIMARY_TEXT_RGB = 'rgb(102, 163, 255)';
const DARK_PRIMARY_TEXT_HEX = '#66a3ff';
const LIGHT_CHECKED_FILL = '#003e80';

function rgbToHex(value) {
  const match = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!match) {
    return null;
  }
  return `#${[match[1], match[2], match[3]].map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`;
}

function namedColorHex(value) {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase();
  if (normalized === 'white') {
    return '#ffffff';
  }
  if (normalized === 'black') {
    return '#000000';
  }
  return null;
}

function resolveCssColor(value) {
  let current = String(value ?? '').trim();
  const named = namedColorHex(current);
  if (named) {
    return named;
  }
  for (let depth = 0; depth < 6; depth += 1) {
    const variable = current.match(/^var\(\s*(--[^,\s)]+)\s*(?:,\s*([^)]+))?\)$/);
    if (!variable) {
      break;
    }
    const fromDom = getComputedStyle(document.documentElement).getPropertyValue(variable[1]).trim();
    current = fromDom || String(variable[2] ?? '').trim();
  }
  const resolvedNamed = namedColorHex(current);
  if (resolvedNamed) {
    return resolvedNamed;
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

function expectPrimaryTextColor(element) {
  const computed = getComputedStyle(element).color;
  const resolved = resolveCssColor(computed);

  expect({ computed, resolved }).toEqual(
    expect.objectContaining({
      resolved: DARK_PRIMARY_TEXT_HEX,
    })
  );
  expect(
    computed === PRIMARY_TEXT_VAR || computed === DARK_PRIMARY_TEXT_RGB || resolved === DARK_PRIMARY_TEXT_HEX
  ).toBe(true);
}

function checkedCheckbox() {
  // Checked fill is `currentColor` on the MUI root, not the native input.
  // eslint-disable-next-line testing-library/no-node-access -- MUI checkbox root owns the fill color
  return screen.getByRole('checkbox', { name: 'Mail Call received' }).parentElement;
}

function checkStrokeColor(checkbox) {
  // eslint-disable-next-line testing-library/no-node-access -- check mark stroke lives on the SVG path
  const path = checkbox.querySelector('svg path');
  const computedStroke = getComputedStyle(path).stroke;
  return resolveCssColor(computedStroke || path.getAttribute('stroke'));
}

function defaultSpinner() {
  return screen.getByRole('progressbar', { name: 'Loading flight roster' });
}

describe('dark-mode checkbox and spinner contrast (Refs #324)', () => {
  test('dark checked checkbox uses primary.text', () => {
    renderWithMode(<Checkbox defaultChecked inputProps={{ 'aria-label': 'Mail Call received' }} />, 'dark');

    expectPrimaryTextColor(checkedCheckbox());
  });

  test('dark checked checkbox check stroke meets 3:1 against the checked fill', () => {
    renderWithMode(<Checkbox defaultChecked inputProps={{ 'aria-label': 'Mail Call received' }} />, 'dark');

    const checkbox = checkedCheckbox();
    const fill = resolveCssColor(getComputedStyle(checkbox).color);
    const stroke = checkStrokeColor(checkbox);

    expect({ fill, stroke, contrastOnFill: contrastRatio(stroke, fill) }).toEqual(
      expect.objectContaining({
        fill,
        stroke,
      })
    );
    expect(contrastRatio(stroke, fill)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(stroke, DARK_PRIMARY_TEXT_HEX)).toBeGreaterThanOrEqual(3);
  });

  test('light checked checkbox fill stays #003e80', () => {
    renderWithMode(<Checkbox defaultChecked inputProps={{ 'aria-label': 'Mail Call received' }} />, 'light');

    expect(resolveCssColor(getComputedStyle(checkedCheckbox()).color)).toBe(LIGHT_CHECKED_FILL);
  });

  test('dark default CircularProgress uses primary.text', () => {
    renderWithMode(<CircularProgress aria-label="Loading flight roster" />, 'dark');

    expectPrimaryTextColor(defaultSpinner());
  });

  test('light default CircularProgress stays on primary.main', () => {
    renderWithMode(<CircularProgress aria-label="Loading flight roster" />, 'light');

    expect(resolveCssColor(getComputedStyle(defaultSpinner()).color)).toBe(LIGHT_CHECKED_FILL);
  });
});
