import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { ThemeProvider } from '@mui/material/styles';

import { renderWithUser } from '@/test/render-with-user';
import { createTheme } from '@/styles/theme/create-theme';

import { UserContext } from '@/contexts/auth/user-context';
import { FullAccessGuard } from '@/components/auth/full-access-guard';
import { AccessDenied } from '@/components/core/access-denied';
import { ErrorFallbackLayout } from '@/components/core/error-fallback';

const mockSignOutAndRedirect = jest.fn();
const mockUsePathname = jest.fn();

jest.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

jest.mock('@/lib/auth/sign-out', () => ({
  signOutAndRedirect: (...args) => mockSignOutAndRedirect(...args),
}));

const TITLE = "You don't have access to this page";
const MESSAGE = "You're signed in, but your account doesn't have permission to open this page.";
const CONTACT = 'To request access, contact an SSHF administrator.';

const ACCESSIBLE_PRIMARY_FOREGROUND = 'var(--mui-palette-primary-text)';

/** Resolved `palette.primary.text` in dark mode (`#66a3ff`). */
const DARK_PRIMARY_TEXT_RGB = 'rgb(102, 163, 255)';

function expectAccessibleDarkPrimaryColor(element) {
  const { color } = getComputedStyle(element);
  expect([ACCESSIBLE_PRIMARY_FOREGROUND, DARK_PRIMARY_TEXT_RGB]).toContain(color);
}

function expectSafeDenialCopy() {
  expect(screen.getByRole('heading', { name: TITLE })).toBeInTheDocument();
  expect(screen.getByText(MESSAGE)).toBeInTheDocument();
  expect(screen.getByText(CONTACT)).toBeInTheDocument();
  expect(screen.queryByText(/records:|flights:|exports:|applications:|medical:/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/localhost/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/requiredPermission/i)).not.toBeInTheDocument();
}

describe('AccessDenied (#32)', () => {
  beforeEach(() => {
    mockSignOutAndRedirect.mockReset();
    mockSignOutAndRedirect.mockResolvedValue(undefined);
    mockUsePathname.mockReturnValue('/search');
  });

  test('renders the shared page denial on the ErrorFallback layout with safe copy and actions', async () => {
    const user = userEvent.setup();

    renderWithUser(<AccessDenied />, { permissions: ['records:read'] });

    expectSafeDenialCopy();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: TITLE })).not.toHaveFocus();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toHaveAttribute('href', '/');
    expect(screen.getByTestId('access-denied-lock')).toBeInTheDocument();
    const notice = screen.getByText(CONTACT);
    const action = screen.getByRole('link', { name: 'Go to a page you can use' });
    expect(notice.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mockSignOutAndRedirect).toHaveBeenCalledTimes(1);
  });

  test('passes component through so an embedded denial does not nest a second main', () => {
    renderWithUser(
      <main>
        <AccessDenied component="div" />
      </main>,
      { permissions: ['records:read'] }
    );

    expectSafeDenialCopy();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('sends a signed-in user with no environment access to Settings', () => {
    renderWithUser(<AccessDenied />, { permissions: [], hasAccess: false });

    expectSafeDenialCopy();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toHaveAttribute('href', '/settings/account');
  });

  test('renders a compact inline denial from ErrorState without permission names', async () => {
    const user = userEvent.setup();

    renderWithUser(<AccessDenied compact />, { permissions: ['records:read'] });

    const alert = screen.getByRole('alert');
    const heading = screen.getByRole('heading', { name: TITLE });
    expect(alert).toHaveTextContent(TITLE);
    expect(alert).toHaveTextContent(MESSAGE);
    expect(alert).toHaveTextContent(CONTACT);
    expect(alert).not.toHaveTextContent(/records:read/);
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toHaveAttribute('href', '/');
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mockSignOutAndRedirect).toHaveBeenCalledTimes(1);
  });

  test('focuses the heading when a page-level denial replaces content at runtime', () => {
    renderWithUser(<AccessDenied component="div" replaceContent />, { permissions: ['records:read'] });

    const heading = screen.getByRole('heading', { name: TITLE });
    expect(screen.getByRole('alert')).toHaveTextContent(TITLE);
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
  });

  test('renders an optional notice before actions and keeps helper copy after them', () => {
    render(
      <ErrorFallbackLayout
        title="Access required"
        message="This page requires an authorized account."
        icon={<span data-testid="custom-fallback-icon" />}
        notice={<div>Request access from an administrator.</div>}
        actions={<button type="button">Continue</button>}
        helper="Existing helper copy stays below the actions."
      />
    );

    expect(screen.getByTestId('custom-fallback-icon')).toBeInTheDocument();
    const notice = screen.getByText('Request access from an administrator.');
    const action = screen.getByRole('button', { name: 'Continue' });
    const helper = screen.getByText('Existing helper copy stays below the actions.');
    expect(notice.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(action.compareDocumentPosition(helper) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('uses the accessible roster primary color for compact actions in dark mode', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue' });
    localStorage.clear();

    renderWithUser(
      <ThemeProvider theme={theme} defaultMode="dark" storageWindow={null}>
        <AccessDenied compact />
      </ThemeProvider>,
      { permissions: ['records:read'] }
    );

    const primary = screen.getByRole('link', { name: 'Go to a page you can use' });
    const logout = screen.getByRole('button', { name: 'Log out' });
    expectAccessibleDarkPrimaryColor(primary);
    expectAccessibleDarkPrimaryColor(logout);
  });

  test('offers the shared sign-out action when the access check fails', async () => {
    const user = userEvent.setup();
    const contextValue = {
      user: {
        id: 'user-casey-quinn',
        email: 'casey.quinn@example.com',
        firstName: 'Casey',
        lastName: 'Quinn',
        name: 'Casey Quinn',
        hasAccess: true,
        permissions: [],
        membershipProbeFailed: true,
      },
      error: null,
      isLoading: false,
      flightsLoading: false,
      flights: [],
      checkSession: async () => {},
    };

    localStorage.clear();

    render(
      <ThemeProvider
        theme={createTheme({ primaryColor: 'honorFlightBlue' })}
        defaultMode="dark"
        storageWindow={null}
      >
        <UserContext.Provider value={contextValue}>
          <FullAccessGuard>
            <div>Protected content</div>
          </FullAccessGuard>
        </UserContext.Provider>
      </ThemeProvider>
    );

    expect(screen.getByText(/could not verify your permissions/i)).toBeInTheDocument();
    const logOut = screen.getByRole('button', { name: 'Log out' });
    expectAccessibleDarkPrimaryColor(logOut);
    await user.click(logOut);
    expect(mockSignOutAndRedirect).toHaveBeenCalledTimes(1);
  });
});
