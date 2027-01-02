import React from 'react';
import { screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { emotionCss, renderWithTheme, responsiveToken } from '@/test/theme-render';

import { DataTable } from '@/components/core/data-table';
import { waitlistTableColumns } from '@/components/main/waitlist/waitlist-item';

const entry = {
  id: 'vet-quinn',
  name: 'Casey Quinn',
  age: 78,
  city: 'Oak Park',
  appdate: '2024-03-01',
  birth_date: '1946-01-02',
  prefs: 'Prefers an aisle seat.',
  status: 'Active',
  vet_type: 'Vietnam',
  group: '100-1',
  pairings: [{ id: 'grd-morgan', name: 'Riley Morgan' }],
};

function installDesktop() {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
}

function cssText(element) {
  return emotionCss(element)
    .map((rule) => rule.text)
    .join('\n');
}

function pxFrom(value) {
  if (value == null) {
    return null;
  }
  if (typeof value === 'number') {
    return value;
  }
  const text = String(value).trim();
  if (text.endsWith('px')) {
    return Number.parseFloat(text);
  }
  return null;
}

function desktopMinWidthPx(element) {
  const token = responsiveToken(element, 'minWidth');
  const raw = token.md ?? token.sm ?? token.xs ?? getComputedStyle(element).minWidth;
  return pxFrom(raw) ?? 0;
}

function expectNormalWordWrap(element) {
  const css = cssText(element);
  expect(css).not.toMatch(/word-break:\s*break-all/);
  expect(css).not.toMatch(/overflow-wrap:\s*anywhere/);
}

describe('Waitlist desktop column widths (#332)', () => {
  beforeEach(() => {
    installDesktop();
  });

  test('gives Conflict and Notes wide enough desktop min-widths for normal words', () => {
    renderWithTheme(
      <DataTable
        columns={waitlistTableColumns('veterans')}
        hover
        rows={[{ id: 'row-1', entry, position: 1 }]}
        stickyTop
        sx={{ width: '100%', tableLayout: 'fixed' }}
      />
    );

    const conflictHeader = screen.getByRole('columnheader', { name: 'Conflict' });
    const notesHeader = screen.getByRole('columnheader', { name: 'Notes' });
    const vietnam = screen.getByText('Vietnam');
    const notes = screen.getByText('Prefers an aisle seat.');
    const conflictCell = vietnam.closest('td');
    const notesCell = notes.closest('td');

    expect(desktopMinWidthPx(conflictHeader)).toBeGreaterThanOrEqual(120);
    expect(desktopMinWidthPx(notesHeader)).toBeGreaterThanOrEqual(240);
    expect(desktopMinWidthPx(conflictCell)).toBeGreaterThanOrEqual(120);
    expect(desktopMinWidthPx(notesCell)).toBeGreaterThanOrEqual(240);

    expectNormalWordWrap(vietnam);
    expectNormalWordWrap(vietnam.closest('.MuiChip-label') ?? vietnam);
    expectNormalWordWrap(notes);
  });
});
