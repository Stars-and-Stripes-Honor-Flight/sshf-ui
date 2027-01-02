import * as React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { emotionCss } from '@/test/theme-render';
import {
  DESKTOP_VIEWPORT_WIDTH,
  MOBILE_VIEWPORT_WIDTH,
  mockViewport,
} from '@/test/mock-viewport';
import { wingmanCatalog } from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { WINGMAN_DISCLAIMER } from '@/lib/wingman-copy';

import { VerticalLayout } from '@/components/main/layout/vertical/vertical-layout';

import { RecordEditSaveFooter } from '../record-edit-save-footer';

const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  usePathname: () => '/guardians/details',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

jest.mock('@/hooks/use-settings', () => ({
  useSettings: () => ({ settings: { navColor: 'evident', colorScheme: 'light' } }),
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: { avatar: null } }),
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/components/main/layout/mobile-nav', () => ({
  MobileNav: () => null,
}));

jest.mock('@/components/main/layout/user-popover/user-popover', () => ({
  UserPopover: () => null,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('2.1.0'),
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

function renderEditFooter() {
  return render(
    <VerticalLayout>
      <RecordEditSaveFooter
        onCancel={jest.fn()}
        saveDisabledReason=""
        leading={<button type="button">Copy to New Guardian</button>}
      />
    </VerticalLayout>
  );
}

function saveFooter({ hidden = false } = {}) {
  return screen.getByRole('region', { name: 'Save changes', hidden });
}

function declaredValues(element, property) {
  const values = [];
  const computed = getComputedStyle(element).getPropertyValue(property).trim();
  if (computed) {
    values.push(computed);
  }
  for (const rule of emotionCss(element)) {
    const match = rule.text.match(new RegExp(`(?:^|[;{\\s])${property}\\s*:\\s*([^;}]+)`, 'i'));
    if (match) {
      values.push(match[1].trim());
    }
  }
  return values;
}

function normalizeLength(value) {
  const text = String(value || '').trim();
  if (text === '0') {
    return '0px';
  }
  return text;
}

function cssVariableWidth(name, element) {
  // Custom properties are not exposed by Testing Library queries.
  // Walk ancestors so a variable set on the layout root is found.
  // eslint-disable-next-line testing-library/no-node-access -- read inherited layout variables from the footer and its ancestors
  let host = element;
  while (host) {
    const value = getComputedStyle(host).getPropertyValue(name).trim();
    if (value) {
      return normalizeLength(value);
    }
    // eslint-disable-next-line testing-library/no-node-access -- continue up to the layout root
    host = host.parentElement;
  }
  const rootValue = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return rootValue ? normalizeLength(rootValue) : '';
}

function resolveInset(value, element) {
  const normalized = normalizeLength(value);
  const variable = normalized.match(/^var\((--[\w-]+)(?:,\s*([^)]+))?\)$/);
  if (!variable) {
    return normalized;
  }
  return cssVariableWidth(variable[1], element) || normalizeLength(variable[2] || '');
}

function desktopDrawerWidth() {
  const panel = screen.getByRole('complementary', { name: 'Wingman assistant' });
  // The desktop drawer width is declared on the paper that wraps the complementary panel.
  // eslint-disable-next-line testing-library/no-node-access -- paper width is the drawer width the footer must clear
  const paper = panel.parentElement;
  expect(paper).toBeInTheDocument();
  const widths = declaredValues(paper, 'width').map(normalizeLength);
  const width = widths.find((value) => /^\d+px$/.test(value));
  expect(width).toBeTruthy();
  return width;
}

function footerClearsDrawer(bar, drawerWidth) {
  const style = getComputedStyle(bar);
  const right = resolveInset(style.getPropertyValue('right'), bar);
  const rawWidth = style.getPropertyValue('width').trim();
  if (!rawWidth || rawWidth === 'auto') return right === drawerWidth;
  const width = rawWidth
    .replace(/var\((--[\w-]+)(?:\s*,\s*([^()]+))?\)/g, (m, name) =>
      name === '--SideNav-width' ? m : resolveInset(m, bar))
    .replace(/\s+/g, '');
  return [
    `calc(100%-var(--SideNav-width)-${drawerWidth})`,
    `calc(100vw-var(--SideNav-width)-${drawerWidth})`,
    `calc(100%-${drawerWidth}-var(--SideNav-width))`,
    `calc(100vw-${drawerWidth}-var(--SideNav-width))`,
  ].includes(width);
}

function footerIsFullWidth(bar) {
  const style = getComputedStyle(bar);
  const right = resolveInset(style.getPropertyValue('right'), bar);
  const width = resolveInset(style.getPropertyValue('width'), bar).replace(/\s+/g, '');
  return right === '0px' && ['', 'auto', '100%', '100vw',
    'calc(100%-var(--SideNav-width))', 'calc(100vw-var(--SideNav-width))'].includes(width);
}

describe('Record edit save footer and Wingman', () => {
  let user;
  let restoreViewport;

  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    api.getPublicApiVersion.mockResolvedValue('2.1.0');
  });

  afterEach(() => {
    restoreViewport?.();
    restoreViewport = undefined;
  });

  test('narrows the save footer by the Wingman drawer width while the desktop drawer is open', async () => {
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
    renderEditFooter();

    await user.click(await screen.findByRole('button', { name: 'Wingman' }));
    const drawerWidth = desktopDrawerWidth();
    const bar = saveFooter();

    expect(footerClearsDrawer(bar, drawerWidth)).toBe(true);

    await user.click(screen.getByRole('button', { name: /^close( wingman)?$/i }));
    expect(screen.queryByRole('complementary', { name: 'Wingman assistant' })).not.toBeInTheDocument();
    expect(footerIsFullWidth(saveFooter())).toBe(true);
  });

  test('keeps the save footer full width when the desktop Wingman drawer is closed', async () => {
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
    renderEditFooter();

    expect(await screen.findByRole('button', { name: 'Wingman' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'Wingman assistant' })).not.toBeInTheDocument();
    expect(footerIsFullWidth(saveFooter())).toBe(true);
  });

  test('keeps the Wingman input, Send, and disclaimer clear of the open desktop save footer', async () => {
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
    renderEditFooter();

    await user.click(await screen.findByRole('button', { name: 'Wingman' }));
    const panel = await screen.findByRole('complementary', { name: 'Wingman assistant' });
    const bar = saveFooter();
    const input = within(panel).getByRole('textbox', { name: 'Ask Wingman a question' });
    const send = within(panel).getByRole('button', { name: 'Send' });
    const disclaimer = within(panel).getByText(WINGMAN_DISCLAIMER);

    expect(input).toBeVisible();
    expect(send).toBeVisible();
    expect(disclaimer).toBeVisible();
    expect(bar).not.toContainElement(input);
    expect(bar).not.toContainElement(send);
    expect(bar).not.toContainElement(disclaimer);
    expect(footerClearsDrawer(bar, desktopDrawerWidth())).toBe(true);

    await user.click(input);
    expect(input).toHaveFocus();
    await user.type(input, 'Find fictional guardians from Sampletown');
    expect(send).toBeEnabled();
  });

  test('leaves the mobile save footer full width while the Wingman sheet is open', async () => {
    restoreViewport = mockViewport(MOBILE_VIEWPORT_WIDTH);
    renderEditFooter();

    await user.click(await screen.findByRole('button', { name: 'Wingman' }));
    expect(await screen.findByRole('dialog', { name: 'Wingman assistant' })).toBeInTheDocument();
    // The mobile sheet is modal, so the page behind it is aria-hidden.
    expect(footerIsFullWidth(saveFooter({ hidden: true }))).toBe(true);
  });
});
