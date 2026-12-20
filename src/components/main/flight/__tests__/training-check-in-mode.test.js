import React from 'react';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { ThemeProvider } from '@mui/material/styles';

import { createTheme } from '@/styles/theme/create-theme';
import {
  SESSION_FILTER_ALL,
  VALID_TRAINING_TYPES,
  buildSessionFilterOptions,
} from '../training-check-in-helpers';

import { TrainingCheckInMode } from '../training-check-in-mode';

jest.mock('@/components/main/flight/roster-toolbar', () => ({
  RosterToolbar: () => <div data-testid="roster-toolbar-mock" />,
}));

const theme = createTheme({ primaryColor: 'neonBlue' });

function buildPairs() {
  return [
    {
      pairId: 'p1',
      people: [
        { type: 'Veteran', id: 'v1', name_first: 'Vera', name_last: 'Vet', bus: 'Alpha4', group: 'Korea' },
        {
          type: 'Guardian',
          id: 'g1',
          name_first: 'Amy',
          name_last: 'Alpha',
          phone_mbl: '555-100-2000',
          training_complete: false,
          flight_waiver: false,
          flight_paid: false,
          flight_training_see_doc: false,
          training: 'Web',
          flight_training_notes: '',
        },
      ],
    },
    {
      pairId: 'p2',
      people: [
        { type: 'Veteran', id: 'v2', name_first: 'Vic', name_last: 'Next' },
        {
          type: 'Guardian',
          id: 'g2',
          name_first: 'Ben',
          name_last: 'Beta',
          phone_mbl: '555-300-4000',
          training_complete: false,
          flight_waiver: false,
          training: 'Main',
        },
      ],
    },
    {
      pairId: 'p3',
      people: [
        { type: 'Veteran', id: 'v3', name_first: 'Una', name_last: 'Set' },
        {
          type: 'Guardian',
          id: 'g3',
          name_first: 'Nina',
          name_last: 'New',
          phone_mbl: '555-500-6000',
          training_complete: false,
          flight_waiver: false,
        },
      ],
    },
  ];
}

function renderMode(overrides = {}) {
  const onBatchCheckIn = jest.fn().mockResolvedValue(undefined);
  const pairs = buildPairs();
  const props = {
    pairs,
    flightId: 'flight-1',
    flightName: 'Fall Flight',
    flightDate: '2026-10-17',
    readOnly: false,
    sessionFilter: SESSION_FILTER_ALL,
    onSessionFilterChange: jest.fn(),
    sessionOptions: buildSessionFilterOptions(),
    trainingTypeOptions: VALID_TRAINING_TYPES,
    onBatchCheckIn,
    rosterToolbarProps: {},
    ...overrides,
  };
  const view = render(
    <ThemeProvider theme={theme}>
      <TrainingCheckInMode {...props} />
    </ThemeProvider>
  );
  return { ...view, onBatchCheckIn, props };
}

