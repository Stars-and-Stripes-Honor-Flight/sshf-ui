import React from 'react';
import { screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { emotionCss, renderWithTheme, responsiveToken } from '@/test/theme-render';

import { api } from '@/lib/api';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';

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

function installMobileViewport() {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: true,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
}

function toolbarChildFor(toolbar, node) {
  let current = node;
  while (current && current.parentElement !== toolbar) {
    current = current.parentElement;
  }
  return current;
}

function isEmptySpacer(node) {
  if (!node) {
    return false;
  }
  const text = node.textContent?.trim() ?? '';
  const hasControl = node.querySelector('input, button, [role="group"], [role="combobox"]');
  return text === '' && !hasControl;
}

function xsFlexGrow(element) {
  const flex = responsiveToken(element, 'flex').xs;
  const longhand = responsiveToken(element, 'flexGrow').xs;
  const token = (flex ?? 'initial').trim().split(/\s+/)[0];
  return longhand != null
    ? Number(longhand)
    : ['none', 'initial'].includes(token)
      ? 0
      : token === 'auto'
        ? 1
        : Number.parseFloat(token);
}

describe('Waitlist mobile toolbar gap (#332)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    api.getWaitlist.mockResolvedValue({ rows: [casey], total_rows: 1 });
    window.history.pushState({}, '', '/waitlist');
    installMobileViewport();
  });

  test('does not leave an empty spacer or growing reserved block between search and the type toggle at 390px', async () => {
    renderWithTheme(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const toolbar = screen.getByRole('toolbar', { name: 'Waitlist' });
    const search = screen.getByRole('textbox', { name: 'Last name starts with' });
    const toggle = screen.getByRole('group', { name: 'Waitlist type' });
    const searchChild = toolbarChildFor(toolbar, search);
    const toggleChild = toolbarChildFor(toolbar, toggle);

    expect(searchChild).toBeTruthy();
    expect(toggleChild).toBeTruthy();

    const children = [...toolbar.children];
    const searchIndex = children.indexOf(searchChild);
    const toggleIndex = children.indexOf(toggleChild);
    expect(searchIndex).toBeGreaterThanOrEqual(0);
    expect(toggleIndex).toBe(searchIndex + 1);

    const between = children.slice(searchIndex + 1, toggleIndex);
    expect(between.filter(isEmptySpacer)).toHaveLength(0);
    expect(isEmptySpacer(searchChild)).toBe(false);

    // jsdom does not paint the ~200px mobile gap. The search wrapper currently
    // sets flex: "1 1 200px". On the stacked toolbar that grow value stretches
    // the search block and leaves empty space above Veterans/Guardians.
    expect(xsFlexGrow(searchChild)).toBe(0);

    const css = emotionCss(searchChild)
      .map((rule) => rule.text)
      .join('\n');
    expect(css).not.toMatch(/min-height:\s*(1[5-9]\d|[2-9]\d{2,})px/);
  });
});
