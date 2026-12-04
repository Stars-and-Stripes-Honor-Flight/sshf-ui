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

function allNodes(nodes = layoutConfig.navItems, acc = []) {
  for (const node of nodes ?? []) {
    acc.push(node);
    allNodes(node.items, acc);
  }
  return acc;
}

function canOnly(...allowed) {
  return (permission) => allowed.includes(permission);
}

describe('Reports navigation', () => {
  test('has one Reports destination at /reports and no Exports group', () => {
    const reports = allNodes().filter((node) => node.title === 'Reports');

    expect(paths.main.reports).toBe('/reports');
    expect(reports).toEqual([
      expect.objectContaining({
        title: 'Reports',
        href: '/reports',
      }),
    ]);
    expect(allNodes().some((node) => node.title === 'Exports' || node.href?.startsWith('/exports'))).toBe(false);
    expect(NAV_LEAF_PERMISSION.reports).toBe(PERMISSIONS.EXPORTS_READ);
  });

  test('shows Reports in the side nav and the phone menu for a user with exports:read', async () => {
    const items = getVisibleNavItems(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.RECORDS_READ, PERMISSIONS.EXPORTS_READ)
    );

    const { unmount } = render(<SideNav items={items} />);
    expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/reports');
    expect(screen.queryByRole('link', { name: 'Exports' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    unmount();

    render(<MobileNav items={items} open onClose={() => {}} />);
    expect(await screen.findByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/reports');
  });

  test('hides Reports and Settings from a REVIEW-only user', () => {
    const items = getVisibleNavItems(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.APPLICATIONS_REVIEW)
    );

    render(<SideNav items={items} />);

    expect(screen.queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Application Review' })).toHaveAttribute('href', '/review/applications');
  });

  test('hides Reports from a MEDICAL-only user', () => {
    const items = getVisibleNavItems(
      layoutConfig.navItems,
      canOnly(PERMISSIONS.MEDICAL_READ)
    );

    render(<MobileNav items={items} open onClose={() => {}} />);

    expect(screen.queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
  });
});
