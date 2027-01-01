import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { renderWithUser } from '@/test/render-with-user';

import NotFoundPage from '../not-found/page';
import NotAuthorizedPage from '../not-authorized/page';
import InternalServerErrorPage from '../internal-server-error/page';

const mockSignOut = jest.fn();

jest.mock('@/lib/auth/domain/client', () => ({
  authClient: {
    signOut: (...args) => mockSignOut(...args),
  },
}));

describe('error pages', () => {
  beforeEach(() => {
    mockSignOut.mockReset();
    mockSignOut.mockResolvedValue(undefined);
  });

  test('404 page has calm copy and links to search', () => {
    render(<NotFoundPage />);

    expect(screen.getByRole('heading', { name: '404: Page not found' })).toBeInTheDocument();
    expect(screen.getByText(/could not be found/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
    expect(document.querySelector('img[src="/assets/not-found.svg"]')).toBeInTheDocument();
  });

  test('not-authorized page uses the shared AccessDenied copy and actions', async () => {
    const user = userEvent.setup();

    renderWithUser(<NotAuthorizedPage />, { permissions: ['records:read'] });

    expect(screen.getByRole('heading', { name: "You don't have access to this page" })).toBeInTheDocument();
    expect(
      screen.getByText("You're signed in, but your account doesn't have permission to open this page.")
    ).toBeInTheDocument();
    expect(screen.getByText('To request access, contact an SSHF administrator.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' })).toHaveAttribute('href', '/');
    expect(screen.queryByText(/401: Access required/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/localhost/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/records:read/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "You don't have access to this page" })).not.toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  test('500 page has calm copy and links to search', () => {
    render(<InternalServerErrorPage />);

    expect(screen.getByRole('heading', { name: '500: Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText(/couldn.*complete that request/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
    expect(document.querySelector('img[src="/assets/error.svg"]')).toBeInTheDocument();
  });
});
