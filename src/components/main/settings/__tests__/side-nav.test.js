import * as React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { PERMISSIONS } from '@/lib/auth/permissions';

import { SideNav } from '../side-nav';

const mockUsePathname = jest.fn();
const mockUsePermissions = jest.fn();

jest.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => mockUsePermissions(),
}));

function permissionsFor(allowed) {
  return {
    can: (permission) => allowed.includes(permission),
    hasAccess: allowed.length > 0,
    permissions: allowed,
  };
}

describe('Settings SideNav', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUsePathname.mockReturnValue('/settings/account');
  });

  test('always renders Personal and Account link', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([]));

    render(<SideNav />);

    expect(screen.getByText('Personal')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/settings/account');
  });

  test('shows Administration group and Data Export link for exports:admin', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.EXPORTS_ADMIN]));

    render(<SideNav />);

    expect(screen.getByText('Administration')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Data Export' })).toHaveAttribute('href', '/settings/data-export');
  });

  test('hides Administration group and Data Export link when user has no permissions', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([]));

    render(<SideNav />);

    expect(screen.queryByText('Administration')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Data Export' })).not.toBeInTheDocument();
  });

  test('hides Administration group and Data Export link for WRITE users without exports:admin', () => {
    mockUsePermissions.mockReturnValue(
      permissionsFor([PERMISSIONS.RECORDS_READ, PERMISSIONS.RECORDS_WRITE, PERMISSIONS.EXPORTS_READ])
    );

    render(<SideNav />);

    expect(screen.queryByText('Administration')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Data Export' })).not.toBeInTheDocument();
  });

  test('marks Data Export as active when on /settings/data-export', () => {
    mockUsePathname.mockReturnValue('/settings/data-export');
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.EXPORTS_ADMIN]));

    render(<SideNav />);

    const link = screen.getByRole('link', { name: 'Data Export' });
    expect(link).toHaveAttribute('aria-current', 'page');
  });
});
