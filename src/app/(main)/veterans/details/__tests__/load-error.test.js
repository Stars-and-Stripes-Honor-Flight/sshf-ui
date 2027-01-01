import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

import VeteranDetailsPage from '../page';
import { renderWithUser } from '@/test/render-with-user';

const mockParams = { id: 'veteran-robert-miller' };

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: () => mockParams.id }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  usePathname: () => '/veterans/details',
}));

jest.mock('@/lib/api', () => ({
  api: {
    getVeteran: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/components/main/veteran/veteran-edit-form', () => ({
  VeteranEditForm: () => <div>Veteran form</div>,
}));

function failure(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

describe('veteran detail load error', () => {
  beforeEach(() => {
    mockParams.id = 'veteran-robert-miller';
    toast.error.mockClear();
    api.getVeteran.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('shows one inline error and does not toast when the record cannot be loaded', async () => {
    api.getVeteran.mockRejectedValue(failure(500, 'database exploded: secret detail'));

    render(<VeteranDetailsPage />);

    const alert = await screen.findByRole('alert', { name: /couldn't load this veteran/i });
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(alert).toHaveTextContent('Something went wrong while loading this veteran.');
    expect(alert).not.toHaveTextContent('secret detail');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.queryByText('Veteran form')).not.toBeInTheDocument();
  });

  test('shows the permission message once when the load is forbidden', async () => {
    api.getVeteran.mockRejectedValue(
      failure(403, 'You do not have permission to do that. This action requires records:read.')
    );

    renderWithUser(<VeteranDetailsPage />, { permissions: ['records:read'] });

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

  test('names a missing veteran and does not offer retry', async () => {
    api.getVeteran.mockRejectedValue(failure(404, 'missing: secret detail'));

    render(<VeteranDetailsPage />);

    const alert = await screen.findByRole('alert', { name: /veteran not found/i });
    expect(alert).toHaveTextContent('This veteran is not in the system.');
    expect(alert).not.toHaveTextContent('secret detail');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('retries the load from the inline error', async () => {
    const user = userEvent.setup();
    api.getVeteran.mockRejectedValueOnce(failure(500, 'temporary')).mockResolvedValueOnce({
      _id: 'veteran-robert-miller',
      _rev: '1-fictional',
      type: 'Veteran',
      name: { first: 'Robert', last: 'Miller' },
    });

    render(<VeteranDetailsPage />);

    await user.click(await screen.findByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Veteran form')).toBeInTheDocument();
    await waitFor(() => {
      expect(api.getVeteran).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