describe('TrainingCheckInMode', () => {
  test('renders progress summary and queue row', () => {
    renderMode();
    expect(screen.getByText(/0 of 3 trained/)).toBeInTheDocument();
    expect(screen.getByText(/waivers · 0 See Medical/)).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Training check-in queue' })).toBeInTheDocument();
    const queue = within(screen.getByRole('listbox'));
    expect(queue.getByText('Amy Alpha')).toBeInTheDocument();
    expect(queue.getAllByLabelText('Guardian').length).toBeGreaterThanOrEqual(1);
    expect(queue.getAllByLabelText('Veteran').length).toBeGreaterThanOrEqual(1);
    expect(queue.getByText('Vera Vet')).toBeInTheDocument();
  });

  test('uses See Medical label on drawer toggle and filter chip', () => {
    renderMode();
    expect(screen.getByRole('button', { name: 'See Medical', pressed: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^See Medical \(\d+\)/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See Doc' })).not.toBeInTheDocument();
  });

  test('check-in toggle buttons use checkbox-style pressed state', async () => {
    const user = userEvent.setup();
    renderMode();
    const waiver = screen.getByRole('button', { name: 'Waiver Signed' });
    expect(waiver).toHaveAttribute('aria-pressed', 'false');
    await user.click(waiver);
    expect(waiver).toHaveAttribute('aria-pressed', 'true');
  });

  test('session and training type menus exclude bracket training junk', () => {
    const pairsWithBrackets = buildPairs().map((pair) => ({
      ...pair,
      people: pair.people.map((person) =>
        person.type === 'Guardian' ? { ...person, training: 'Web []' } : person
      ),
    }));
    renderMode({ pairs: pairsWithBrackets, sessionOptions: buildSessionFilterOptions() });
    expect(screen.queryByRole('option', { name: '[]' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'None []' })).not.toBeInTheDocument();
  });

  test('session selection prefills training type but does not hide guardians (#350)', async () => {
    const user = userEvent.setup();
    const onSessionFilterChange = jest.fn();
    const { rerender, props } = renderMode({ onSessionFilterChange });

    const session = screen.getByRole('combobox', { name: 'Session' });
    expect(session).toHaveTextContent('All sessions');

    await user.click(session);
    await user.click(screen.getByRole('option', { name: 'Main' }));
    expect(onSessionFilterChange).toHaveBeenCalledWith('Main');

    rerender(
      <ThemeProvider theme={theme}>
        <TrainingCheckInMode {...props} sessionFilter="Main" />
      </ThemeProvider>
    );

    const queue = within(screen.getByRole('listbox', { name: 'Training check-in queue' }));
    expect(queue.getByText('Amy Alpha')).toBeInTheDocument();
    expect(queue.getByText('Ben Beta')).toBeInTheDocument();
    expect(queue.getByText('Nina New')).toBeInTheDocument();
    expect(screen.getByText(/0 of 3 trained/)).toBeInTheDocument();

    await user.click(queue.getByRole('button', { name: /Nina New/ }));
    const trainingType = screen.getByRole('combobox', { name: 'Training Type' });
    expect(trainingType).toHaveTextContent('Main');
  });

  test('session choice survives after check-in save without filtering the queue', async () => {
    const user = userEvent.setup();
    const pairs = buildPairs();
    const Wrapper = ({ sessionFilter, onSessionFilterChange }) => (
      <ThemeProvider theme={theme}>
        <TrainingCheckInMode
          pairs={pairs}
          flightId="flight-1"
          flightName="Fall Flight"
          flightDate="2026-10-17"
          readOnly={false}
          sessionFilter={sessionFilter}
          onSessionFilterChange={onSessionFilterChange}
          sessionOptions={buildSessionFilterOptions(pairs)}
          trainingTypeOptions={VALID_TRAINING_TYPES}
          onBatchCheckIn={jest.fn().mockResolvedValue(undefined)}
          rosterToolbarProps={{}}
        />
      </ThemeProvider>
    );

    const { rerender } = render(<Wrapper sessionFilter="Main" onSessionFilterChange={jest.fn()} />);
    await user.click(screen.getByRole('button', { name: /^Trained \(Web\)/ }));
    await user.click(screen.getByRole('button', { name: /Check in & Next/ }));

    rerender(<Wrapper sessionFilter="Main" onSessionFilterChange={jest.fn()} />);
    expect(screen.getByRole('combobox', { name: 'Session' })).toHaveTextContent('Main');
    expect(within(screen.getByRole('listbox')).getByText('Ben Beta')).toBeInTheDocument();
    expect(within(screen.getByRole('listbox')).getByText('Nina New')).toBeInTheDocument();
  });

  test('Check in & Next sends one batch update with flight.waiver and advances selection', async () => {
    const user = userEvent.setup();
    const { onBatchCheckIn } = renderMode();

    await user.click(screen.getByRole('button', { name: /^Trained \(Web\)/ }));
    await user.click(screen.getByRole('button', { name: 'Waiver Signed' }));
    await user.click(screen.getByRole('button', { name: /Check in & Next/ }));

    await waitFor(() => expect(onBatchCheckIn).toHaveBeenCalledTimes(1));
    expect(onBatchCheckIn.mock.calls[0][0]).toBe('g1');
    expect(onBatchCheckIn.mock.calls[0][1].flight.training_complete).toBe(true);
    expect(onBatchCheckIn.mock.calls[0][1].flight.waiver).toBe(true);
    expect(onBatchCheckIn.mock.calls[0][1].flight_waiver).toBeUndefined();
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Saved ✓ Amy Alpha');
    });
    expect(within(screen.getByRole('listbox')).getByText('Ben Beta')).toBeInTheDocument();
  });

  test('Undo reverts the previous check-in with a single batch update', async () => {
    const user = userEvent.setup();
    const { onBatchCheckIn } = renderMode();

    await user.click(screen.getByRole('button', { name: 'Paid' }));
    await user.click(screen.getByRole('button', { name: /Check in & Next/ }));
    await waitFor(() => expect(onBatchCheckIn).toHaveBeenCalledTimes(1));
    expect(within(screen.getByRole('listbox')).getByText('Ben Beta')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(onBatchCheckIn).toHaveBeenCalledTimes(2));
    expect(onBatchCheckIn.mock.calls[1][1].flight.paid).toBe(false);
    await waitFor(() => {
      const queue = within(screen.getByRole('listbox', { name: 'Training check-in queue' }));
      expect(queue.getByRole('option', { selected: true })).toHaveTextContent('Amy Alpha');
    });
  });

  test('Escape clears the search field', async () => {
    const user = userEvent.setup();
    renderMode();
    const search = screen.getByRole('textbox', { name: 'Search guardians' });
    await user.type(search, 'amy');
    expect(search).toHaveValue('amy');
    await user.keyboard('{Escape}');
    expect(search).toHaveValue('');
  });

  test('disables mutations when readOnly', () => {
    renderMode({ readOnly: true });
    expect(screen.getByRole('button', { name: /Check in & Next/ })).toBeDisabled();
  });

  test('keeps the mobile check-in drawer paper styles', async () => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: true,
      media: query,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));
    const user = userEvent.setup();
    renderMode();

    await user.click(screen.getByRole('button', { name: /Amy Alpha/ }));

    const paper = document.querySelector('.MuiDrawer-paper');
    expect(paper).toBeTruthy();
    expect(paper).toHaveStyle({ maxHeight: '85dvh', overflow: 'hidden' });
  });
});