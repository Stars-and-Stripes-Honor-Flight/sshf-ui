import React from 'react';
import { screen, within } from '@testing-library/react';

import '@testing-library/jest-dom';

import { renderWithTheme, responsiveToken } from '@/test/theme-render';

import { api } from '@/lib/api';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';

/* eslint-disable testing-library/no-node-access -- layout checks walk parent structure and MUI pagination roots */

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
  }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getWaitlist: jest.fn(),
    getWaitlistVeteranGroups: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => false,
    hasAccess: true,
    permissions: [],
  }),
}));

const casey = {
  id: 'vet-quinn',
  name: 'Casey Quinn',
  age: 78,
  city: 'Oak Park',
  appdate: '2024-03-01',
  birth_date: '1946-01-02',
  prefs: 'Prefers an aisle seat.',
  status: 'Active',
  vet_type: 'Korea',
  group: '100-1',
  pairings: [{ id: 'grd-morgan', name: 'Riley Morgan' }],
};

function installViewport({ compact, width }) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: compact,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
}

function closestSharedAncestor(first, second) {
  let node = first;
  while (node && !node.contains(second)) {
    node = node.parentElement;
  }
  return node;
}

function desktopToken(element, name) {
  const token = responsiveToken(element, name);
  return token.md ?? token.sm ?? token.xs;
}

function rowChildFor(row, node) {
  let current = node;
  while (current && current.parentElement !== row) {
    current = current.parentElement;
  }
  return current;
}

function isFlexSpacer(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) {
    return false;
  }
  if (node.querySelector('input, button, [role="combobox"], [role="status"]')) {
    return false;
  }
  if ((node.textContent ?? '').trim() !== '') {
    return false;
  }
  const grow = Number.parseFloat(desktopToken(node, 'flexGrow') ?? getComputedStyle(node).flexGrow);
  const flex = String(desktopToken(node, 'flex') ?? getComputedStyle(node).flex ?? '');
  return (Number.isFinite(grow) && grow > 0) || /^(1|auto)\b/.test(flex.trim());
}

function pagerIsRightAligned(row, summary, pager) {
  const display = desktopToken(row, 'display') ?? getComputedStyle(row).display;
  const summaryChild = rowChildFor(row, summary);
  const pagerChild = rowChildFor(row, pager);

  if (/grid/.test(display)) {
    return Boolean(
      summaryChild &&
        pagerChild &&
        summaryChild !== pagerChild &&
        summary.compareDocumentPosition(pager) & Node.DOCUMENT_POSITION_FOLLOWING
    );
  }

  const justify = desktopToken(row, 'justifyContent') ?? getComputedStyle(row).justifyContent;
  if (justify === 'space-between') {
    return true;
  }

  const pagerMargin =
    desktopToken(pagerChild ?? pager, 'marginLeft') ?? getComputedStyle(pagerChild ?? pager).marginLeft;
  if (pagerMargin === 'auto') {
    return true;
  }

  if (summaryChild && pagerChild) {
    let sibling = summaryChild.nextElementSibling;
    while (sibling && sibling !== pagerChild) {
      if (isFlexSpacer(sibling)) {
        return true;
      }
      sibling = sibling.nextElementSibling;
    }
  }

  return false;
}

function topPagination() {
  const select = screen.getAllByRole('combobox', { name: /rows per page/i })[0];
  const region = select.closest('.MuiTablePagination-root');
  if (!region) {
    throw new Error('Expected the top rows-per-page control to sit inside a pagination region');
  }
  return region;
}

function summaryAndTopPagerRow() {
  const summary = screen.getByRole('status');
  const pager = topPagination();
  const toolbar = screen.getByRole('toolbar', { name: 'Waitlist' });
  const row = closestSharedAncestor(summary, pager);

  expect(summary).toHaveTextContent(/Showing \d+–\d+ of \d+ veterans/);
  expect(row).toBeTruthy();
  expect(row.contains(toolbar)).toBe(false);
  expect(summary.compareDocumentPosition(pager) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(pager).getByRole('combobox', { name: /rows per page/i })).toBeInTheDocument();
  expect(within(pager).getByText(/of \d+/)).toBeInTheDocument();
  expect(within(pager).getByRole('button', { name: /previous page|^prev$/i })).toBeInTheDocument();
  expect(within(pager).getByRole('button', { name: /next page|^next$/i })).toBeInTheDocument();

  return { summary, pager, row };
}

describe('Waitlist summary and top pagination row (Refs #324)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    api.getWaitlist.mockResolvedValue({ rows: [casey], total_rows: 112 });
    window.history.pushState({}, '', '/waitlist');
  });

  test('puts the showing summary and top pager on one desktop row, summary left and pager right', async () => {
    installViewport({ compact: false, width: 1280 });
    renderWithTheme(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const { summary, pager, row } = summaryAndTopPagerRow();
    const display = desktopToken(row, 'display') ?? getComputedStyle(row).display;
    if (/grid/.test(display)) {
      expect(pagerIsRightAligned(row, summary, pager)).toBe(true);
    } else {
      const direction = responsiveToken(row, 'flexDirection');
      expect(direction.md ?? direction.sm ?? direction.xs ?? getComputedStyle(row).flexDirection).toBe('row');
      expect(pagerIsRightAligned(row, summary, pager)).toBe(true);
    }
  });

  test('keeps the showing summary and top pager available on mobile, stacked or inline', async () => {
    installViewport({ compact: true, width: 390 });
    renderWithTheme(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const { summary, pager, row } = summaryAndTopPagerRow();
    expect(summary).toBeVisible();
    expect(pager).toBeVisible();
    const direction = responsiveToken(row, 'flexDirection');
    expect(['column', 'row', undefined]).toContain(direction.xs ?? getComputedStyle(row).flexDirection);
  });
});
