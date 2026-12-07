import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';

import Page from '../page';

const mockSearch = { id: 'review-app-1' };
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? mockSearch.id : null),
  }),
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href, target }) => (
    <a href={href} target={target}>
      {children}
    </a>
  ),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getReviewApplication: jest.fn(),
    getReviewApplicationPossibleMatches: jest.fn(),
    updateReviewApplication: jest.fn(),
    updateReviewApplicationStatus: jest.fn(),
    acceptReviewApplication: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

function application(id, first) {
  return {
    _id: id,
    _rev: '1-abc',
    type: 'VeteranApp',
    app_status: 'New',
    app_status_note: '',
    date_time: '2024-01-01T12:00:00Z',
    app_date: '2024-01-01',
    name: { first, middle: '', last: 'Public', nickname: '' },
    address: {
      street: '1 Main St',
      city: 'Madison',
      county: 'Dane',
      state: 'WI',
      zip: '53703',
      phone_day: '555-0100',
      phone_mbl: '',
      email: 'person@example.com',
    },
    birth_date: '1940-01-01',
    gender: 'M',
    shirt: { size: 'L' },
    emerg_contact: { name: 'Jane Public', address: { phone: '555-0101', email: '' } },
    vet_type: 'WWII',
    service: { branch: 'Army', dates: '1942-1945', rank: 'PFC' },
    guardian: { pref_notes: '', pref_phone: '', pref_email: '' },
    medical: { usesWheelchair: false, requiresOxygen: false },
  };
}

describe('Review application detail page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearch.id = 'review-app-1';
    api.getReviewApplicationPossibleMatches.mockResolvedValue({ threshold: 50, matches: [] });
  });

  test('clears the previous application when the id query changes', async () => {
    let resolveNext;
    api.getReviewApplication.mockImplementation((id) => {
      if (id === 'review-app-1') {
        return Promise.resolve(application('review-app-1', 'John'));
      }
      return new Promise((resolve) => {
        resolveNext = () => resolve(application('review-app-2', 'Jane'));
      });
    });

    const { rerender } = render(<Page />);

    expect(await screen.findByDisplayValue('John')).toBeInTheDocument();

    mockSearch.id = 'review-app-2';
    rerender(<Page />);

    await waitFor(() => {
      expect(api.getReviewApplication).toHaveBeenCalledWith('review-app-2');
    });

    expect(screen.queryByDisplayValue('John')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('Jane')).not.toBeInTheDocument();

    await act(async () => {
      resolveNext();
    });

    expect(await screen.findByDisplayValue('Jane')).toBeInTheDocument();
  });

  test('asks before leaving via Back to queue when the review form is dirty', async () => {
    api.getReviewApplication.mockResolvedValue(application('review-app-1', 'John'));
    const user = userEvent.setup();
    render(<Page />);

    const firstName = await screen.findByDisplayValue('John');
    await user.clear(firstName);
    await user.type(firstName, 'Jonathan');

    await user.click(screen.getByRole('button', { name: /back to queue/i }));

    expect(mockPush).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: /unsaved changes/i });
    expect(dialog).toHaveTextContent(/unsaved changes to this application/i);

    await user.click(screen.getByRole('button', { name: /discard changes/i }));
    expect(mockPush).toHaveBeenCalled();
  });

  test('blocks in-app navigation and tab close while review corrections are unsaved', async () => {
    api.getReviewApplication.mockResolvedValue(application('review-app-1', 'John'));
    const user = userEvent.setup();
    render(
      <>
        <a href="/search">Search</a>
        <Page />
      </>
    );

    const firstName = await screen.findByDisplayValue('John');
    await user.clear(firstName);
    await user.type(firstName, 'Jonathan');

    const search = screen.getByRole('link', { name: 'Search' });
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    search.dispatchEvent(click);

    expect(click.defaultPrevented).toBe(true);
    expect(mockPush).not.toHaveBeenCalled();
    expect(await screen.findByRole('dialog', { name: /unsaved changes/i })).toHaveTextContent(
      /unsaved changes to this application/i
    );

    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
  });

  test('leaves a clean review form without an unsaved-changes dialog', async () => {
    api.getReviewApplication.mockResolvedValue(application('review-app-1', 'John'));
    const user = userEvent.setup();
    render(<Page />);

    await screen.findByDisplayValue('John');
    await user.click(screen.getByRole('button', { name: /back to queue/i }));

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(mockPush).toHaveBeenCalled();
  });

  test('does not prompt after corrections are saved', async () => {
    api.getReviewApplication.mockResolvedValue(application('review-app-1', 'John'));
    api.updateReviewApplication.mockResolvedValue({
      ...application('review-app-1', 'Jonathan'),
      _rev: '2-def',
    });
    const user = userEvent.setup();
    render(<Page />);

    const firstName = await screen.findByDisplayValue('John');
    await user.clear(firstName);
    await user.type(firstName, 'Jonathan');
    await user.click(screen.getByRole('button', { name: /save corrections/i }));

    await waitFor(() => {
      expect(api.updateReviewApplication).toHaveBeenCalled();
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to queue/i }));

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(mockPush).toHaveBeenCalled();
  });
});
