import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { renderWithTheme, responsiveToken } from '@/test/theme-render';

import { api } from '@/lib/api';
import { getWaitlistParamsLimitMax } from '@/schemas/generated/getWaitlistParams.zod';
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
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => false,
    hasAccess: true,
    permissions: [],
  }),
}));

const makeVeteran = (overrides = {}) => ({
  id: 'vet-1',
  name: 'James Weimer',
  age: 90,
  city: 'Schiller Park',
  appdate: '2024-07-25',
  birth_date: '1935-04-01',
  prefs: 'Guardian fee waiver',
  status: 'Active',
  vet_type: 'Korea',
  group: '855-1',
  pairings: [{ id: 'grd-9', name: 'James Weimer Jr' }],
  ...overrides,
});

const makeGuardian = (overrides = {}) => ({
  id: 'grd-1',
  name: 'Rachel Stubner',
  age: 56,
  city: 'Menasha',
  appdate: '2023-06-12',
  birth_date: '1970-02-15',
  prefs: 'Good for GRB',
  status: 'Active',
  vet_type: '',
  group: '',
  pairings: [{ id: 'vet-2', name: 'Gary Stubner' }],
  ...overrides,
});

const NEXT_PAGE = /go to next page/i;
const PREVIOUS_PAGE = /go to previous page/i;

const casey = () =>
  makeVeteran({
    id: 'vet-quinn',
    name: 'Casey Quinn',
    city: 'Oak Park',
    pairings: [{ id: 'grd-morgan', name: 'Riley Morgan' }],
  });

const riley = () =>
  makeGuardian({
    id: 'grd-morgan',
    name: 'Riley Morgan',
    city: 'Maple Grove',
    pairings: [{ id: 'vet-quinn', name: 'Casey Quinn' }],
  });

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

function mockWaitlistQuery({ type = null, page = null } = {}) {
  mockSearchParamsGet.mockImplementation((key) => {
    if (key === 'type') return type;
    if (key === 'page') return page;
    return null;
  });
  const params = new URLSearchParams();
  if (type) {
    params.set('type', type);
  }
  if (page != null) {
    params.set('page', page);
  }
  const query = params.toString();
  window.history.pushState({}, '', query ? `/waitlist?${query}` : '/waitlist');
}

