import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { GridPagination } from '@/components/core/grid/grid-pagination';
import { createTheme } from '@/styles/theme/create-theme';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

function renderPagination({ mode, compact, page, count = 250, rowsPerPage = 100 }) {
  localStorage.clear();
  installMatchMedia(compact);
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: compact ? 390 : 1280 });
  return render(
    <ThemeProvider theme={theme} defaultMode={mode} storageWindow={null}>
      <GridPagination
        count={count}
        page={page}
        rowsPerPage={rowsPerPage}
        onPageChange={jest.fn()}
        onRowsPerPageChange={jest.fn()}
        labelDisplayedRows={({ from, to }) => `${from}\u2013${to}`}
      />
    </ThemeProvider>
  );
}

function expectDisabledSecondaryLabel(control, mode) {
  expect(control.disabled || control.getAttribute('aria-disabled') === 'true').toBeTruthy();
  const color = getComputedStyle(control).color.trim();
  const resolvedSecondary = getComputedStyle(document.documentElement)
    .getPropertyValue('--mui-palette-text-secondary')
    .trim();
  const resolvedRgb = mode === 'dark' ? 'rgb(159, 166, 173)' : 'rgb(102, 112, 133)';
  expect(resolvedSecondary).toBeTruthy();
  expect(['var(--mui-palette-text-secondary)', resolvedSecondary, resolvedRgb, theme.palette.text.secondary]).toContain(
    color
  );
}

describe('Disabled pagination contrast (#332)', () => {
  test.each([
    ['light', 'desktop', false],
    ['dark', 'desktop', false],
    ['light', 'mobile', true],
    ['dark', 'mobile', true],
  ])('uses text.secondary for the disabled Prev label in %s mode on %s', (mode, viewport, compact) => {
    renderPagination({ mode, compact, page: 0 });

    const prev = compact
      ? screen.getByRole('button', { name: 'Prev' })
      : screen.getByRole('button', { name: /go to previous page/i });
    const next = compact
      ? screen.getByRole('button', { name: 'Next' })
      : screen.getByRole('button', { name: /go to next page/i });

    expect(document.documentElement).toHaveClass(mode);
    expect(next.disabled || next.getAttribute('aria-disabled') === 'true').toBeFalsy();
    expectDisabledSecondaryLabel(prev, mode);
  });

  test.each([
    ['light', 'desktop', false],
    ['dark', 'desktop', false],
    ['light', 'mobile', true],
    ['dark', 'mobile', true],
  ])('uses text.secondary for the disabled Next label in %s mode on %s', (mode, viewport, compact) => {
    renderPagination({ mode, compact, page: 2, count: 250, rowsPerPage: 100 });

    const prev = compact
      ? screen.getByRole('button', { name: 'Prev' })
      : screen.getByRole('button', { name: /go to previous page/i });
    const next = compact
      ? screen.getByRole('button', { name: 'Next' })
      : screen.getByRole('button', { name: /go to next page/i });

    expect(document.documentElement).toHaveClass(mode);
    expect(prev.disabled || prev.getAttribute('aria-disabled') === 'true').toBeFalsy();
    expectDisabledSecondaryLabel(next, mode);
  });
});
