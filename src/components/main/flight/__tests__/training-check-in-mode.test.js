import React from 'react';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { ThemeProvider } from '@mui/material/styles';

import { createTheme } from '@/styles/theme/create-theme';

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
          training: '',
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
        },
      ],
    },
  ];
}

function renderMode(overrides = {}) {
  const onBatchCheckIn = jest.fn().mockResolvedValue(undefined);
  const props = {
    pairs: buildPairs(),
    flightId: 'flight-1',
    flightName: 'Fall Flight',
    flightDate: '2026-10-17',
    readOnly: false,
    sessionDefault: 'Main',
    onSessionDefaultChange: jest.fn(),
    trainingTypeOptions: ['Main', 'Make-up'],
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
    expect(screen.getByText(/0 of 2 trained/)).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Training check-in queue' })).toBeInTheDocument();
    expect(within(screen.getByRole('listbox')).getByText('Amy Alpha')).toBeInTheDocument();
  });

  test('Check in & Next sends one batch update and advances selection', async () => {
    const user = userEvent.setup();
    const { onBatchCheckIn } = renderMode();

    await user.click(screen.getByRole('button', { name: /^Trained \(Main\)/ }));
    await user.click(screen.getByRole('button', { name: /Check in & Next/ }));

    await waitFor(() => expect(onBatchCheckIn).toHaveBeenCalledTimes(1));
    expect(onBatchCheckIn.mock.calls[0][0]).toBe('g1');
    expect(onBatchCheckIn.mock.calls[0][1].flight.training_complete).toBe(true);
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
      expect(screen.getByRole('option', { selected: true })).toHaveTextContent('Amy Alpha');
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
});