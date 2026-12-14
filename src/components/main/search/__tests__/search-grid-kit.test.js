import React from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
  }),
}));

const mockGetFlights = jest.fn(() => []);

jest.mock('@/lib/flights', () => {
  const actual = jest.requireActual('@/lib/flights');
  return {
    ...actual,
    getFlights: (...args) => mockGetFlights(...args),
  };
});

jest.mock('@/lib/api', () => ({
  api: {
    search: jest.fn(),
  },
}));

jest.mock('@/config', () => ({
  config: { site: { name: 'SSHF' } },
}));

import { api } from '@/lib/api';
import { SearchPageView } from '@/components/main/search/search-page-view';
import { searchColumns } from '@/components/main/search/search-columns';
import { emotionCss, responsiveToken } from '@/test/theme-render';
import { renderWithUser } from '@/test/render-with-user';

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

function person(index, status = 'Active') {
  return {
    id: `person-${index}`,
    value: {
      id: `person-${index}`,
      name: 'Casey',
      lastname: `Quinn${index}`,
      type: index % 2 === 0 ? 'Veteran' : 'Guardian',
      phone: '555-0100',
      city: 'Waukesha',
      flight: 'None',
      status,
      pairing: 'None',
      appdate: '2024-03-14',
    },
  };
}

function cssText(element) {
  return emotionCss(element)
    .map((rule) => rule.text)
    .join('\n');
}

