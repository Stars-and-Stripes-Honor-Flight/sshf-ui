import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import {
  SIDE_NAV_COLLAPSED_STORAGE_KEY,
  SIDE_NAV_WIDTH_COLLAPSED,
  SIDE_NAV_WIDTH_EXPANDED,
  VerticalLayout,
} from '../vertical-layout';

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({ can: () => true }),
}));

jest.mock('@/hooks/use-settings', () => ({
  useSettings: () => ({ settings: { navColor: 'evident', colorScheme: 'light' } }),
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('2.1.0'),
  },
}));

jest.mock('../main-nav', () => ({
  MainNav: () => <div data-testid="main-nav" />,
}));

function readSideNavWidth(container) {
  const layoutRoot = container.firstElementChild;
  return layoutRoot ? getComputedStyle(layoutRoot).getPropertyValue('--SideNav-width').trim() : '';
}

describe('VerticalLayout collapsible side nav', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('toggles between expanded and collapsed widths with accessible toggle state', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <VerticalLayout>
        <div>Page</div>
      </VerticalLayout>
    );

    expect(readSideNavWidth(container)).toBe(SIDE_NAV_WIDTH_EXPANDED);

    const toggle = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.click(toggle);

    expect(readSideNavWidth(container)).toBe(SIDE_NAV_WIDTH_COLLAPSED);
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false');

    await user.click(screen.getByRole('button', { name: 'Expand sidebar' }));

    expect(readSideNavWidth(container)).toBe(SIDE_NAV_WIDTH_EXPANDED);
  });

  test('restores collapsed preference from localStorage after remount without hydration warnings', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    localStorage.setItem(SIDE_NAV_COLLAPSED_STORAGE_KEY, 'true');

    const first = render(
      <VerticalLayout>
        <div>Page</div>
      </VerticalLayout>
    );

    await waitFor(() => {
      expect(readSideNavWidth(first.container)).toBe(SIDE_NAV_WIDTH_COLLAPSED);
    });
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false');

    first.unmount();

    const second = render(
      <VerticalLayout>
        <div>Page</div>
      </VerticalLayout>
    );

    await waitFor(() => {
      expect(readSideNavWidth(second.container)).toBe(SIDE_NAV_WIDTH_COLLAPSED);
    });

    expect(
      consoleError.mock.calls.some((call) => String(call[0]).includes('Hydration') || String(call[0]).includes('hydration'))
    ).toBe(false);

    consoleError.mockRestore();
  });

  test('persists collapsed preference when the user toggles', async () => {
    const user = userEvent.setup();

    render(
      <VerticalLayout>
        <div>Page</div>
      </VerticalLayout>
    );

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));

    expect(localStorage.getItem(SIDE_NAV_COLLAPSED_STORAGE_KEY)).toBe('true');
  });
});