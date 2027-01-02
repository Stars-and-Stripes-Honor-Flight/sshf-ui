import * as React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { renderWithUser } from '@/test/render-with-user';

import { PERMISSIONS, requiredPermissionForPath } from '@/lib/auth/permissions';

import { FullAccessGuard } from '../full-access-guard';

const mockUsePathname = jest.fn();
const mockUsePermissions = jest.fn();
const mockUseMembershipProbeFailed = jest.fn();
const mockSignOutAndRedirect = jest.fn();

jest.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => mockUsePermissions(),
  useMembershipProbeFailed: () => mockUseMembershipProbeFailed(),
}));

jest.mock('@/lib/auth/sign-out', () => ({
  signOutAndRedirect: (...args) => mockSignOutAndRedirect(...args),
}));

function permissionsFor(allowed, hasAccess = allowed.length > 0) {
  return {
    can: (permission) => allowed.includes(permission),
    hasAccess,
    permissions: allowed,
  };
}

function expectSharedDenial() {
  expect(screen.getByRole('heading', { name: "You don't have access to this page" })).toBeInTheDocument();
  expect(
    screen.getByText("You're signed in, but your account doesn't have permission to open this page.")
  ).toBeInTheDocument();
  expect(screen.getByText('To request access, contact an SSHF administrator.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  expect(screen.queryByText(/records:|flights:|exports:|applications:|medical:/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/localhost/i)).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent("You don't have access to this page");
  expect(screen.getAllByRole('main')).toHaveLength(1);
  const heading = screen.getByRole('heading', { name: "You don't have access to this page" });
  expect(heading).toHaveAttribute('tabindex', '-1');
  expect(heading).toHaveFocus();
}

describe('FullAccessGuard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseMembershipProbeFailed.mockReturnValue(false);
    mockSignOutAndRedirect.mockReset();
    mockSignOutAndRedirect.mockResolvedValue(undefined);
  });

  test('renders read pages for a READ user without full-access permissions', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.RECORDS_READ, PERMISSIONS.EXPORTS_READ]));
    mockUsePathname.mockReturnValue('/search');

    renderWithUser(
      <FullAccessGuard>
        <div>Protected content</div>
      </FullAccessGuard>
    );

    expect(screen.getByText('Protected content')).toBeInTheDocument();
    expect(screen.queryByText(/not authorized/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/don't have access to this page/i)).not.toBeInTheDocument();
  });

  test('renders review pages for a REVIEW user', () => {
    mockUsePermissions.mockReturnValue(
      permissionsFor([PERMISSIONS.APPLICATIONS_REVIEW, PERMISSIONS.APPLICATIONS_ACCEPT])
    );
    mockUsePathname.mockReturnValue('/review/applications');

    renderWithUser(
      <FullAccessGuard>
        <div>Review queue</div>
      </FullAccessGuard>
    );

    expect(screen.getByText('Review queue')).toBeInTheDocument();
  });

  test('blocks a FULL-only route for a WRITE user without naming the permission', () => {
    mockUsePermissions.mockReturnValue(
      permissionsFor([PERMISSIONS.RECORDS_READ, PERMISSIONS.RECORDS_WRITE, PERMISSIONS.EXPORTS_READ])
    );
    mockUsePathname.mockReturnValue('/flights/create');

    renderWithUser(
      <main>
        <FullAccessGuard>
          <div>Create flight</div>
        </FullAccessGuard>
      </main>,
      { permissions: [PERMISSIONS.RECORDS_READ, PERMISSIONS.RECORDS_WRITE, PERMISSIONS.EXPORTS_READ] }
    );

    expect(screen.queryByText('Create flight')).not.toBeInTheDocument();
    expectSharedDenial();
    expect(screen.queryByText(/flights:manage/i)).not.toBeInTheDocument();
  });

  test('shows the shared denial when the user has an empty permission summary', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([]));
    mockUsePathname.mockReturnValue('/search');

    renderWithUser(
      <main>
        <FullAccessGuard>
          <div>Protected content</div>
        </FullAccessGuard>
      </main>,
      { permissions: [], hasAccess: false }
    );

    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
    expectSharedDenial();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toHaveAttribute('href', '/settings/account');
  });

  test('shows a safe connectivity message when the permissions probe failed', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([]));
    mockUseMembershipProbeFailed.mockReturnValue(true);
    mockUsePathname.mockReturnValue('/search');

    renderWithUser(
      <FullAccessGuard>
        <div>Protected content</div>
      </FullAccessGuard>
    );

    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
    expect(screen.getByText(/could not verify your permissions/i)).toBeInTheDocument();
    expect(screen.queryByText(/localhost/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/http:\/\//i)).not.toBeInTheDocument();
  });

  test('blocks /reports for a REVIEW user without naming exports:read', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.APPLICATIONS_REVIEW]));
    mockUsePathname.mockReturnValue('/reports');

    renderWithUser(
      <main>
        <FullAccessGuard>
          <div>Reports content</div>
        </FullAccessGuard>
      </main>,
      { permissions: [PERMISSIONS.APPLICATIONS_REVIEW] }
    );

    expect(screen.queryByText('Reports content')).not.toBeInTheDocument();
    expectSharedDenial();
    expect(screen.queryByText(/exports:read/i)).not.toBeInTheDocument();
  });

  test('renders /reports for a user with exports:read', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.RECORDS_READ, PERMISSIONS.EXPORTS_READ]));
    mockUsePathname.mockReturnValue('/reports');

    renderWithUser(
      <FullAccessGuard>
        <div>Reports content</div>
      </FullAccessGuard>
    );

    expect(requiredPermissionForPath('/reports')).toBe(PERMISSIONS.EXPORTS_READ);
    expect(screen.getByText('Reports content')).toBeInTheDocument();
  });

  test('still renders children on settings routes without permissions', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([]));
    mockUsePathname.mockReturnValue('/settings/account');

    renderWithUser(
      <FullAccessGuard>
        <div>Settings content</div>
      </FullAccessGuard>
    );

    expect(screen.getByText('Settings content')).toBeInTheDocument();
    expect(screen.queryByText(/not authorized/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/don't have access to this page/i)).not.toBeInTheDocument();
  });

  test('renders /settings/data-export for a user with exports:admin', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([PERMISSIONS.EXPORTS_ADMIN]));
    mockUsePathname.mockReturnValue('/settings/data-export');

    renderWithUser(
      <FullAccessGuard>
        <div>Data export content</div>
      </FullAccessGuard>
    );

    expect(requiredPermissionForPath('/settings/data-export')).toBe(PERMISSIONS.EXPORTS_ADMIN);
    expect(screen.getByText('Data export content')).toBeInTheDocument();
  });

  test('blocks /settings/data-export for a zero-role user without naming exports:admin', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([]));
    mockUsePathname.mockReturnValue('/settings/data-export');

    renderWithUser(
      <main>
        <FullAccessGuard>
          <div>Data export content</div>
        </FullAccessGuard>
      </main>,
      { permissions: [], hasAccess: false }
    );

    expect(screen.queryByText('Data export content')).not.toBeInTheDocument();
    expectSharedDenial();
    expect(screen.queryByText(/exports:admin/i)).not.toBeInTheDocument();
  });

  test('blocks /settings/data-export for a WRITE user without naming exports:admin', () => {
    const writePermissions = [PERMISSIONS.RECORDS_READ, PERMISSIONS.RECORDS_WRITE, PERMISSIONS.EXPORTS_READ];
    mockUsePermissions.mockReturnValue(permissionsFor(writePermissions));
    mockUsePathname.mockReturnValue('/settings/data-export');

    renderWithUser(
      <main>
        <FullAccessGuard>
          <div>Data export content</div>
        </FullAccessGuard>
      </main>,
      { permissions: writePermissions }
    );

    expect(screen.queryByText('Data export content')).not.toBeInTheDocument();
    expectSharedDenial();
    expect(screen.queryByText(/exports:admin/i)).not.toBeInTheDocument();
  });

  test('shows a safe connectivity message on /settings/data-export when the permissions probe failed', () => {
    mockUsePermissions.mockReturnValue(permissionsFor([]));
    mockUseMembershipProbeFailed.mockReturnValue(true);
    mockUsePathname.mockReturnValue('/settings/data-export');

    renderWithUser(
      <FullAccessGuard>
        <div>Data export content</div>
      </FullAccessGuard>
    );

    expect(screen.queryByText('Data export content')).not.toBeInTheDocument();
    expect(screen.getByText(/could not verify your permissions/i)).toBeInTheDocument();
    expect(screen.queryByText(/exports:admin/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/localhost/i)).not.toBeInTheDocument();
  });

  test('logs out from the shared denial', async () => {
    const user = userEvent.setup();
    mockUsePermissions.mockReturnValue(permissionsFor([]));
    mockUsePathname.mockReturnValue('/search');

    renderWithUser(
      <main>
        <FullAccessGuard>
          <div>Protected content</div>
        </FullAccessGuard>
      </main>,
      { permissions: [], hasAccess: false }
    );

    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mockSignOutAndRedirect).toHaveBeenCalledTimes(1);
  });
});
