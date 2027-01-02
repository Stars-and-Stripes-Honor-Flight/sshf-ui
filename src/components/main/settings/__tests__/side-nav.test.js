import * as React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { paths } from '@/paths';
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
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('href', paths.main.settings.account);
  });

  test('shows Administration group and Data Export link for exports:admin', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.EXPORTS_ADMIN]));

    render(<SideNav />);

    expect(paths.main.settings.dataExport).toBe('/settings/data-export');
    expect(screen.getByText('Administration')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Data Export' })).toHaveAttribute('href', paths.main.settings.dataExport);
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

  test('marks only Account with aria-current="page" when on /settings/account', () => {
    mockUsePathname.mockReturnValue('/settings/account');
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.EXPORTS_ADMIN]));

    render(<SideNav />);

    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Data Export' })).not.toHaveAttribute('aria-current');
  });

  test('marks only Data Export with aria-current="page" when on /settings/data-export', () => {
    mockUsePathname.mockReturnValue('/settings/data-export');
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.EXPORTS_ADMIN]));

    render(<SideNav />);

    expect(screen.getByRole('link', { name: 'Data Export' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Account' })).not.toHaveAttribute('aria-current');
  });
});
