import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { catalogField, catalogFixture, SEEDED_SEARCHES, structuredResultsFixture } from '@/test/home-search-fixtures';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import {
  HOME_SEARCH_LAST_KEY,
  readLastHomeSearch,
  serializeHomeSearch,
  writeLastHomeSearch,
} from '@/lib/home-search-last-search';
import { HOME_SEARCH_RESULTS_CACHE_KEY } from '@/lib/home-search-results-cache';
import { getSavedSearches } from '@/lib/home-search-storage';
import { saveLastQuery } from '@/lib/query-storage';
import { HomePageView } from '@/components/main/overview/home-page-view';
import { HomeSearch } from '@/components/main/overview/home-search';

import { dashboardFixture } from './dashboard-fixture';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockSearchParams = { get: jest.fn(() => null) };
const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => mockSearchParams,
}));

jest.mock('@/components/main/overview/hero', () => ({
  Hero: () => <div>Home hero</div>,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getDashboard: jest.fn(),
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

jest.mock('@/lib/query-storage', () => ({
  saveLastQuery: jest.fn(),
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

function searchBox() {
  return within(screen.getByRole('search')).getByRole('textbox');
}

function chipByLabel(label) {
  const labelNode = screen.getByText(label);
  const chip = labelNode.closest('.MuiChip-root');
  if (!chip) {
    throw new Error(`Expected "${label}" to be inside a chip`);
  }
  return chip;
}

async function deleteChip(user, label) {
  const icon = chipByLabel(label).querySelector('.MuiChip-deleteIcon');
  if (!icon) {
    throw new Error(`Expected "${label}" chip to have a delete icon`);
  }
  await user.click(icon);
}

async function openAddFilter(user) {
  await user.click(screen.getByRole('button', { name: 'Add filter' }));
  // The field menu is a modal, so the dialog behind it is aria-hidden while the list is open.
  return screen.findByRole('dialog', { name: 'Add filter', hidden: true });
}

async function pickOption(user, comboboxName, optionName) {
  const dialog = screen.getByRole('dialog', { name: 'Add filter', hidden: true });
  const combobox = within(dialog).getByRole('combobox', { name: comboboxName, hidden: true });
  if (combobox.getAttribute('aria-expanded') !== 'true') {
    await user.click(combobox);
  }
  await user.click(await screen.findByRole('option', { name: optionName }));
}

function namePattern(name) {
  return new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

function writeStored(searches) {
  localStorage.setItem(
    'sshf-saved-home-searches',
    JSON.stringify(
      searches.map((search) => ({
        text: '',
        selector: null,
        catalogVersion: null,
        savedAt: '2026-01-15T00:00:00.000Z',
        ...search,
      }))
    )
  );
  localStorage.setItem('sshf-home-searches-seeded', '1');
}

describe('Home search', () => {
  const originalFlag = process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY;
  const originalConfirm = window.confirm;
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
    sessionStorage.clear();
    mockPush.mockClear();
    mockReplace.mockClear();
    mockSearchParams.get.mockReset();
    mockSearchParams.get.mockReturnValue(null);
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getDashboard.mockReset();
    api.getSearchCatalog.mockReset();
    api.postStructuredSearch.mockReset();
    api.postInterpretSearch.mockReset();
    saveLastQuery.mockReset();
    api.getDashboard.mockResolvedValue(dashboardFixture());
    api.getSearchCatalog.mockResolvedValue(catalogFixture());
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture());
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'true';
    window.confirm = jest.fn(() => true);
  });

  afterEach(() => {
    window.confirm = originalConfirm;
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY;
    } else {
      process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = originalFlag;
    }
  });

  test('shows the search card above the dashboard for a records:read user', async () => {
    render(<HomePageView />);

    const flight = await screen.findByRole('heading', { name: 'Test Flight A' });
    const search = screen.getByRole('search');

    expect(search.compareDocumentPosition(flight) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText('Home hero')).not.toBeInTheDocument();
    expect(api.getDashboard).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalledTimes(1));
  });

  test('keeps the hero and hides search without records:read', async () => {
    mockCan.mockImplementation(() => false);

    render(<HomePageView />);

    expect(screen.getByText('Home hero')).toBeInTheDocument();
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(api.getDashboard).not.toHaveBeenCalled();
      expect(api.getSearchCatalog).not.toHaveBeenCalled();
    });
  });

  test('fetches the catalog once on mount and reuses it on focus and Add filter', async () => {
    render(<HomeSearch />);

    await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalledTimes(1));

    await user.click(searchBox());
    await user.tab();
    await user.click(searchBox());
    await user.click(screen.getByRole('button', { name: 'Add filter' }));

    expect(api.getSearchCatalog).toHaveBeenCalledTimes(1);
  });

  test('typing the issue example shows chips and Search posts that request', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'vet smith flight:Nov-2026 bus:Alpha Green ');

    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(chipByLabel('Flight ID: Nov-2026')).toBeInTheDocument();
    expect(chipByLabel('Bus: Alpha Green')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');

    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran'],
        text: 'smith',
        conditions: [
          { field: 'flight.id', op: 'contains', value: 'Nov-2026' },
          { field: 'flight.bus', op: 'is', value: 'Alpha Green' },
        ],
        limit: 25,
      });
    });
  });

  test('Enter posts the current search', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith{Enter}');

    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        text: 'smith',
        limit: 25,
      });
    });
  });

  test('a bus code chip shows the color label and posts the code', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'bus:Alpha4 ');

    expect(await screen.findByText('Bus: Alpha Green')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');
    expect(screen.queryByText('Alpha4')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha4' }],
        limit: 25,
      });
    });
  });

  test('a trailing space commits status and a record type, and Search posts the stored values', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'vet status:Active');

    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(screen.queryByText('Status: Active')).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue('status:Active');

    await user.type(searchBox(), ' ');

    expect(chipByLabel('Status: Active')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran'],
        conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
        limit: 25,
      });
    });
  });

  test('a space leaves city and flight in the box, and Enter commits them', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'city:Sampleville ');

    expect(screen.queryByText('City: Sampleville')).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue('city:Sampleville ');

    await user.clear(searchBox());
    await user.type(searchBox(), 'city:Sampleville{Enter}');

    expect(chipByLabel('City: Sampleville')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'address.city', op: 'equals', value: 'Sampleville' }],
        limit: 25,
      });
    });
  });

  test('Enter commits flight and a full catalog path', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'flight:Nov-2026');
    expect(screen.queryByText('Flight ID: Nov-2026')).not.toBeInTheDocument();

    await user.type(searchBox(), '{Enter}');
    expect(chipByLabel('Flight ID: Nov-2026')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.id', op: 'contains', value: 'Nov-2026' }],
        limit: 25,
      });
    });

    await user.clear(searchBox());
    await user.type(searchBox(), 'address.city:Sampleville{Enter}');

    expect(chipByLabel('City: Sampleville')).toBeInTheDocument();
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenLastCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [
          { field: 'flight.id', op: 'contains', value: 'Nov-2026' },
          { field: 'address.city', op: 'contains', value: 'Sampleville' },
        ],
        limit: 25,
      });
    });
  });

  test('a following key commits a multi-word city and the enum after it', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'city:Sample City status:Active ');

    expect(chipByLabel('City: Sample City')).toBeInTheDocument();
    expect(chipByLabel('Status: Active')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');
  });

  test('a multi-word bus commits on the space after the full label', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'bus:Alpha ');

    expect(screen.queryByText(/Bus:/)).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue('bus:Alpha ');

    await user.type(searchBox(), 'Green ');

    expect(chipByLabel('Bus: Alpha Green')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Green' }],
        limit: 25,
      });
    });
  });

  test('bus: Alpha red becomes the Alpha Red chip and posts the canonical label', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'bus: Alpha red ');

    expect(await screen.findByText('Bus: Alpha Red')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Red' }],
        limit: 25,
      });
    });
  });

  test('a bus code and a status value match in any case', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'Bus:ALPHA4 ');

    expect(await screen.findByText('Bus: Alpha Green')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');

    await user.type(searchBox(), 'status: active ');
    expect(chipByLabel('Status: Active')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [
          { field: 'flight.bus', op: 'is', value: 'Alpha4' },
          { field: 'flight.status', op: 'is', value: 'Active' },
        ],
        limit: 25,
      });
    });
  });

  test('CITY: Grafton commits on Enter and keeps the typed city', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'CITY: Grafton{Enter}');

    expect(chipByLabel('City: Grafton')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('');
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'address.city', op: 'equals', value: 'Grafton' }],
        limit: 25,
      });
    });
  });

  test('an invalid token stays in the box', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'bus:Purple ');

    expect(screen.queryByText(/Bus:/)).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue('bus:Purple ');

    await user.type(searchBox(), '{Enter}');

    expect(screen.queryByText(/Bus:/)).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue('bus:Purple ');
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        text: 'bus:Purple ',
        limit: 25,
      });
    });
  });

  test('removing a committed chip does not put its text back', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith status:Active ');
    expect(chipByLabel('Status: Active')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');

    await deleteChip(user, 'Status: Active');

    expect(screen.queryByText('Status: Active')).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');
    expect(searchBox().value).not.toMatch(/status/i);

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        text: 'smith',
        limit: 25,
      });
    });
  });

  test('removing a chip drops it from the next request and keeps the free text', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith bus:Alpha Green ');
    expect(chipByLabel('Bus: Alpha Green')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        text: 'smith',
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Green' }],
        limit: 25,
      });
    });

    await deleteChip(user, 'Bus: Alpha Green');
    expect(screen.queryByText('Bus: Alpha Green')).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenLastCalledWith({
        types: ['Veteran', 'Guardian'],
        text: 'smith',
        limit: 25,
      });
    });
  });

  test('does not post more than 200 characters and shows helper copy', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.paste('b'.repeat(201));

    expect(searchBox()).toHaveValue('b'.repeat(201));
    expect(screen.getByText(/200 characters/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();

    await user.keyboard('{Enter}');
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('does not post more than 25 conditions and shows helper copy', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.paste(Array.from({ length: 26 }, (_, index) => `flight:F${index}`).join(' '));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/25 filter conditions/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('does not post more than 4 words and shows helper copy', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'one two three four five');

    expect(searchBox()).toHaveValue('one two three four five');
    expect(screen.getByText(/4 words/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();

    await user.type(searchBox(), '{Enter}');
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('Add filter opens with the field list expanded and its search box focused', async () => {
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Add filter' }));

    const list = await screen.findByRole('listbox');
    const fieldSearch = within(list).getByRole('textbox', { name: 'Search fields' });
    await waitFor(() => expect(fieldSearch).toHaveFocus());
    expect(within(list).getByRole('option', { name: 'Bus' })).toBeInTheDocument();
    expect(within(list).getByRole('option', { name: 'Training' })).toBeInTheDocument();

    await user.keyboard('bus');

    expect(screen.getByRole('option', { name: 'Bus' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Training' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'City' })).not.toBeInTheDocument();
  });

  test('the field list focuses its search box when it opens', async () => {
    render(<HomeSearch />);

    await openAddFilter(user);

    const fieldSearch = await within(await screen.findByRole('listbox')).findByRole('textbox', {
      name: 'Search fields',
    });
    await waitFor(() => expect(fieldSearch).toHaveFocus());
  });

  test('the field list search matches headings and fields and clears back to the full list', async () => {
    render(<HomeSearch />);

    await openAddFilter(user);
    const fieldSearch = await within(await screen.findByRole('listbox')).findByRole('textbox', {
      name: 'Search fields',
    });

    await user.type(fieldSearch, 'bus');
    expect(screen.getByRole('option', { name: 'Bus' })).toBeInTheDocument();
    expect(screen.getByText('Flight')).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Training' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'City' })).not.toBeInTheDocument();
    expect(screen.queryByText('Address')).not.toBeInTheDocument();

    await user.clear(fieldSearch);
    await user.type(fieldSearch, 'flight');
    expect(screen.getByRole('option', { name: 'Books ordered' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Bus' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'City' })).not.toBeInTheDocument();

    await user.clear(fieldSearch);
    await user.type(fieldSearch, 'ADDRESS');
    expect(screen.getByRole('option', { name: 'City' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Phone day' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Bus' })).not.toBeInTheDocument();

    await user.clear(fieldSearch);
    expect(screen.getByRole('option', { name: 'Training' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'City' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Veteran type' })).toBeInTheDocument();
    expect(screen.getByText('Address')).toBeInTheDocument();
  });

  test('Add filter lists fields by catalog group', async () => {
    render(<HomeSearch />);

    await openAddFilter(user);

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(screen.getByText('Address')).toBeInTheDocument();
    expect(screen.getByText('Flight')).toBeInTheDocument();
    expect(screen.getByText('Veteran')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Bus' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Training' })).toBeInTheDocument();
    expect(api.getSearchCatalog).toHaveBeenCalledTimes(1);
  });

  test('Add filter hides fields that do not apply to the selected record type', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'vet ');
    await openAddFilter(user);

    expect(await screen.findByRole('option', { name: 'Veteran type' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Bus' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Training' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Books ordered' })).not.toBeInTheDocument();
  });

  test('Add filter limits operators to the field and posts an enum label', async () => {
    render(<HomeSearch />);

    await openAddFilter(user);
    await pickOption(user, 'Field', 'Bus');
    await user.click(
      within(screen.getByRole('dialog', { name: 'Add filter' })).getByRole('combobox', { name: 'Operator' })
    );

    const operatorNames = (await screen.findAllByRole('option')).map((option) => option.textContent.trim());
    expect(operatorNames).toEqual(catalogField('flight.bus').operators);

    await user.click(screen.getByRole('option', { name: 'is' }));
    await pickOption(user, 'Value', 'Alpha Green');
    await user.click(within(screen.getByRole('dialog', { name: 'Add filter' })).getByRole('button', { name: 'Add' }));

    expect(screen.queryByRole('dialog', { name: 'Add filter' })).not.toBeInTheDocument();
    expect(chipByLabel('Bus: Alpha Green')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Green' }],
        limit: 25,
      });
    });
  });

  test('between shows two inputs and posts a numeric pair', async () => {
    render(<HomeSearch />);

    const dialog = await openAddFilter(user);
    await pickOption(user, 'Field', 'Books ordered');
    await pickOption(user, 'Operator', 'between');

    const minimum = within(dialog).getByLabelText('Minimum');
    const maximum = within(dialog).getByLabelText('Maximum');
    await user.type(minimum, '1');
    await user.type(maximum, '4');
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));

    const chip = chipByLabel(/Books ordered/);
    expect(chip).toHaveTextContent('1');
    expect(chip).toHaveTextContent('4');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.booksOrdered', op: 'between', value: [1, 4] }],
        limit: 25,
      });
    });
  });

  test('is_empty hides the value input and posts no value', async () => {
    render(<HomeSearch />);

    const dialog = await openAddFilter(user);
    await pickOption(user, 'Field', 'Flight ID');
    await pickOption(user, 'Operator', 'is_empty');

    expect(within(dialog).queryByLabelText('Value')).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Minimum')).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('combobox', { name: 'Value' })).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Add' }));

    const chip = chipByLabel(/Flight ID/);
    expect(chip).toHaveTextContent(/empty/i);

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.id', op: 'is_empty' }],
        limit: 25,
      });
    });
  });

  test('groups result links, shows the returned bus label, and hides paging on the last page', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const veterans = await screen.findByRole('heading', { name: 'Veterans' });
    const guardians = screen.getByRole('heading', { name: 'Guardians' });
    expect(veterans.compareDocumentPosition(guardians) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      paths.main.veterans.details('vet-100'),
      paths.main.guardians.details('gdn-200'),
    ]);
    expect(screen.getByRole('link', { name: /Alex Example/ })).toBe(links[0]);
    expect(screen.getByRole('link', { name: /Blair Example/ })).toBe(links[1]);
    expect(screen.getByText('Alpha Green')).toBeInTheDocument();
    expect(screen.getByText('Bravo Gold')).toBeInTheDocument();
    expect(screen.queryByText('Alpha4')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous' })).not.toBeInTheDocument();
  });

  test('shows each result row flight id and flight status next to the name and bus', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const veteran = await screen.findByRole('link', { name: /Alex Example/ });
    expect(within(veteran).getByText('Nov-2026')).toBeInTheDocument();
    expect(within(veteran).getByText('Active')).toBeInTheDocument();
    expect(within(veteran).getByText('Alpha Green')).toBeInTheDocument();

    const guardian = screen.getByRole('link', { name: /Blair Example/ });
    expect(within(guardian).getByText('Nov-2026')).toBeInTheDocument();
    expect(within(guardian).getByText('Active')).toBeInTheDocument();
    expect(within(guardian).getByText('Bravo Gold')).toBeInTheDocument();
  });

  test('shows a dash for a result row with no flight id and no flight status', async () => {
    const row = {
      ...structuredResultsFixture().rows[0],
      flight: '-',
      status: '-',
      bus: '',
    };
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [row], bookmark: null }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const veteran = await screen.findByRole('link', { name: /Alex Example/ });
    expect(within(veteran).getAllByText('-')).toHaveLength(2);
    expect(within(veteran).queryByText('Alpha Green')).not.toBeInTheDocument();
  });

  test('shows an empty state whose clear action resets the box', async () => {
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [], bookmark: null }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(searchBox()).toHaveValue('');
  });

  test('shows a loading indicator while the search is in flight', async () => {
    let resolveSearch;
    api.postStructuredSearch.mockReturnValue(
      new Promise((resolve) => {
        resolveSearch = resolve;
      })
    );
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('progressbar')).toBeInTheDocument();

    resolveSearch(structuredResultsFixture());
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  test('shows an error state that does not include the raw backend message', async () => {
    const backend = 'CouchDB session exploded at 10.1.2.3';
    api.postStructuredSearch.mockRejectedValue(new Error(backend));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent.trim().length).toBeGreaterThan(0);
    expect(alert).not.toHaveTextContent(backend);
    expect(alert).not.toHaveTextContent('CouchDB');
    expect(screen.queryByText(/needs update/i)).not.toBeInTheDocument();
  });

  test('moves focus across result links with arrow keys and Enter opens the focused link', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith{Enter}');
    const veteran = await screen.findByRole('link', { name: /Alex Example/ });
    const guardian = screen.getByRole('link', { name: /Blair Example/ });

    veteran.focus();
    await user.keyboard('{ArrowDown}');
    expect(guardian).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(guardian).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(veteran).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(veteran).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(mockPush).toHaveBeenCalledWith(paths.main.veterans.details('vet-100'));
  });

  test('a finished search is stored as the last search and does not listen for popstate', async () => {
    const addEventListener = jest.spyOn(window, 'addEventListener');
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'vet smith status:Active ');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('Status: Active')).toBeInTheDocument();
    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');

    await waitFor(() => {
      expect(readLastHomeSearch()?.request?.text).toBe('smith');
    });
    const saved = readLastHomeSearch();
    expect(saved.text).toBe('smith');
    expect(saved.types).toEqual(['Veteran']);
    expect(saved.conditions).toEqual([{ field: 'flight.status', op: 'is', value: 'Active' }]);
    expect(saved.index).toBe(0);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(localStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(addEventListener.mock.calls.filter((call) => call[0] === 'popstate')).toEqual([]);
    addEventListener.mockRestore();
  });

  test('returning to home restores the last search and its page from storage', async () => {
    const alex = structuredResultsFixture().rows[0];
    const blair = structuredResultsFixture().rows[1];
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: 'bookmark-page-2' }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [blair], bookmark: 'bookmark-page-3' }));
    const historyBack = jest.spyOn(window.history, 'back').mockImplementation(() => {});
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'vet smith status:Active ');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('link', { name: /Blair Example/ })).toBeInTheDocument();
    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(chipByLabel('Status: Active')).toBeInTheDocument();

    await waitFor(() => {
      expect(readLastHomeSearch()?.index).toBe(1);
    });
    view.unmount();

    // Veteran and guardian Cancel call history.back(). The search card does not
    // listen for that click or for popstate; the last search is in sessionStorage.
    expect(historyBack).not.toHaveBeenCalled();
    api.postStructuredSearch.mockClear();

    render(<HomeSearch />);

    expect(await screen.findByRole('link', { name: /Blair Example/ })).toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');
    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(chipByLabel('Status: Active')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
    historyBack.mockRestore();
  });

  const RESULTS_CACHE_KEY = HOME_SEARCH_RESULTS_CACHE_KEY;

  function storedResultsPage() {
    const raw = sessionStorage.getItem(RESULTS_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  test('a cached page for the same search renders with no search request', async () => {
    const alex = structuredResultsFixture().rows[0];
    const blair = structuredResultsFixture().rows[1];
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: 'bookmark-page-2' }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [blair], bookmark: 'bookmark-page-3' }));
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'vet smith status:Active ');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('link', { name: /Blair Example/ })).toBeInTheDocument();

    await waitFor(() => {
      expect(readLastHomeSearch()?.index).toBe(1);
    });
    const stored = storedResultsPage();
    expect(stored.key).toBe(serializeHomeSearch(readLastHomeSearch()));
    expect(stored.rows).toEqual([blair]);
    expect(stored.index).toBe(1);
    expect(localStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();

    view.unmount();
    api.postStructuredSearch.mockClear();
    render(<HomeSearch />);

    expect(await screen.findByRole('link', { name: /Blair Example/ })).toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');
    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(chipByLabel('Status: Active')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
    expect(localStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
  });

  test('a different cache key restores the controls and does not search', async () => {
    const alex = structuredResultsFixture().rows[0];
    const blair = structuredResultsFixture().rows[1];
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: null }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [blair], bookmark: null }));
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(readLastHomeSearch()?.request?.text).toBe('smith');
    });
    const stored = storedResultsPage();
    stored.key = 'a-different-query';
    sessionStorage.setItem(RESULTS_CACHE_KEY, JSON.stringify(stored));
    view.unmount();

    api.postStructuredSearch.mockClear();
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [blair], bookmark: null }));
    render(<HomeSearch />);

    await waitFor(() => {
      expect(searchBox()).toHaveValue('smith');
    });
    expect(screen.queryByRole('link', { name: /Alex Example/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Blair Example/ })).not.toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('a missing results cache restores the controls and does not search', async () => {
    const alex = structuredResultsFixture().rows[0];
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [alex], bookmark: null }));
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(storedResultsPage()?.key).toBe(serializeHomeSearch(readLastHomeSearch()));
    });
    sessionStorage.removeItem(RESULTS_CACHE_KEY);
    view.unmount();

    api.postStructuredSearch.mockClear();
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [alex], bookmark: null }));
    render(<HomeSearch />);

    await waitFor(() => {
      expect(searchBox()).toHaveValue('smith');
    });
    expect(screen.queryByRole('link', { name: /Alex Example/ })).not.toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('corrupt results cache restores the controls and does not search', async () => {
    const alex = structuredResultsFixture().rows[0];
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [alex], bookmark: null }));
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(readLastHomeSearch()?.text).toBe('smith');
    });
    sessionStorage.setItem(RESULTS_CACHE_KEY, '{not-json');
    view.unmount();

    api.postStructuredSearch.mockClear();
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [alex], bookmark: null }));
    render(<HomeSearch />);

    await waitFor(() => {
      expect(searchBox()).toHaveValue('smith');
    });
    expect(screen.queryByRole('link', { name: /Alex Example/ })).not.toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('a new search overwrites the single cached page', async () => {
    const alex = structuredResultsFixture().rows[0];
    const blair = structuredResultsFixture().rows[1];
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: null }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [blair], bookmark: null }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(storedResultsPage()?.rows?.[0]?.name).toBe('Alex Example');
    });
    const firstKey = storedResultsPage().key;

    await user.clear(searchBox());
    await user.type(searchBox(), 'jones');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Blair Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(storedResultsPage()?.rows?.[0]?.name).toBe('Blair Example');
    });

    const stored = storedResultsPage();
    expect(stored.key).toBe(serializeHomeSearch(readLastHomeSearch()));
    expect(stored.key).not.toBe(firstKey);
    expect(stored.rows).toEqual([blair]);
    expect(Object.keys(stored)).toEqual(['key', 'rows', 'trail', 'index', 'responseBookmark']);
    expect(sessionStorage.length).toBe(2);
    expect(localStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
    expect(localStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
  });

  test('Clear filters removes the cached page', async () => {
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [], bookmark: null }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
    await waitFor(() => {
      expect(storedResultsPage()?.key).toBe(serializeHomeSearch(readLastHomeSearch()));
    });

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => {
      expect(sessionStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
    });
  });

  test('a sessionStorage read failure still shows a search the user starts', async () => {
    const alex = structuredResultsFixture().rows[0];
    const originalGetItem = Storage.prototype.getItem;
    const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(function getItem(key) {
      if (key === RESULTS_CACHE_KEY) {
        throw new Error('sessionStorage unavailable');
      }
      return originalGetItem.call(this, key);
    });
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [alex], bookmark: null }));
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(readLastHomeSearch()?.text).toBe('smith');
    });
    view.unmount();
    getItem.mockRestore();

    sessionStorage.setItem(RESULTS_CACHE_KEY, '{');
    const originalGet = Storage.prototype.getItem;
    const failingGet = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(function getItem(key) {
      if (key === RESULTS_CACHE_KEY) {
        throw new Error('sessionStorage unavailable');
      }
      return originalGet.call(this, key);
    });
    api.postStructuredSearch.mockClear();
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [alex], bookmark: null }));
    render(<HomeSearch />);

    await waitFor(() => {
      expect(searchBox()).toHaveValue('smith');
    });
    expect(screen.queryByRole('link', { name: /Alex Example/ })).not.toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
    failingGet.mockRestore();
  });

  test('a sessionStorage write failure still shows the results', async () => {
    const alex = structuredResultsFixture().rows[0];
    const originalSetItem = Storage.prototype.setItem;
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function setItem(key, value) {
      if (key === RESULTS_CACHE_KEY) {
        throw new Error('quota');
      }
      return originalSetItem.call(this, key, value);
    });
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ rows: [alex], bookmark: null }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(sessionStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
    setItem.mockRestore();
  });

  test('pages forward and back with an in-memory bookmark stack', async () => {
    const alex = structuredResultsFixture().rows[0];
    const blair = structuredResultsFixture().rows[1];
    const casey = { ...alex, id: 'vet-300', name: 'Casey Example', pairing: '', pairingId: '' };
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: 'bookmark-page-2' }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [blair], bookmark: 'bookmark-page-3' }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [casey], bookmark: null }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [blair], bookmark: 'bookmark-page-3' }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('link', { name: /Blair Example/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('link', { name: /Casey Example/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous' }));

    await screen.findByRole('link', { name: /Blair Example/ });
    expect(api.postStructuredSearch.mock.calls.map((call) => call[0])).toEqual([
      { types: ['Veteran', 'Guardian'], text: 'smith', limit: 25 },
      { types: ['Veteran', 'Guardian'], text: 'smith', limit: 25, bookmark: 'bookmark-page-2' },
      { types: ['Veteran', 'Guardian'], text: 'smith', limit: 25, bookmark: 'bookmark-page-3' },
      { types: ['Veteran', 'Guardian'], text: 'smith', limit: 25, bookmark: 'bookmark-page-2' },
    ]);
  });

  test('an empty next page keeps Previous and a new search clears the stack', async () => {
    const alex = structuredResultsFixture().rows[0];
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: 'bookmark-empty-page' }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [], bookmark: null }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: null }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('link', { name: /Alex Example/ });
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Alex Example/ })).not.toBeInTheDocument();

    await user.clear(searchBox());
    await user.type(searchBox(), 'blair');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await screen.findByRole('link', { name: /Alex Example/ });
    expect(screen.queryByRole('button', { name: 'Previous' })).not.toBeInTheDocument();
    expect(api.postStructuredSearch).toHaveBeenLastCalledWith({
        types: ['Veteran', 'Guardian'],
        text: 'blair',
        limit: 25,
      });
  });

  test('Show query saves the selector and limit and opens the ad-hoc tool', async () => {
    const selector = { name: { $regex: '(?i)smith' } };
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture({ selector, bookmark: null }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('link', { name: /Alex Example/ });
    await user.click(screen.getByRole('button', { name: 'Show query' }));

    expect(saveLastQuery).toHaveBeenCalledWith({ selector, limit: 25 });
    expect(mockPush).toHaveBeenCalledWith(paths.main.tools.query);
  });

  test('hides Show query when the ad-hoc query flag is off', async () => {
    process.env.NEXT_PUBLIC_FEATURE_ADHOC_QUERY = 'false';
    render(<HomeSearch />);

    expect(screen.getByRole('search')).toBeInTheDocument();
    await user.click(searchBox());
    await user.type(searchBox(), 'smith{Enter}');
    await screen.findByRole('link', { name: /Alex Example/ });

    expect(screen.queryByRole('button', { name: 'Show query' })).not.toBeInTheDocument();
    expect(saveLastQuery).not.toHaveBeenCalled();
  });

  test('requires a name before saving and stores the query without result rows', async () => {
    const results = structuredResultsFixture({ selector: { name: { $regex: '(?i)smith' } } });
    api.postStructuredSearch.mockResolvedValue(results);
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('link', { name: /Alex Example/ });
    await user.click(screen.getByRole('button', { name: 'Save Search' }));

    const dialog = screen.getByRole('dialog', { name: 'Save Search' });
    const saveButton = within(dialog).getByRole('button', { name: 'Save' });
    expect(saveButton).toBeDisabled();

    const name = within(dialog).getByRole('textbox', { name: 'Name' });
    await user.type(name, '   ');
    expect(saveButton).toBeDisabled();
    await user.clear(name);
    await user.type(name, 'Sample search');
    expect(saveButton).toBeEnabled();
    await user.click(saveButton);

    expect(screen.queryByRole('dialog', { name: 'Save Search' })).not.toBeInTheDocument();
    const saved = getSavedSearches();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      name: 'Sample search',
      text: 'smith',
      query: { types: ['Veteran', 'Guardian'], text: 'smith', limit: 25 },
      selector: results.selector,
      catalogVersion: results.catalogVersion,
    });
    expect(saved[0].rows).toBeUndefined();
    expect(saved[0].savedAt).toEqual(expect.any(String));
  });

  test('load restores stored chips and re-run posts the stored query', async () => {
    writeStored([
      {
        name: 'Stored example',
        text: 'bus:Purple',
        query: {
          types: ['Veteran'],
          text: 'stored-token',
          conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
          limit: 25,
        },
        selector: { stored: true },
        catalogVersion: 'fixture-catalog-version',
      },
    ]);
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(dialog).getByRole('button', { name: namePattern('Stored example') }));

    expect(searchBox()).toHaveValue('bus:Purple');
    expect(chipByLabel('Status: Active')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran'],
        text: 'stored-token',
        conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
        limit: 25,
      });
    });
  });

  test('delete asks for confirmation and removes the saved search only when confirmed', async () => {
    writeStored([
      {
        name: 'Stored example',
        text: 'smith',
        query: { text: 'smith', limit: 25 },
      },
    ]);
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    const row = within(dialog)
      .getByRole('button', { name: namePattern('Stored example') })
      .closest('li');

    window.confirm.mockReturnValueOnce(false);
    await user.click(within(row).getByRole('button', { name: /delete/i }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Stored example'));
    expect(within(dialog).getByRole('button', { name: namePattern('Stored example') })).toBeInTheDocument();

    window.confirm.mockReturnValueOnce(true);
    await user.click(within(row).getByRole('button', { name: /delete/i }));
    expect(within(dialog).queryByRole('button', { name: namePattern('Stored example') })).not.toBeInTheDocument();
    expect(getSavedSearches().map((search) => search.name)).not.toContain('Stored example');
  });

  test('a saved search whose field was removed shows needs update and does not search', async () => {
    writeStored([
      {
        name: 'Broken search',
        text: '',
        query: {
          types: ['Veteran'],
          conditions: [{ field: 'flight.does_not_exist', op: 'is', value: 'Active' }],
          limit: 25,
        },
      },
    ]);
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(dialog).getByRole('button', { name: namePattern('Broken search') }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/needs update/i)).toBeInTheDocument();
    expect(screen.getByText(/flight\.does_not_exist/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('a 400 from a saved run shows needs update without the raw backend text', async () => {
    writeStored([
      {
        name: SEEDED_SEARCHES[0].name,
        text: '',
        query: SEEDED_SEARCHES[0].query,
      },
    ]);
    const backend = new Error('index missing on shard 9');
    backend.status = 400;
    api.postStructuredSearch.mockRejectedValue(backend);
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(dialog).getByRole('button', { name: namePattern(SEEDED_SEARCHES[0].name) }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/needs update/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('shard 9');
    expect(api.postStructuredSearch).toHaveBeenCalled();
  });

  test('seeds four example searches once and runs the stored body', async () => {
    const view = render(<HomeSearch />);

    expect(localStorage.getItem('sshf-saved-home-searches')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    for (const seed of SEEDED_SEARCHES) {
      expect(within(dialog).getByRole('button', { name: namePattern(seed.name) })).toBeInTheDocument();
    }
    expect(localStorage.getItem('sshf-home-searches-seeded')).toBe('1');

    await user.click(within(dialog).getByRole('button', { name: namePattern(SEEDED_SEARCHES[0].name) }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(api.postStructuredSearch).toHaveBeenCalledWith(SEEDED_SEARCHES[0].query));
    expect(api.getSearchCatalog.mock.invocationCallOrder[0]).toBeLessThan(
      api.postStructuredSearch.mock.invocationCallOrder[0]
    );

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const reload = await screen.findByRole('dialog', { name: 'Load Search' });
    const row = within(reload)
      .getByRole('button', { name: namePattern(SEEDED_SEARCHES[0].name) })
      .closest('li');
    await user.click(within(row).getByRole('button', { name: /delete/i }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining(SEEDED_SEARCHES[0].name));

    view.unmount();
    render(<HomeSearch />);
    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const after = await screen.findByRole('dialog', { name: 'Load Search' });
    expect(within(after).queryByRole('button', { name: namePattern(SEEDED_SEARCHES[0].name) })).not.toBeInTheDocument();
    for (const seed of SEEDED_SEARCHES.slice(1)) {
      expect(within(after).getByRole('button', { name: namePattern(seed.name) })).toBeInTheDocument();
    }
  });

  test('Clear search is always visible and clears the controls, last search, and cached page', async () => {
    render(<HomeSearch />);

    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();

    await user.click(searchBox());
    await user.type(searchBox(), 'vet smith status:Active ');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toEqual(expect.any(String));
      expect(sessionStorage.getItem(RESULTS_CACHE_KEY)).toEqual(expect.any(String));
    });

    await user.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(searchBox()).toHaveValue('');
    expect(screen.queryByText('Veteran')).not.toBeInTheDocument();
    expect(screen.queryByText('Status: Active')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Alex Example/ })).not.toBeInTheDocument();
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(sessionStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
  });

  test('typing does not store the last search or replace the URL', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');

    expect(searchBox()).toHaveValue('smith');
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(sessionStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('Enter stores the last search and does not write the URL', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith{Enter}');

    await waitFor(() => {
      expect(readLastHomeSearch()).toMatchObject({ text: 'smith', index: 0 });
    });
    expect(readLastHomeSearch()?.request).toEqual({
      types: ['Veteran', 'Guardian'],
      text: 'smith',
      limit: 25,
    });
    expect(mockReplace).not.toHaveBeenCalled();
    expect(localStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(localStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
  });

  test('a q param on the home URL is ignored', async () => {
    mockSearchParams.get.mockImplementation((key) => (key === 'q' ? '{"text":"smith"}' : null));
    render(<HomeSearch />);

    expect(searchBox()).toHaveValue('');
    await waitFor(() => {
      expect(api.postStructuredSearch).not.toHaveBeenCalled();
    });
    expect(mockReplace).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
  });

  test('editing the box after a search does not replace the stored last search', async () => {
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    await waitFor(() => {
      expect(readLastHomeSearch()?.text).toBe('smith');
    });

    await user.type(searchBox(), ' extra');

    expect(searchBox()).toHaveValue('smith extra');
    expect(readLastHomeSearch()?.text).toBe('smith');
    expect(mockReplace).not.toHaveBeenCalled();

    view.unmount();
    api.postStructuredSearch.mockClear();
    render(<HomeSearch />);

    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('a stored last search fills the controls and does not search until Search', async () => {
    writeLastHomeSearch({
      text: 'smith',
      types: ['Veteran'],
      conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
      request: {
        types: ['Veteran'],
        text: 'smith',
        conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
        limit: 25,
      },
      trail: [undefined],
      index: 0,
    });

    render(<HomeSearch />);

    expect(await screen.findByText('Status: Active')).toBeInTheDocument();
    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(searchBox()).toHaveValue('smith');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('Clear search leaves saved searches in place', async () => {
    writeStored([
      {
        name: 'Stored example',
        text: 'smith',
        query: { text: 'smith', limit: 25 },
      },
    ]);
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('link', { name: /Alex Example/ });
    await user.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(searchBox()).toHaveValue('');
    expect(getSavedSearches().map((search) => search.name)).toContain('Stored example');
    expect(localStorage.getItem('sshf-saved-home-searches')).toEqual(expect.any(String));
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
  });

  test('saving and reloading a bus color search runs without needs update', async () => {
    render(<HomeSearch />);

    await openAddFilter(user);
    await pickOption(user, 'Field', 'Bus');
    await pickOption(user, 'Operator', 'is');
    await pickOption(user, 'Value', 'Alpha Green');
    await user.click(within(screen.getByRole('dialog', { name: 'Add filter' })).getByRole('button', { name: 'Add' }));

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('link', { name: /Alex Example/ });

    await user.click(screen.getByRole('button', { name: 'Save Search' }));
    const saveDialog = screen.getByRole('dialog', { name: 'Save Search' });
    await user.type(within(saveDialog).getByRole('textbox', { name: 'Name' }), 'Green bus');
    await user.click(within(saveDialog).getByRole('button', { name: 'Save' }));

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    api.postStructuredSearch.mockClear();

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const loadDialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(loadDialog).getByRole('button', { name: namePattern('Green bus') }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Green' }],
        limit: 25,
      });
    });
    expect(screen.queryByText(/needs update/i)).not.toBeInTheDocument();
  });

  test('Add filter disables Add until a valid value is entered for number, date, between, and enum', async () => {
    render(<HomeSearch />);

    const dialog = await openAddFilter(user);
    const addButton = () => within(dialog).getByRole('button', { name: 'Add', hidden: true });
    expect(addButton()).toBeDisabled();

    await pickOption(user, 'Field', 'Books ordered');
    await pickOption(user, 'Operator', 'equals');
    expect(addButton()).toBeDisabled();

    const valueInput = within(dialog).getByLabelText('Value');
    await user.type(valueInput, 'abc');
    expect(addButton()).toBeDisabled();
    await user.clear(valueInput);
    await user.type(valueInput, '2');
    expect(addButton()).toBeEnabled();

    await pickOption(user, 'Operator', 'between');
    expect(addButton()).toBeDisabled();
    await user.type(within(dialog).getByLabelText('Minimum'), '1');
    expect(addButton()).toBeDisabled();
    await user.type(within(dialog).getByLabelText('Maximum'), 'nope');
    expect(addButton()).toBeDisabled();
    await user.clear(within(dialog).getByLabelText('Maximum'));
    await user.type(within(dialog).getByLabelText('Maximum'), '4');
    expect(addButton()).toBeEnabled();

    await pickOption(user, 'Field', 'Application date');
    await pickOption(user, 'Operator', 'equals');
    expect(addButton()).toBeDisabled();
    const dateInput = within(dialog).getByLabelText('Value');
    await user.type(dateInput, '11/02/2026');
    expect(addButton()).toBeDisabled();
    await user.clear(dateInput);
    await user.type(dateInput, '2026-11-02');
    expect(addButton()).toBeEnabled();

    await pickOption(user, 'Field', 'Bus');
    await pickOption(user, 'Operator', 'is');
    expect(addButton()).toBeDisabled();
    await pickOption(user, 'Value', 'Alpha Green');
    expect(addButton()).toBeEnabled();
  });

  test('Add filter uses a True/False select for boolean fields and posts a JSON boolean', async () => {
    render(<HomeSearch />);

    const dialog = await openAddFilter(user);
    await pickOption(user, 'Field', 'Waiver');
    await pickOption(user, 'Operator', 'is');

    expect(within(dialog).getByRole('button', { name: 'Add' })).toBeDisabled();
    await pickOption(user, 'Value', 'True');
    expect(within(dialog).getByRole('button', { name: 'Add' })).toBeEnabled();
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'flight.waiver', op: 'is', value: true }],
        limit: 25,
      });
    });
  });

  test('Add filter hides Guardian-only Status options when Veteran is selected', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'vet ');
    const dialog = await openAddFilter(user);
    await pickOption(user, 'Field', 'Status');
    await pickOption(user, 'Operator', 'is');

    await user.click(within(dialog).getByRole('combobox', { name: 'Value' }));
    expect(await screen.findByRole('option', { name: 'Active' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Copied' })).not.toBeInTheDocument();
  });

  test('Add filter allows multi-select on Veteran type and posts an array', async () => {
    render(<HomeSearch />);

    const dialog = await openAddFilter(user);
    await pickOption(user, 'Field', 'Veteran type');
    await pickOption(user, 'Operator', 'is');

    await user.click(within(dialog).getByRole('combobox', { name: 'Value' }));
    await user.click(await screen.findByRole('option', { name: 'WWII' }));
    await user.click(screen.getByRole('option', { name: 'Korea' }));
    await user.keyboard('{Escape}');
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        conditions: [{ field: 'vet_type', op: 'is', value: ['WWII', 'Korea'] }],
        limit: 25,
      });
    });
  });

  test('Edit on a needs-update saved search lets the user remove the broken condition and re-run', async () => {
    writeStored([
      {
        name: 'Stale search',
        text: '',
        query: {
          types: ['Veteran'],
          conditions: [
            { field: 'flight.does_not_exist', op: 'is', value: 'Old' },
            { field: 'flight.status', op: 'is', value: 'Active' },
          ],
          limit: 25,
        },
      },
    ]);
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(dialog).getByRole('button', { name: namePattern('Stale search') }));
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/needs update/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    expect(screen.queryByText(/needs update/i)).not.toBeInTheDocument();
    expect(chipByLabel('flight.does_not_exist: Old')).toBeInTheDocument();
    expect(chipByLabel('Status: Active')).toBeInTheDocument();

    await deleteChip(user, 'flight.does_not_exist: Old');
    expect(screen.queryByText('flight.does_not_exist: Old')).not.toBeInTheDocument();
    expect(chipByLabel('Status: Active')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran'],
        conditions: [{ field: 'flight.status', op: 'is', value: 'Active' }],
        limit: 25,
      });
    });
  });

  test('deleting a visible chip when an unknown condition precedes it removes the clicked chip', async () => {
    writeStored([
      {
        name: 'Mixed search',
        text: '',
        query: {
          types: ['Veteran'],
          conditions: [
            { field: 'flight.does_not_exist', op: 'is', value: 'Old' },
            { field: 'flight.status', op: 'is', value: 'Active' },
          ],
          limit: 25,
        },
      },
    ]);
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(dialog).getByRole('button', { name: namePattern('Mixed search') }));

    await deleteChip(user, 'Status: Active');
    expect(screen.queryByText('Status: Active')).not.toBeInTheDocument();
  });

  test('deleting one type chip when both Veteran and Guardian are shown keeps the other', async () => {
    writeStored([
      {
        name: 'Both types',
        text: 'smith',
        query: {
          types: ['Veteran', 'Guardian'],
          text: 'smith',
          limit: 25,
        },
      },
    ]);
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(dialog).getByRole('button', { name: namePattern('Both types') }));

    expect(chipByLabel('Veteran')).toBeInTheDocument();
    expect(chipByLabel('Guardian')).toBeInTheDocument();

    await deleteChip(user, 'Guardian');
    expect(screen.queryByText('Guardian')).not.toBeInTheDocument();
    expect(chipByLabel('Veteran')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran'],
        text: 'smith',
        limit: 25,
      });
    });
  });

  test('Add filter shows one safe error when the catalog cannot be loaded', async () => {
    api.getSearchCatalog.mockRejectedValue(new Error('Catalog 503 internal details'));
    render(<HomeSearch />);

    await user.click(screen.getByRole('button', { name: 'Add filter' }));

    const alerts = await screen.findAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent(/couldn't load search fields/i);
    expect(alerts[0]).not.toHaveTextContent('503');
    expect(screen.queryByRole('dialog', { name: 'Add filter' })).not.toBeInTheDocument();
  });

  test('a failed catalog fetch shows a safe error and recovers on retry', async () => {
    api.getSearchCatalog
      .mockRejectedValueOnce(new Error('Catalog 503 internal details'))
      .mockRejectedValueOnce(new Error('Catalog 503 internal details'))
      .mockRejectedValueOnce(new Error('Catalog 503 internal details'))
      .mockResolvedValueOnce(catalogFixture());
    render(<HomeSearch />);

    await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('503 internal details');
    expect(api.postStructuredSearch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith({
        types: ['Veteran', 'Guardian'],
        text: 'smith',
        limit: 25,
      });
    });
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    expect(api.getSearchCatalog).toHaveBeenCalledTimes(4);
  });

  test('shows accurate chip labels for is_not and multi-value seeded searches', async () => {
    render(<HomeSearch />);

    await openAddFilter(user);
    await pickOption(user, 'Field', 'Status');
    await pickOption(user, 'Operator', 'is_not');
    await pickOption(user, 'Value', 'Deceased');
    await user.click(within(screen.getByRole('dialog', { name: 'Add filter' })).getByRole('button', { name: 'Add' }));
    expect(chipByLabel('Status: is not Deceased')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Load Search' });
    await user.click(within(dialog).getByRole('button', { name: namePattern(SEEDED_SEARCHES[1].name) }));
    expect(chipByLabel('Veteran type: WWII, Korea')).toBeInTheDocument();
  });

  test('hides Show query when results are restored from cache without a selector', async () => {
    const alex = structuredResultsFixture().rows[0];
    api.postStructuredSearch.mockResolvedValueOnce(
      structuredResultsFixture({ rows: [alex], bookmark: null, selector: { name: 'alex' } })
    );
    const view = render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('button', { name: 'Show query' })).toBeInTheDocument();

    view.unmount();
    render(<HomeSearch />);

    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show query' })).not.toBeInTheDocument();
  });

  test('an in-flight search resolving after Clear search does not restore stale rows or sessionStorage', async () => {
    let resolveSearch;
    api.postStructuredSearch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSearch = resolve;
      })
    );
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(screen.getByRole('progressbar')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(sessionStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();

    resolveSearch(structuredResultsFixture());
    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    expect(screen.queryByRole('link', { name: /Alex Example/ })).not.toBeInTheDocument();
    expect(sessionStorage.getItem(HOME_SEARCH_LAST_KEY)).toBeNull();
    expect(sessionStorage.getItem(RESULTS_CACHE_KEY)).toBeNull();
  });

  test('a failed Next page request does not advance pagination state', async () => {
    const alex = structuredResultsFixture().rows[0];
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: 'bookmark-page-2' }))
      .mockRejectedValueOnce(new Error('temporary error'));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(readLastHomeSearch()?.index).toBe(0);
    expect(screen.queryByRole('button', { name: 'Previous' })).not.toBeInTheDocument();
  });

  test('editing the box without re-searching does not corrupt pagination cache or Save Search', async () => {
    const alex = structuredResultsFixture().rows[0];
    const blair = structuredResultsFixture().rows[1];
    const selector = { name: { $regex: '(?i)smith' } };
    api.postStructuredSearch
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [alex], bookmark: 'bookmark-page-2', selector }))
      .mockResolvedValueOnce(structuredResultsFixture({ rows: [blair], bookmark: null, selector }));
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();

    await user.clear(searchBox());
    await user.type(searchBox(), 'one two three four five');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('link', { name: /Blair Example/ })).toBeInTheDocument();

    expect(readLastHomeSearch()?.text).toBe('smith');

    await user.click(screen.getByRole('button', { name: 'Save Search' }));
    const saveDialog = screen.getByRole('dialog', { name: 'Save Search' });
    await user.type(within(saveDialog).getByRole('textbox', { name: 'Name' }), 'Executed smith');
    await user.click(within(saveDialog).getByRole('button', { name: 'Save' }));

    const saved = getSavedSearches().find((item) => item.name === 'Executed smith');
    expect(saved.text).toBe('smith');
    expect(saved.query).toEqual({ types: ['Veteran', 'Guardian'], text: 'smith', limit: 25 });
    expect(saved.selector).toEqual(selector);
  });

  test('modifier Enter on a focused result link does not hijack native open-in-new-tab', async () => {
    render(<HomeSearch />);

    await user.click(searchBox());
    await user.type(searchBox(), 'smith{Enter}');
    const veteran = await screen.findByRole('link', { name: /Alex Example/ });

    veteran.focus();
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(mockPush).not.toHaveBeenCalled();
  });

  test('provides accessible labels on search input, Load Search delete buttons, and empty field filter state', async () => {
    writeStored([
      {
        name: 'Stored example',
        text: 'smith',
        query: { types: ['Veteran', 'Guardian'], text: 'smith', limit: 25 },
      },
    ]);
    render(<HomeSearch />);

    expect(screen.getByRole('textbox', { name: /search veterans and guardians/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Load Search' }));
    const loadDialog = await screen.findByRole('dialog', { name: 'Load Search' });
    const deleteButton = within(loadDialog).getByRole('button', { name: 'Delete saved search' });
    expect(deleteButton).toHaveAccessibleDescription('Stored example');
    await user.click(within(loadDialog).getByRole('button', { name: 'Close' }));

    await openAddFilter(user);
    const fieldSearch = await within(await screen.findByRole('listbox')).findByRole('textbox', {
      name: 'Search fields',
    });
    await user.type(fieldSearch, 'zzzz-no-match');
    expect(screen.getByText('No matching fields')).toBeInTheDocument();
  });
});
