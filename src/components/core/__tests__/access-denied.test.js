import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { AccessDenied } from '@/components/core/access-denied';
import { renderWithUser } from '@/test/render-with-user';

const mockSignOut = jest.fn();

jest.mock('@/lib/auth/domain/client', () => ({
  authClient: {
    signOut: (...args) => mockSignOut(...args),
  },
}));

const TITLE = "You don't have access to this page";
const MESSAGE = "You're signed in, but your account doesn't have permission to open this page.";
const CONTACT = 'To request access, contact an SSHF administrator.';

function expectSafeDenialCopy() {
  expect(screen.getByRole('heading', { name: TITLE })).toBeInTheDocument();
  expect(screen.getByText(MESSAGE)).toBeInTheDocument();
  expect(screen.getByText(CONTACT)).toBeInTheDocument();
  expect(screen.queryByText(/records:|flights:|exports:|applications:|medical:/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/localhost/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/requiredPermission/i)).not.toBeInTheDocument();
}

describe('AccessDenied (#32)', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    mockSignOut.mockReset();
    mockSignOut.mockResolvedValue(undefined);
    delete window.location;
    window.location = { href: 'http://localhost/search' };
  });

  afterEach(() => {
    window.location = originalLocation;
  });

  test('renders the shared page denial on the ErrorFallback layout with safe copy and actions', async () => {
    const user = userEvent.setup();

    renderWithUser(<AccessDenied />, { permissions: ['records:read'] });

    expectSafeDenialCopy();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: TITLE })).not.toHaveFocus();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toHaveAttribute('href', '/');
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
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
    expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toHaveAttribute(
      'href',
      '/settings/account'
    );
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
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  test('focuses the heading when a page-level denial replaces content at runtime', () => {
    renderWithUser(<AccessDenied component="div" replaceContent />, { permissions: ['records:read'] });

    const heading = screen.getByRole('heading', { name: TITLE });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
  });
});
