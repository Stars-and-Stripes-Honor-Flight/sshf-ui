import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

import GuardianDetailsPage from '../page';
import { renderWithUser } from '@/test/render-with-user';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: () => 'guardian-patricia-novak' }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  usePathname: () => '/guardians/details',
}));

jest.mock('@/lib/api', () => ({
  api: {
    getGuardian: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/components/main/guardian/guardian-edit-form', () => ({
  GuardianEditForm: () => <div>Guardian form</div>,
}));

describe('guardian detail load error', () => {
  beforeEach(() => {
    toast.error.mockClear();
    api.getGuardian.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('shows one inline error and does not toast when the record cannot be loaded', async () => {
    const error = new Error('database exploded: secret detail');
    error.status = 500;
    api.getGuardian.mockRejectedValue(error);

    render(<GuardianDetailsPage />);

    const alert = await screen.findByRole('alert', { name: /couldn't load this guardian/i });
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(alert).toHaveTextContent('Something went wrong while loading this guardian.');
    expect(alert).not.toHaveTextContent('secret detail');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.queryByText('Guardian form')).not.toBeInTheDocument();
  });

  test('shows the permission message once when the load is forbidden', async () => {
    const error = new Error('You do not have permission to do that. This action requires records:read.');
    error.status = 403;
    api.getGuardian.mockRejectedValue(error);

    renderWithUser(<GuardianDetailsPage />, { permissions: ['records:read'] });

    const alert = await screen.findByRole('alert');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(alert).toHaveTextContent("You don't have access to this page");
    expect(alert).toHaveTextContent('To request access, contact an SSHF administrator.');
    expect(alert).not.toHaveTextContent('records:read');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    const heading = screen.getByRole('heading', { name: "You don't have access to this page" });
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
    expect(console.error.mock.calls.flat().some((arg) => arg instanceof Error)).toBe(false);
    expect(console.error.mock.calls.flat().join(' ')).not.toMatch(/records:read|secret/i);
  });
});