describe('Search grid kit', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParamsGet.mockImplementation(() => null);
    mockGetFlights.mockReturnValue([{ _id: 'f1', name: 'SSHF-May2026' }]);
    api.search.mockReset();
    api.search.mockResolvedValue({
      rows: [person(1)],
      total_rows: 1,
    });
    window.history.pushState({}, '', '/search');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    installMatchMedia(false);
  });

  test('keeps Status and Flight inline on desktop and sticks the column header', async () => {
    renderWithUser(<SearchPageView />);

    expect(await screen.findByRole('link', { name: /Casey Quinn1/ })).toBeInTheDocument();
    const toolbar = screen.getByRole('toolbar', { name: 'Search Veterans & Guardians' });
    const searchField = screen.getByRole('textbox', { name: 'Search by last name or phone' });
    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    expect(toolbar).toContainElement(searchField);
    expect(toolbar).toContainElement(statusSelect);
    expect(toolbar).toContainElement(screen.getByRole('combobox', { name: 'Flight' }));
    expect(searchField.compareDocumentPosition(statusSelect) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Filters/ })).not.toBeInTheDocument();
    expect(document.querySelector('[data-grid-chrome]')).toHaveAttribute('data-sticky', 'true');
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('data-sticky', 'true');
    expect(document.querySelector('[data-scroll-container="true"]')).toBeNull();

    const table = screen.getByRole('table');
    expect(table).toHaveStyle({ width: '100%', tableLayout: 'fixed' });
    const widths = searchColumns.map((column) => Number.parseInt(column.width, 10));
    expect(widths.reduce((sum, width) => sum + width, 0)).toBe(100);
    expect(cssText(screen.getByRole('link', { name: /Casey Quinn1/ }))).toContain('word-break: normal');
    expect(cssText(screen.getByRole('link', { name: /Casey Quinn1/ }))).toContain('overflow-wrap: normal');
  });

  test('moves Status and Flight into a bottom sheet below 900px', async () => {
    installMatchMedia(true);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    const user = userEvent.setup();
    renderWithUser(<SearchPageView />);

    const link = await screen.findByRole('link', { name: /Casey Quinn1/ });
    expect(link.closest('li')).not.toBeNull();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(document.querySelector('[data-grid-chrome]')).toHaveAttribute('data-sticky', 'false');
    expect(screen.queryByRole('combobox', { name: 'Status' })).not.toBeInTheDocument();

    const searchField = screen.getByRole('textbox', { name: 'Search by last name or phone' });
    const filters = screen.getByRole('button', { name: 'Filters' });
    expect(filters).toHaveTextContent('Filters (0)');
    expect(searchField.compareDocumentPosition(filters) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(responsiveToken(filters, 'min-height').xs).toBe('44px');
    expect(responsiveToken(filters, 'min-height').md).toBe('40px');
    await user.click(filters);

    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    expect(sheet).toHaveAttribute('data-filters-presentation', 'sheet');
    expect(within(sheet).getByRole('combobox', { name: 'Status' })).toBeInTheDocument();
    expect(within(sheet).getByRole('combobox', { name: 'Flight' })).toBeInTheDocument();
  });

  test('tabs from search to Status and sizes the search field with the shared touch styles', async () => {
    const user = userEvent.setup();
    renderWithUser(<SearchPageView />);

    const search = await screen.findByRole('textbox', { name: 'Search by last name or phone' });
    const field = search.closest('.MuiInputBase-root');
    expect(responsiveToken(field, 'min-height').xs).toBe('44px');
    expect(responsiveToken(field, 'min-height').md).toBe('40px');

    search.focus();
    await user.tab();
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveFocus();
  });

  test('prefixes the flight for the API and sets status to All when choosing a flight', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'status' ? 'Flown' : null));
    window.history.pushState({}, '', '/search?status=Flown');
    const user = userEvent.setup();
    renderWithUser(<SearchPageView />);

    await screen.findByRole('link', { name: /Casey Quinn1/ });
    expect(api.search).toHaveBeenCalledWith(expect.objectContaining({ status: 'Flown', flight: 'All' }));

    await user.click(screen.getByRole('combobox', { name: 'Flight' }));
    await user.click(await screen.findByRole('option', { name: 'May2026' }));

    await waitFor(() => {
      expect(String(mockReplace.mock.calls.at(-1)[0])).toContain('flight=May2026');
    });
    expect(String(mockReplace.mock.calls.at(-1)[0])).toContain('status=All');
    expect(mockReplace.mock.calls.at(-1)[1]).toEqual({ scroll: false });
  });

  test('shows the auto-updated status chip when a flight is selected', async () => {
    mockSearchParamsGet.mockImplementation((key) => {
      if (key === 'flight') return 'May2026';
      if (key === 'status') return 'All';
      return null;
    });
    renderWithUser(<SearchPageView />);

    expect(
      await screen.findByRole('button', { name: 'Remove Status: All (auto-updated for flight)' })
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(api.search).toHaveBeenCalledWith(
        expect.objectContaining({ flight: 'SSHF-May2026', status: 'All', limit: 25 })
      );
    });
  });

  test('uses the main empty-state copy when a filter matches nobody', async () => {
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    api.search.mockResolvedValue({ rows: [], total_rows: 0 });
    const user = userEvent.setup();
    renderWithUser(<SearchPageView />);

    const empty = await screen.findByRole('status', { name: /No results match these filters/i });
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('textbox', { name: 'Search by last name or phone' })).toHaveFocus();
  });

  test('closes the mobile filter sheet from Apply without changing filters', async () => {
    installMatchMedia(true);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    const user = userEvent.setup();
    renderWithUser(<SearchPageView />);

    const filtersButton = await screen.findByRole('button', { name: 'Filters' });
    expect(filtersButton).toHaveTextContent('Filters (0)');
    await user.click(filtersButton);
    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    await user.click(within(sheet).getByRole('button', { name: 'Apply' }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
  });

  test('renders assigned and unassigned flights as outlined chips with icons', async () => {
    api.search.mockResolvedValue({
      rows: [
        person(1),
        {
          id: 'person-2',
          value: {
            id: 'person-2',
            name: 'Alex',
            lastname: 'Flyer',
            type: 'Veteran',
            phone: '555-0101',
            city: 'Milwaukee',
            flight: 'SSHF-Steve2026',
            status: 'Active',
            pairing: 'None',
            appdate: '2024-03-14',
          },
        },
      ],
      total_rows: 2,
    });
    renderWithUser(<SearchPageView />);

    await screen.findByRole('link', { name: /Casey Quinn1/ });
    expect(screen.getByText('None')).toBeInTheDocument();
    expect(screen.getByText('Steve2026')).toBeInTheDocument();

    const chips = screen.getAllByText('None').map((node) => node.closest('.MuiChip-root'));
    expect(chips[0]).toHaveClass('MuiChip-outlined');
    const assignedChip = screen.getByText('Steve2026').closest('.MuiChip-root');
    expect(assignedChip).toHaveClass('MuiChip-outlined');
    expect(assignedChip.querySelector('svg')).toBeInTheDocument();
  });

  test('shows the flight chip on mobile search cards', async () => {
    installMatchMedia(true);
    api.search.mockResolvedValue({
      rows: [person(1)],
      total_rows: 1,
    });
    renderWithUser(<SearchPageView />);
    await screen.findByRole('link', { name: /Casey Quinn1/ });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('None').closest('.MuiChip-root')).toHaveClass('MuiChip-outlined');
  });

  test('does not render a separate Role column', async () => {
    renderWithUser(<SearchPageView />);
    await screen.findByRole('link', { name: /Casey Quinn1/ });
    expect(screen.queryByRole('columnheader', { name: 'Role' })).not.toBeInTheDocument();
  });

  test('sizes search columns to 100% width without a Role column', () => {
    const total = searchColumns.reduce((sum, column) => sum + Number.parseFloat(column.width), 0);
    expect(total).toBe(100);
    expect(searchColumns.some((column) => column.name === 'Role')).toBe(false);
  });

  test('uses the Phase 1 tint for a future status chip', async () => {
    api.search.mockResolvedValue({
      rows: [person(1, 'Future-Spring')],
      total_rows: 1,
    });
    renderWithUser(<SearchPageView />);

    const chip = (await screen.findByText('Future-Spring')).closest('.MuiChip-root');
    expect(chip).toHaveStyle({ backgroundColor: '#99f6e4', color: '#134e4a' });
  });
});
