import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { PERMISSIONS, NAV_LEAF_PERMISSION } from '@/lib/auth/permissions';
import { paths } from '@/paths';

import { layoutConfig } from '../config';
import { getVisibleNavItems } from '../nav-access';
import { MobileNav } from '../mobile-nav';
import { SideNav } from '../vertical/side-nav';

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('2.1.0'),
  },
}));

function generalItems() {
  return layoutConfig.navItems[0].items;
}

function canOnly(...allowed) {
  return (permission) => allowed.includes(permission);
}

describe('Reports navigation', () => {
  test('places a Reports group immediately after Exports', () => {
    const titles = generalItems().map((item) => item.title);
    const exportsIndex = titles.indexOf('Exports');

    expect(titles[exportsIndex + 1]).toBe('Reports');
    expect(paths.main.reports).toBe('/reports');
  });

  test('uses one Reports leaf at /reports with the file icon, gated by exports:read', () => {
    const group = generalItems().find((item) => item.title === 'Reports');

    expect(group.icon).toBe('file');
    expect(group.items).toEqual([
      expect.objectContaining({
        key: 'reports',
        title: 'Reports',
        href: '/reports',
      }),
    ]);
    expect(NAV_LEAF_PERMISSION.reports).toBe(PERMISSIONS.EXPORTS_READ);
  });

  test('shows Reports in the side nav and the phone menu for a user with exports:read', async () => {
    const items = getVisibleNavItems(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.RECORDS_READ, PERMISSIONS.EXPORTS_READ)
    );

    const { unmount } = render(<SideNav items={items} />);
    expect(screen.getByText('Reports')).toBeInTheDocument();
    unmount();

    render(<MobileNav items={items} open onClose={() => {}} />);
    expect(await screen.findByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/reports');
  });

  test('hides Reports from a REVIEW-only user and still shows Settings', () => {
    const items = getVisibleNavItems(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.APPLICATIONS_REVIEW)
    );

    render(<SideNav items={items} />);

    expect(screen.queryByText('Reports')).not.toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  test('hides Reports from a MEDICAL-only user', () => {
    const items = getVisibleNavItems(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.MEDICAL_READ)
    );

    render(<MobileNav items={items} open onClose={() => {}} />);

    expect(screen.queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument();
  });
});
