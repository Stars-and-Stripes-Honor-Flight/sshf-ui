import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import {
  catalogFixture,
  interpretResultFixture,
  structuredResultsFixture,
} from '@/test/home-search-fixtures';

import { api } from '@/lib/api';
import { clearFlights, setFlightsCache } from '@/lib/flights';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { ASK_AI_EXAMPLES } from '@/lib/home-search-interpret';
import { getSavedSearches } from '@/lib/home-search-storage';
import { HomeSearch } from '@/components/main/overview/home-search';
import { toast } from '@/components/core/toaster';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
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

function askSubmitButton() {
  return within(screen.getByRole('search')).getByRole('button', { name: /ask ai/i });
}

function modeGroup() {
  return screen.getByRole('group', { name: /search mode/i });
}

function modeButton(label) {
  return within(modeGroup()).getByRole('button', { name: label });
}

async function switchToAskMode(user) {
  await screen.findByRole('group', { name: /search mode/i });
  await user.click(modeButton('Ask AI'));
}

function chipByLabel(label) {
  const labelNode = screen.getByText(label);
  // eslint-disable-next-line testing-library/no-node-access
  const chip = labelNode.closest('.MuiChip-root');
  if (!chip) {
    throw new Error(`Expected "${label}" to be inside a chip`);
  }
  return chip;
}

async function deleteChip(user, label) {
  // eslint-disable-next-line testing-library/no-node-access
  const icon = chipByLabel(label).querySelector('.MuiChip-deleteIcon');
  if (!icon) {
    throw new Error(`Expected "${label}" chip to have a delete icon`);
  }
  await user.click(icon);
}

