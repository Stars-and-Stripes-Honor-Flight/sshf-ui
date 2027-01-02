import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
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

const casey = {
  id: 'vet-quinn',
  name: 'Casey Quinn',
  age: 78,
  city: 'Oak Park',
  appdate: '2024-03-01',
  birth_date: '1946-01-02',
  prefs: 'Prefers an aisle seat.',
  status: 'Active',
  vet_type: 'Korea',
  group: '100-1',
  pairings: [{ id: 'grd-morgan', name: 'Riley Morgan' }],
};

const riley = {
  id: 'vet-morgan',
  name: 'Riley Morgan',
  age: 81,
  city: 'Maple Grove',
  appdate: '2024-04-12',
  birth_date: '1943-08-19',
  prefs: 'Needs a window seat.',
  status: 'Active',
  vet_type: 'Vietnam',
  group: '200-2',
  pairings: [{ id: 'grd-quinn', name: 'Casey Quinn' }],
};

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

function mockWaitlistQuery({ type = 'veterans', page = null } = {}) {
  mockSearchParamsGet.mockImplementation((key) => {
    if (key === 'type') return type;
    if (key === 'page') return page;
    return null;
  });
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (page != null) params.set('page', page);
  const query = params.toString();
  window.history.pushState({}, '', query ? `/waitlist?${query}` : '/waitlist');
}

function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function pageButtons(kind) {
  const name = kind === 'next' ? /go to next page/i : /go to previous page/i;
  return screen.getAllByRole('button', { name });
}

function rowsPerPageSelects() {
  return screen.getAllByRole('combobox', { name: /rows per page/i });
}

function expectDisabled(control) {
  expect(control.disabled || control.getAttribute('aria-disabled') === 'true').toBeTruthy();
}

function expectEnabled(control) {
  expect(control.disabled || control.getAttribute('aria-disabled') === 'true').toBeFalsy();
}

async function activateControl(user, control, how) {
  if (how === 'click') {
    await user.click(control);
    return;
  }
  act(() => {
    control.focus();
  });
  await user.keyboard(how === 'Space' ? '[Space]' : '{Enter}');
}

async function finishLoad(pending, payload) {
  await act(async () => {
    pending.resolve(payload);
  });
  expect(await screen.findByRole('link', { name: payload.rows[0].name })).toBeInTheDocument();
}

function expectFocusNotOnBody() {
  expect(document.body).not.toHaveFocus();
}