function isBefore(earlier, later) {
  return Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function paginationRegionFrom(button) {
  const region = button.closest('.MuiTablePagination-root');
  if (!region) {
    throw new Error('Expected the page button to sit inside a pagination region');
  }
  return region;
}

function pageControlName(kind, isMobile) {
  if (isMobile) {
    return kind === 'next' ? 'Next' : 'Prev';
  }
  return kind === 'next' ? NEXT_PAGE : PREVIOUS_PAGE;
}

function pageRegions(isMobile = false) {
  const nextName = pageControlName('next', isMobile);
  const nextButtons = screen.getAllByRole('button', { name: nextName });
  expect(nextButtons).toHaveLength(2);
  const regions = nextButtons.map(paginationRegionFrom);
  expect(new Set(regions).size).toBe(2);
  return { top: regions[0], bottom: regions[1] };
}

function pageButton(region, kind, isMobile = false) {
  const name = typeof kind === 'string' && (kind === 'next' || kind === 'prev')
    ? pageControlName(kind, isMobile)
    : isMobile && kind === NEXT_PAGE
      ? 'Next'
      : isMobile && kind === PREVIOUS_PAGE
        ? 'Prev'
        : kind;
  return within(region).getByRole('button', { name });
}

describe('WaitlistView', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    api.getWaitlist.mockReset();
    api.getWaitlist.mockResolvedValue([makeVeteran()]);
    window.history.pushState({}, '', '/waitlist');

    // Force desktop layout (useMediaQuery -> matches false for down('sm'))
    installMatchMedia(false);
  });

  test('requests a page size of 100 (fetches 101 to detect more pages)', async () => {
    render(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 0,
        limit: 101,
      });
    });
  });

  test('never requests a waitlist limit above the OpenAPI maximum', async () => {
    mockSearchParamsGet.mockImplementation((key) => {
      if (key === 'page') return '5';
      if (key === 'type') return 'guardians';
      return null;
    });

    render(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalled();
    });

    for (const [request] of api.getWaitlist.mock.calls) {
      expect(request.limit).toBeLessThanOrEqual(getWaitlistParamsLimitMax);
    }
  });

  test('uses offset of 100 per page when page param is set', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'page' ? '1' : null));

    render(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 100,
        limit: 101,
      });
    });
  });

  test('treats non-numeric page query as page 0 with offset 0', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'page' ? 'abc' : null));

    render(<WaitlistView />);

    await waitFor(() => {
      expect(api.getWaitlist).toHaveBeenCalledWith({
        type: 'veterans',
        offset: 0,
        limit: 101,
      });
    });

    const offsetArg = api.getWaitlist.mock.calls[0][0].offset;
    expect(Number.isNaN(offsetArg)).toBe(false);
  });

  test('uses total_rows from getWaitlist when the API includes it', async () => {
    api.getWaitlist.mockResolvedValue({
      rows: [makeVeteran()],
      total_rows: 250,
    });

    render(<WaitlistView />);

    expect(await screen.findByText('James Weimer')).toBeInTheDocument();
    for (const range of screen.getAllByText('1–100')) {
      expect(range).toBeInTheDocument();
    }
    for (const nextPage of screen.getAllByRole('button', { name: /Go to next page/i })) {
      expect(nextPage).toBeEnabled();
    }
  });

  test('renders veteran columns including Conflict, Flight Group and Guardian', async () => {
    render(<WaitlistView />);

    expect(await screen.findByText('James Weimer')).toBeInTheDocument();
    for (const header of [
      '#',
      'Name',
      'Age',
      'City',
      'Application Date',
      'Conflict',
      'Group',
      'Guardian',
      'Notes',
    ]) {
      expect(screen.getByRole('columnheader', { name: header })).toBeInTheDocument();
    }
    expect(screen.queryByRole('columnheader', { name: 'Birth Date' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Flight Group' })).not.toBeInTheDocument();
  });

  test('renders guardian columns with Veteran(s) and without Conflict or Flight Group', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'type' ? 'guardians' : null));
    api.getWaitlist.mockResolvedValue([makeGuardian()]);

    render(<WaitlistView />);

    expect(await screen.findByText('Rachel Stubner')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Veteran(s)' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Conflict' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Group' })).not.toBeInTheDocument();
  });

  test('numbers positions from the page offset', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'page' ? '1' : null));
    api.getWaitlist.mockResolvedValue([makeVeteran(), makeVeteran({ id: 'vet-2', name: 'Robert Molkentine' })]);

    render(<WaitlistView />);

    expect(await screen.findByText('101')).toBeInTheDocument();
    expect(screen.getByText('102')).toBeInTheDocument();
  });

  test('shows a status chip only for non-Active entries', async () => {
    api.getWaitlist.mockResolvedValue([
      makeVeteran(),
      makeVeteran({ id: 'vet-2', name: 'Vernin Tretow', status: 'Future-Fall' }),
    ]);

    render(<WaitlistView />);

    expect(await screen.findByText('Future-Fall')).toBeInTheDocument();
    expect(screen.queryByText('Active')).not.toBeInTheDocument();
  });

  test.each([
    ['desktop table', false],
    ['mobile cards', true],
  ])('renders next and previous page controls above and below the %s', async (_label, isMobile) => {
    installMatchMedia(isMobile);
    api.getWaitlist.mockResolvedValue({ rows: [casey()], total_rows: 250 });

    render(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
    const anchor = isMobile
      ? screen.getByRole('link', { name: 'Casey Quinn' }).closest('.MuiCard-root')
      : screen.getByRole('table');
    const { top, bottom } = pageRegions(isMobile);

    expect(anchor.contains(top)).toBe(false);
    expect(anchor.contains(bottom)).toBe(false);
    expect(isBefore(top, anchor)).toBe(true);
    expect(isBefore(anchor, bottom)).toBe(true);
    expect(within(top).getByText('1–100')).toBeInTheDocument();
    expect(within(bottom).getByText('1–100')).toBeInTheDocument();
    expect(pageButton(top, PREVIOUS_PAGE, isMobile)).toBeDisabled();
    expect(pageButton(bottom, PREVIOUS_PAGE, isMobile)).toBeDisabled();
    expect(pageButton(top, NEXT_PAGE, isMobile)).toBeEnabled();
    expect(pageButton(bottom, NEXT_PAGE, isMobile)).toBeEnabled();
    expect(screen.queryByRole('button', { name: /go to first page/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /go to last page/i })).not.toBeInTheDocument();
  });

  test.each([
    ['desktop table', false],
    ['mobile cards', true],
  ])(
    'moves to the same page from the top control as from the bottom control on the %s, preserving type',
    async (_label, isMobile) => {
      installMatchMedia(isMobile);
      mockWaitlistQuery({ type: 'guardians', page: '1' });
      api.getWaitlist.mockResolvedValue({ rows: [riley()], total_rows: 300 });

      render(<WaitlistView />);

      expect(await screen.findByRole('link', { name: 'Riley Morgan' })).toBeInTheDocument();
      const { top, bottom } = pageRegions(isMobile);
      const user = userEvent.setup();
      const callsBefore = api.getWaitlist.mock.calls.length;

      mockReplace.mockClear();
      await user.click(pageButton(top, NEXT_PAGE, isMobile));
      expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=2', { scroll: false });

      mockReplace.mockClear();
      await user.click(pageButton(bottom, NEXT_PAGE, isMobile));
      expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=2', { scroll: false });

      mockReplace.mockClear();
      await user.click(pageButton(top, PREVIOUS_PAGE, isMobile));
      expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=0', { scroll: false });

      mockReplace.mockClear();
      await user.click(pageButton(bottom, PREVIOUS_PAGE, isMobile));
      expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=0', { scroll: false });

      expect(api.getWaitlist).toHaveBeenCalledTimes(callsBefore);
    }
  );

  test.each([
    ['desktop table', false],
    ['mobile cards', true],
  ])(
    'keeps the same range and button state on the top and bottom controls after navigation on the %s',
    async (_label, isMobile) => {
      installMatchMedia(isMobile);
      mockWaitlistQuery({ type: 'veterans', page: '1' });
      api.getWaitlist.mockResolvedValue({ rows: [casey()], total_rows: 350 });

      const { rerender } = render(<WaitlistView />);

      expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
      let { top, bottom } = pageRegions(isMobile);
      expect(within(top).getByText('101–200')).toBeInTheDocument();
      expect(within(bottom).getByText('101–200')).toBeInTheDocument();
      expect(pageButton(top, PREVIOUS_PAGE, isMobile)).toBeEnabled();
      expect(pageButton(bottom, PREVIOUS_PAGE, isMobile)).toBeEnabled();
      expect(pageButton(top, NEXT_PAGE, isMobile)).toBeEnabled();
      expect(pageButton(bottom, NEXT_PAGE, isMobile)).toBeEnabled();

      const user = userEvent.setup();
      mockReplace.mockClear();
      await user.click(pageButton(top, NEXT_PAGE, isMobile));
      expect(mockReplace).toHaveBeenCalledWith('?type=veterans&page=2', { scroll: false });

      mockWaitlistQuery({ type: 'veterans', page: '2' });
      rerender(<WaitlistView />);

      expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();
      ({ top, bottom } = pageRegions(isMobile));
      expect(within(top).getByText('201–300')).toBeInTheDocument();
      expect(within(bottom).getByText('201–300')).toBeInTheDocument();
      expect(pageButton(top, PREVIOUS_PAGE, isMobile)).toBeEnabled();
      expect(pageButton(bottom, PREVIOUS_PAGE, isMobile)).toBeEnabled();
      expect(pageButton(top, NEXT_PAGE, isMobile)).toBeEnabled();
      expect(pageButton(bottom, NEXT_PAGE, isMobile)).toBeEnabled();

      mockReplace.mockClear();
      await user.click(pageButton(bottom, PREVIOUS_PAGE, isMobile));
      expect(mockReplace).toHaveBeenCalledWith('?type=veterans&page=1', { scroll: false });
    }
  );

  test.each([
    ['desktop table', false],
    ['mobile cards', true],
  ])('keeps page controls above and below an empty out-of-range page on the %s', async (_label, isMobile) => {
    installMatchMedia(isMobile);
    mockWaitlistQuery({ type: 'guardians', page: '1' });
    api.getWaitlist.mockResolvedValue([]);

    render(<WaitlistView />);

    const empty = await screen.findByRole('status', { name: /no guardians on waitlist/i });
    const { top, bottom } = pageRegions(isMobile);

    expect(isBefore(top, empty)).toBe(true);
    expect(isBefore(empty, bottom)).toBe(true);
    // An empty page 1 still counts the offset, so the current label is 101–100.
    expect(within(top).getByText('101–100')).toBeInTheDocument();
    expect(within(bottom).getByText('101–100')).toBeInTheDocument();
    expect(pageButton(top, PREVIOUS_PAGE, isMobile)).toBeEnabled();
    expect(pageButton(bottom, PREVIOUS_PAGE, isMobile)).toBeEnabled();
    expect(pageButton(top, NEXT_PAGE, isMobile)).toBeDisabled();
    expect(pageButton(bottom, NEXT_PAGE, isMobile)).toBeDisabled();

    const user = userEvent.setup();
    mockReplace.mockClear();
    await user.click(pageButton(top, PREVIOUS_PAGE, isMobile));
    expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=0', { scroll: false });

    mockReplace.mockClear();
    await user.click(pageButton(bottom, PREVIOUS_PAGE, isMobile));
    expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=0', { scroll: false });
  });

  test.each([
    ['desktop table', false],
    ['mobile cards', true],
  ])('shows no page controls on an empty first page on the %s', async (_label, isMobile) => {
    installMatchMedia(isMobile);
    api.getWaitlist.mockResolvedValue([]);

    render(<WaitlistView />);

    expect(await screen.findByRole('status', { name: /no veterans on waitlist/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: pageControlName('next', isMobile) })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: pageControlName('prev', isMobile) })).not.toBeInTheDocument();
  });

  test('shows labelled Prev and Next buttons on mobile with a tap target of at least 44px', async () => {
    installMatchMedia(true);
    api.getWaitlist.mockResolvedValue({ rows: [casey()], total_rows: 250 });

    renderWithTheme(<WaitlistView />);

    expect(await screen.findByRole('link', { name: 'Casey Quinn' })).toBeInTheDocument();

    const prevButtons = screen.getAllByRole('button', { name: 'Prev' });
    const nextButtons = screen.getAllByRole('button', { name: 'Next' });
    expect(prevButtons).toHaveLength(2);
    expect(nextButtons).toHaveLength(2);

    for (const button of [...prevButtons, ...nextButtons]) {
      expect(button).toHaveStyle({ minHeight: '44px' });
    }
  });
});
