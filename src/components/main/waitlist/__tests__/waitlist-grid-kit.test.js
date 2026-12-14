import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
  }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getWaitlist: jest.fn(),
    getWaitlistVeteranGroups: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => false,
    hasAccess: true,
    permissions: [],
  }),
}));

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

describe('Waitlist grid kit', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    api.getWaitlist.mockResolvedValue({
      rows: [
        {
          id: 'vet-1',
          name: 'Finley Demoson',
          age: 91,
          city: 'Waukesha',
          appdate: '2024-03-14',
          birth_date: '1935-02-03',
          prefs: 'Prefers aisle seat',
          status: 'Active',
          vet_type: 'Korea',
          group: '923-3',
          pairings: [{ id: 'grd-1', name: 'Jamie Testcase' }],
          position: 1,
        },
      ],
      total_rows: 1,
    });
    window.history.pushState({}, '', '/waitlist');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    installMatchMedia(false);
  });

  test('puts Veterans and Guardians in the toolbar and keeps the queue position', async () => {
    const user = userEvent.setup();
    render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Finley Demoson' })).toBeInTheDocument();
    const toolbar = screen.getByRole('toolbar', { name: 'Waitlist' });
    expect(toolbar).toContainElement(screen.getByRole('button', { name: 'Veterans' }));
    expect(screen.getByRole('button', { name: 'Veterans' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1–1 of 1 veterans');

    const header = screen.getByRole('columnheader', { name: 'Name' });
    expect(header).toHaveAttribute('data-sticky', 'true');
    expect(document.querySelector('[data-scroll-container="true"]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Activate Future Status' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardians' }));
    expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=0', { scroll: false });
  });

  test('uses cards in a list and does not stick the chrome below 900px', async () => {
    installMatchMedia(true);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 768 });
    render(<WaitlistView />);

    const link = await screen.findByRole('link', { name: 'Finley Demoson' });
    const list = screen.getByRole('list', { name: 'veterans waitlist' });
    expect(list).toContainElement(link);
    expect(link.closest('li')).not.toBeNull();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(document.querySelector('[data-grid-chrome]')).toHaveAttribute('data-sticky', 'false');
  });
});