describe('Waitlist pagination focus (#332)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    window.history.pushState({}, '', '/waitlist');
    installMatchMedia(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  });

  test.each([
    ['click', 'top', 0],
    ['click', 'bottom', 1],
    ['Enter', 'top', 0],
    ['Enter', 'bottom', 1],
    ['Space', 'top', 0],
    ['Space', 'bottom', 1],
  ])('returns focus to the %s Next control at the %s after the next page loads', async (how, _place, index) => {
    const pending = deferred();
    api.getWaitlist
      .mockResolvedValueOnce({ rows: [casey], total_rows: 250 })
      .mockImplementationOnce(() => pending.promise);

    const { rerender } = render(<WaitlistView />);
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const user = userEvent.setup();
    await activateControl(user, pageButtons('next')[index], how);

    mockWaitlistQuery({ page: '1' });
    rerender(<WaitlistView />);
    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(2);
    });
    expectFocusNotOnBody();

    await finishLoad(pending, { rows: [riley], total_rows: 250 });

    await waitFor(() => {
      expect(pageButtons('next')[index]).toHaveFocus();
    });
    expectFocusNotOnBody();
  });

  test.each([
    ['click', 'top', 0],
    ['click', 'bottom', 1],
    ['Enter', 'top', 0],
    ['Enter', 'bottom', 1],
    ['Space', 'top', 0],
    ['Space', 'bottom', 1],
  ])('returns focus to the %s Previous control at the %s after the previous page loads', async (how, _place, index) => {
    // Start on page 3 (URL page 2) and land on page 2 so Previous stays enabled.
    mockWaitlistQuery({ page: '2' });
    const pending = deferred();
    api.getWaitlist
      .mockResolvedValueOnce({ rows: [casey], total_rows: 350 })
      .mockImplementationOnce(() => pending.promise);

    const { rerender } = render(<WaitlistView />);
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const user = userEvent.setup();
    await activateControl(user, pageButtons('prev')[index], how);

    mockWaitlistQuery({ page: '1' });
    rerender(<WaitlistView />);
    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(2);
    });
    expectFocusNotOnBody();

    await finishLoad(pending, { rows: [riley], total_rows: 350 });

    await waitFor(() => {
      expect(pageButtons('prev')[index]).toHaveFocus();
    });
    expectEnabled(pageButtons('prev')[index]);
    expectFocusNotOnBody();
  });

  test.each([
    ['top', 0],
    ['bottom', 1],
  ])('moves focus to %s Previous when that toolbar Next becomes disabled on the last page', async (_place, index) => {
    mockWaitlistQuery({ page: '1' });
    const pending = deferred();
    api.getWaitlist
      .mockResolvedValueOnce({ rows: [casey], total_rows: 250 })
      .mockImplementationOnce(() => pending.promise);

    const { rerender } = render(<WaitlistView />);
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(pageButtons('next')[index]);
    mockWaitlistQuery({ page: '2' });
    rerender(<WaitlistView />);
    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(2);
    });

    await finishLoad(pending, { rows: [riley], total_rows: 250 });

    await waitFor(() => {
      expect(pageButtons('prev')[index]).toHaveFocus();
    });
    expectDisabled(pageButtons('next')[index]);
    expectEnabled(pageButtons('prev')[index]);
    expectFocusNotOnBody();
    // Opposite-page fallback stays on the toolbar that was used. The bottom
    // Next must not send focus to the top toolbar's rows-per-page select.
    expect(rowsPerPageSelects()[0]).not.toHaveFocus();
    if (index === 1) {
      expect(pageButtons('prev')[0]).not.toHaveFocus();
      expect(rowsPerPageSelects()[1]).not.toHaveFocus();
    }
  });

  test.each([
    ['top', 0],
    ['bottom', 1],
  ])('moves focus to %s Next when that toolbar Previous becomes disabled on the first page', async (_place, index) => {
    mockWaitlistQuery({ page: '1' });
    const pending = deferred();
    api.getWaitlist
      .mockResolvedValueOnce({ rows: [casey], total_rows: 250 })
      .mockImplementationOnce(() => pending.promise);

    const { rerender } = render(<WaitlistView />);
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(pageButtons('prev')[index]);
    mockWaitlistQuery({ page: '0' });
    rerender(<WaitlistView />);
    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(2);
    });

    await finishLoad(pending, { rows: [riley], total_rows: 250 });

    await waitFor(() => {
      expect(pageButtons('next')[index]).toHaveFocus();
    });
    expectDisabled(pageButtons('prev')[index]);
    expectEnabled(pageButtons('next')[index]);
    expectFocusNotOnBody();
    if (index === 1) {
      expect(pageButtons('next')[0]).not.toHaveFocus();
      expect(rowsPerPageSelects()[0]).not.toHaveFocus();
    }
  });

  test.each([
    ['top', 0],
    ['bottom', 1],
  ])('falls back to the %s rows-per-page select when Previous and Next are both disabled', async (_place, index) => {
    mockWaitlistQuery({ page: '1' });
    const pending = deferred();
    api.getWaitlist
      .mockResolvedValueOnce({ rows: [casey], total_rows: 150 })
      .mockImplementationOnce(() => pending.promise);

    const { rerender } = render(<WaitlistView />);
    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(pageButtons('prev')[index]);
    mockWaitlistQuery({ page: '0' });
    rerender(<WaitlistView />);
    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledTimes(2);
    });

    // The second page reported 150 rows, but the first-page response fits on
    // one page of 100. Previous (the control used) and Next are both disabled.
    await finishLoad(pending, { rows: [riley], total_rows: 80 });

    await waitFor(() => {
      expect(rowsPerPageSelects()[index]).toHaveFocus();
    });
    expectDisabled(pageButtons('prev')[index]);
    expectDisabled(pageButtons('next')[index]);
    expectFocusNotOnBody();
    if (index === 1) {
      expect(rowsPerPageSelects()[0]).not.toHaveFocus();
    }
  });

  test.each([0, 1])(
    'returns focus to the rows-per-page control at index %s after the size change loads',
    async (index) => {
      const pending = deferred();
      api.getWaitlist
        .mockResolvedValueOnce({ rows: [casey], total_rows: 250 })
        .mockImplementationOnce(() => pending.promise);

      render(<WaitlistView />);
      expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

      const user = userEvent.setup();
      const select = rowsPerPageSelects()[index];
      await user.click(select);
      await user.click(await screen.findByRole('option', { name: '50' }));

      await waitFor(() => {
        expect(api.getWaitlist).toHaveBeenCalledTimes(2);
      });
      expectFocusNotOnBody();

      await finishLoad(pending, { rows: [riley], total_rows: 250 });

      await waitFor(() => {
        expect(rowsPerPageSelects()[index]).toHaveFocus();
      });
      expectFocusNotOnBody();
      if (index === 1) {
        expect(rowsPerPageSelects()[0]).not.toHaveFocus();
      }
    }
  );
});