describe('HomeSearch Ask AI (#309)', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
    sessionStorage.clear();
    clearFlights({ notify: false });
    mockPush.mockClear();
    mockReplace.mockClear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    toast.error.mockClear();
    api.getSearchCatalog.mockReset();
    api.postStructuredSearch.mockReset();
    api.postInterpretSearch.mockReset();
    api.getSearchCatalog.mockResolvedValue(catalogFixture({ features: { interpret: true } }));
    api.postStructuredSearch.mockResolvedValue(structuredResultsFixture());
    api.postInterpretSearch.mockResolvedValue(interpretResultFixture());
  });

  describe('feature-flag gating', () => {
    test('renders Filter and Ask AI mode toggle on mount when features.interpret is true', async () => {
      render(<HomeSearch />);

      const group = await screen.findByRole('group', { name: /search mode/i });
      expect(within(group).getByRole('button', { name: 'Filter' })).toHaveAttribute('aria-pressed', 'true');
      expect(within(group).getByRole('button', { name: 'Ask AI' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('hides the mode toggle when features.interpret is false', async () => {
      api.getSearchCatalog.mockResolvedValue(catalogFixture({ features: { interpret: false } }));
      render(<HomeSearch />);

      await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('group', { name: /search mode/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Ask AI' })).not.toBeInTheDocument();
    });

    test('hides the mode toggle when features is missing', async () => {
      api.getSearchCatalog.mockResolvedValue(catalogFixture());
      render(<HomeSearch />);

      await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('group', { name: /search mode/i })).not.toBeInTheDocument();
    });

    test('hides the mode toggle and shows no alert if catalog fetch fails on mount', async () => {
      api.getSearchCatalog.mockRejectedValueOnce(new Error('Catalog unavailable'));
      render(<HomeSearch />);

      await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('group', { name: /search mode/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('Filter-mode plain-English nudge', () => {
    test('shows a 1-click nudge for 5+ plain-English words and immediately submits Ask AI on click', async () => {
      render(<HomeSearch />);
      await screen.findByRole('group', { name: /search mode/i });

      await user.click(searchBox());
      fireEvent.change(searchBox(), { target: { value: 'veterans from Sample City' } });
      expect(screen.queryByRole('button', { name: /try ask ai with this question/i })).not.toBeInTheDocument();

      fireEvent.change(searchBox(), { target: { value: 'veterans from Sample City without a flight' } });
      const nudge = await screen.findByRole('button', { name: /try ask ai with this question/i });
      await user.click(nudge);

      expect(modeButton('Ask AI')).toHaveAttribute('aria-pressed', 'true');
      await waitFor(() => {
        expect(api.postInterpretSearch).toHaveBeenCalledWith({
          question: 'veterans from Sample City without a flight',
        });
      });
    });

    test('does not show the nudge when key:value syntax is present or interpret is disabled', async () => {
      const view = render(<HomeSearch />);
      await screen.findByRole('group', { name: /search mode/i });

      await user.click(searchBox());
      fireEvent.change(searchBox(), { target: { value: 'vet status:Active from Sample City now' } });
      expect(screen.queryByRole('button', { name: /try ask ai with this question/i })).not.toBeInTheDocument();

      view.unmount();
      api.getSearchCatalog.mockResolvedValue(catalogFixture({ features: { interpret: false } }));
      render(<HomeSearch />);
      await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalledTimes(2));

      await user.click(searchBox());
      fireEvent.change(searchBox(), { target: { value: 'veterans from Sample City without a flight' } });
      expect(screen.queryByRole('button', { name: /try ask ai with this question/i })).not.toBeInTheDocument();
    });
  });

  describe('POST /search/interpret request and flights context', () => {
    test('passes cached flights sorted newest-first, projected to name and flight_date, and capped at 50', async () => {
      const cachedFlights = Array.from({ length: 55 }, (_, index) => {
        const day = String((index % 28) + 1).padStart(2, '0');
        const month = index < 28 ? '01' : '02';
        return {
          _id: `flight-${index + 1}`,
          name: `F${String(index + 1).padStart(2, '0')}`,
          flight_date: `2026-${month}-${day}`,
          capacity: 150,
          completed: false,
          veterans: 100,
        };
      });
      setFlightsCache(cachedFlights, { notify: false });
      expect(localStorage.getItem('flights-list')).toBeNull();

      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'veterans from Sample City on the latest flight' } });
      await user.click(askSubmitButton());

      await waitFor(() => expect(api.postInterpretSearch).toHaveBeenCalledTimes(1));
      const payload = api.postInterpretSearch.mock.calls[0][0];
      expect(payload.question).toBe('veterans from Sample City on the latest flight');
      expect(payload.flights).toHaveLength(50);
      expect(payload.flights[0]).toEqual({ name: 'F55', flight_date: '2026-02-27' });
      expect(payload.flights[49]).toEqual({ name: 'F06', flight_date: '2026-01-06' });
      for (const flight of payload.flights) {
        expect(Object.keys(flight).sort()).toEqual(['flight_date', 'name']);
      }
    });

    test('clicking an example prompt submits the question to postInterpretSearch', async () => {
      render(<HomeSearch />);
      await switchToAskMode(user);

      const examplePrompt = ASK_AI_EXAMPLES[0];
      const example = screen.getByRole('button', { name: examplePrompt });
      await user.click(example);

      await waitFor(() => {
        expect(api.postInterpretSearch).toHaveBeenCalledWith({
          question: examplePrompt,
        });
      });
    });
  });

  describe('chip conversion and hybrid 200 flow', () => {
    test('converts bus codes, enum arrays, is_empty, between, boolean, and text into chips and auto-runs on clean 200', async () => {
      api.postInterpretSearch.mockResolvedValueOnce(
        interpretResultFixture({
          structured: {
            types: ['Veteran'],
            text: 'smith',
            conditions: [
              { field: 'flight.bus', op: 'is', value: 'Alpha4' },
              { field: 'vet_type', op: 'is', value: ['WWII', 'Korea'] },
              { field: 'apparel.jacket_size', op: 'is_empty' },
              { field: 'flight.booksOrdered', op: 'between', value: [1, 4] },
              { field: 'flight.waiver', op: 'is', value: true },
            ],
          },
          explanation: 'Veterans matching smith on Alpha Green bus needing a jacket.',
          dropped: [],
        })
      );

      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'smith veterans on Alpha Green bus needing a jacket' } });
      await user.click(askSubmitButton());

      expect(
        await screen.findByText('Veterans matching smith on Alpha Green bus needing a jacket.')
      ).toBeInTheDocument();
      expect(chipByLabel('Veteran')).toBeInTheDocument();
      expect(chipByLabel('Bus: Alpha Green')).toBeInTheDocument();
      expect(screen.queryByText('Alpha4')).not.toBeInTheDocument();
      expect(chipByLabel('Veteran type: WWII, Korea')).toBeInTheDocument();
      expect(chipByLabel('Jacket size: is empty')).toBeInTheDocument();
      expect(chipByLabel(/Books ordered.*1.*4/)).toBeInTheDocument();
      expect(chipByLabel('Waiver: true')).toBeInTheDocument();
      expect(chipByLabel(/Text:\s*smith/i)).toBeInTheDocument();

      await waitFor(() => {
        expect(api.postStructuredSearch).toHaveBeenCalledWith({
          types: ['Veteran'],
          text: 'smith',
          conditions: [
            { field: 'flight.bus', op: 'is', value: 'Alpha4' },
            { field: 'vet_type', op: 'is', value: ['WWII', 'Korea'] },
            { field: 'apparel.jacket_size', op: 'is_empty' },
            { field: 'flight.booksOrdered', op: 'between', value: [1, 4] },
            { field: 'flight.waiver', op: 'is', value: true },
          ],
          limit: 25,
        });
      });
      expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();

      await deleteChip(user, /Text:\s*smith/i);
      await deleteChip(user, 'Bus: Alpha Green');

      api.postStructuredSearch.mockClear();
      await user.click(screen.getByRole('button', { name: /^Run( filters)?$/i }));

      await waitFor(() => {
        expect(api.postStructuredSearch).toHaveBeenCalledWith({
          types: ['Veteran'],
          conditions: [
            { field: 'vet_type', op: 'is', value: ['WWII', 'Korea'] },
            { field: 'apparel.jacket_size', op: 'is_empty' },
            { field: 'flight.booksOrdered', op: 'between', value: [1, 4] },
            { field: 'flight.waiver', op: 'is', value: true },
          ],
          limit: 25,
        });
      });
      expect(api.postInterpretSearch).toHaveBeenCalledTimes(1);
    });

    test('Edit question focuses the Ask AI input with the asked question intact', async () => {
      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'veterans from Sample City on F23' } });
      await user.click(askSubmitButton());

      const editBtn = await screen.findByRole('button', { name: /edit question/i });
      await user.click(editBtn);

      expect(searchBox()).toHaveFocus();
      expect(searchBox()).toHaveValue('veterans from Sample City on F23');
    });

    test('pauses and lists dropped clauses when dropped.length > 0 until user clicks Run with these filters', async () => {
      api.postInterpretSearch.mockResolvedValueOnce(
        interpretResultFixture({
          dropped: [
            { clause: 'tall', reason: 'No height field exists in catalog' },
            { clause: 'favorite color', reason: 'Unsupported attribute' },
          ],
        })
      );

      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'tall veterans from Sample City' } });
      await user.click(askSubmitButton());

      expect(await screen.findByText(/No height field exists in catalog/)).toBeInTheDocument();
      expect(screen.getByText(/Unsupported attribute/)).toBeInTheDocument();
      expect(chipByLabel('City: Sample City')).toBeInTheDocument();
      expect(api.postStructuredSearch).not.toHaveBeenCalled();

      await deleteChip(user, 'City: Sample City');

      await user.click(screen.getByRole('button', { name: /run with these filters/i }));

      await waitFor(() => {
        expect(api.postStructuredSearch).toHaveBeenCalledWith({
          types: ['Veteran'],
          conditions: [
            { field: 'flight.id', op: 'equals', value: 'F23' },
            { field: 'apparel.jacket_size', op: 'is_empty' },
          ],
          limit: 25,
        });
      });
    });
  });

  describe('inline error alerts and fallback', () => {
    test('400 SSN guard shows SSN warning alert, keeps input text, and does not toast', async () => {
      const error = new Error('Social Security numbers are not allowed in search questions.');
      error.status = 400;
      api.postInterpretSearch.mockRejectedValueOnce(error);

      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'find 123-45-6789' } });
      await user.click(askSubmitButton());

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(/social security|ssn/i);
      expect(searchBox()).toHaveValue('find 123-45-6789');
      expect(toast.error).not.toHaveBeenCalled();
    });

    test('400 generic validation error shows safe inline alert and preserves input', async () => {
      const error = new Error('Internal schema parser detail 991');
      error.status = 400;
      api.postInterpretSearch.mockRejectedValueOnce(error);

      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'bad question' } });
      await user.click(askSubmitButton());

      const alert = await screen.findByRole('alert');
      expect(alert).not.toHaveTextContent('991');
      expect(searchBox()).toHaveValue('bad question');
      expect(toast.error).not.toHaveBeenCalled();
    });

    test('422 shows dropped reasons inline, preserves input, and Switch to Filter switches modes', async () => {
      const error = new Error('Could not map question');
      error.status = 422;
      error.dropped = [{ clause: 'shoe size', reason: 'No matching field in catalog' }];
      api.postInterpretSearch.mockRejectedValueOnce(error);

      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'veterans with shoe size 10' } });
      await user.click(askSubmitButton());

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(/shoe size/i);
      expect(alert).toHaveTextContent(/No matching field in catalog/);
      expect(searchBox()).toHaveValue('veterans with shoe size 10');

      await user.click(within(alert).getByRole('button', { name: /switch to filter/i }));
      expect(modeButton('Filter')).toHaveAttribute('aria-pressed', 'true');
    });

    test.each([
      { status: 429, label: 'rate limit / budget cap' },
      { status: 502, label: 'bad gateway' },
      { status: 503, label: 'service unavailable' },
    ])('$status error shows inline notice with Switch to Filter and keeps input dismissible', async ({ status }) => {
      const error = new Error(`Backend ${status} details`);
      error.status = status;
      api.postInterpretSearch.mockRejectedValueOnce(error);

      render(<HomeSearch />);
      await switchToAskMode(user);

      fireEvent.change(searchBox(), { target: { value: 'veterans on F23' } });
      await user.click(askSubmitButton());

      const alert = await screen.findByRole('alert');
      expect(alert).toBeInTheDocument();
      expect(searchBox()).toHaveValue('veterans on F23');
      expect(within(alert).getByRole('button', { name: /switch to filter/i })).toBeInTheDocument();
      expect(toast.error).not.toHaveBeenCalled();

      await user.click(within(alert).getByRole('button', { name: /close/i }));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(searchBox()).toHaveValue('veterans on F23');
    });
  });

  describe('saved searches from Ask AI', () => {
    test('saves originalQuestion and re-runs via postStructuredSearch with zero AI calls', async () => {
      render(<HomeSearch />);
      await switchToAskMode(user);

      const question = 'veterans from Sample City on F23 who still need a jacket';
      fireEvent.change(searchBox(), { target: { value: question } });
      await user.click(askSubmitButton());

      expect(await screen.findByRole('link', { name: /Alex Example/ })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Save Search' }));
      const saveDialog = screen.getByRole('dialog', { name: 'Save Search' });
      fireEvent.change(within(saveDialog).getByRole('textbox', { name: 'Name' }), {
        target: { value: 'Sample City Jackets' },
      });
      await user.click(within(saveDialog).getByRole('button', { name: 'Save' }));

      const saved = getSavedSearches().find((item) => item.name === 'Sample City Jackets');
      expect(saved).toMatchObject({
        name: 'Sample City Jackets',
        originalQuestion: question,
        query: {
          types: ['Veteran'],
          conditions: [
            { field: 'address.city', op: 'equals', value: 'Sample City' },
            { field: 'flight.id', op: 'equals', value: 'F23' },
            { field: 'apparel.jacket_size', op: 'is_empty' },
          ],
          limit: 25,
        },
        catalogVersion: expect.any(String),
      });

      await user.click(screen.getByRole('button', { name: 'Clear search' }));
      api.postInterpretSearch.mockClear();
      api.postStructuredSearch.mockClear();

      await user.click(screen.getByRole('button', { name: 'Load Search' }));
      const loadDialog = await screen.findByRole('dialog', { name: 'Load Search' });
      await user.click(within(loadDialog).getByRole('button', { name: /Sample City Jackets/ }));
      await user.click(screen.getByRole('button', { name: 'Search' }));

      await waitFor(() => {
        expect(api.postStructuredSearch).toHaveBeenCalledWith(saved.query);
      });
      expect(api.postInterpretSearch).not.toHaveBeenCalled();
    });
  });
});
