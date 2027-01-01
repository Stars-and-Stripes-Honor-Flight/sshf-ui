import React from 'react';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { ThemeProvider } from '@mui/material/styles';

import { createTheme } from '@/styles/theme/create-theme';
import { emotionCss } from '@/test/theme-render';
import {
  SESSION_FILTER_ALL,
  VALID_TRAINING_TYPES,
  buildSessionFilterOptions,
} from '../training-check-in-helpers';
import { TrainingCheckInMode } from '../training-check-in-mode';

jest.mock('@/components/main/flight/roster-toolbar', () => ({
  RosterToolbar: () => <div data-testid="roster-toolbar-mock" />,
}));

jest.mock('@/components/main/flight/guardian-list-pdf', () => ({
  openGuardianListPdf: jest.fn(),
}));

const theme = createTheme({ primaryColor: 'neonBlue' });

function buildPairs(overrides = {}) {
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
          ...overrides.g1,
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

function mockMobileViewport() {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: true,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

function renderMode(overrides = {}) {
  const onBatchCheckIn = jest.fn().mockResolvedValue(undefined);
  const pairs = overrides.pairs ?? buildPairs();
  const props = {
    pairs,
    flightId: 'flight-1',
    flightName: 'Spring 2027 Sample Flight',
    flightDate: '2027-04-17',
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

describe('Training Check-In Mode incremental layout (#219)', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  test('gives search the full row and moves last-name range to a Last name line', () => {
    renderMode();

    const search = screen.getByRole('textbox', { name: 'Search guardians' });
    const lastNameLine = screen.getByRole('group', { name: 'Last name' });
    const filters = screen.getByRole('group', { name: 'Training quick filters' });

    expect(screen.getByText('Last name')).toBeInTheDocument();
    expect(search).toHaveAttribute('placeholder', 'Search guardian by name or phone…');
    expect(search.closest('.MuiTextField-root')).toHaveStyle({ width: '100%' });
    expect(search.closest('.MuiTextField-root').parentElement).toHaveStyle({ width: '100%' });
    expect(filters).not.toContainElement(search);
    expect(lastNameLine).toContainElement(screen.getByRole('combobox', { name: 'Last name from' }));
    expect(lastNameLine).toContainElement(screen.getByRole('combobox', { name: 'Last name to' }));
    expect(lastNameLine).not.toContainElement(search);
    expect(filters).not.toContainElement(screen.getByRole('combobox', { name: 'Last name from' }));
    expect(search.compareDocumentPosition(lastNameLine) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('adds checked in today to the progress strip', () => {
    renderMode();
    expect(screen.getByText(/0 of 3 trained · 0 waivers · 0 See Medical · 0 checked in today/)).toBeInTheDocument();
  });

  test('updates the checked-in-today progress count after a successful check-in', async () => {
    const user = userEvent.setup();
    renderMode();

    await user.click(screen.getByRole('button', { name: /Check in & Next/ }));

    await waitFor(() => {
      expect(screen.getByText(/1 checked in today/)).toBeInTheDocument();
    });
  });

  test('puts the existing Print guardian list button next to Session on desktop', () => {
    renderMode();

    const session = screen.getByRole('combobox', { name: 'Session' });
    const printButton = screen.getByRole('button', { name: 'Print guardian list' });

    expect(printButton).toBeInTheDocument();
    expect(session.compareDocumentPosition(printButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(session.closest('.MuiStack-root')).toContainElement(printButton);
  });

  test('opens the guardian list print dialog from the Training Check-In print button', async () => {
    const user = userEvent.setup();
    renderMode();

    await user.click(screen.getByRole('button', { name: 'Print guardian list' }));
    expect(await screen.findByRole('dialog', { name: 'Print guardian list' })).toBeInTheDocument();
  });

  test('does not place Print guardian list next to Session on a mobile viewport', () => {
    mockMobileViewport();
    renderMode();

    expect(screen.getByRole('combobox', { name: 'Session' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Print guardian list' })).not.toBeInTheDocument();
  });

  test('wraps long guardian and veteran names in the queue instead of truncating them', () => {
    const longGuardian = 'Alexandria-Montgomery Verylonglastname-Exampleton';
    const longVeteran = 'Bartholomew-Christopher Sampleveteran-Mockridge';
    renderMode({
      pairs: [
        {
          pairId: 'p-long',
          people: [
            { type: 'Veteran', id: 'v-long', name_first: 'Bartholomew-Christopher', name_last: 'Sampleveteran-Mockridge' },
            {
              type: 'Guardian',
              id: 'g-long',
              name_first: 'Alexandria-Montgomery',
              name_last: 'Verylonglastname-Exampleton',
              phone_mbl: '555-010-3390',
              training_complete: false,
              flight_waiver: false,
            },
          ],
        },
      ],
    });

    const queue = within(screen.getByRole('listbox', { name: 'Training check-in queue' }));
    const guardianName = queue.getByText(longGuardian);
    const veteranName = queue.getByText(longVeteran);

    expect(guardianName).not.toHaveClass('MuiTypography-noWrap');
    expect(veteranName).not.toHaveClass('MuiTypography-noWrap');
    expect(guardianName).not.toHaveStyle({ whiteSpace: 'nowrap' });
    expect(veteranName).not.toHaveStyle({ whiteSpace: 'nowrap' });
  });

  test('uses MUI selects for the last-name range instead of native select elements', async () => {
    const user = userEvent.setup();
    renderMode();

    const from = screen.getByRole('combobox', { name: 'Last name from' });
    const to = screen.getByRole('combobox', { name: 'Last name to' });

    expect(from.tagName).not.toBe('SELECT');
    expect(to.tagName).not.toBe('SELECT');
    expect(from).toHaveClass('MuiSelect-select');
    expect(to).toHaveClass('MuiSelect-select');
    expect(document.querySelector('select[aria-label="Last name from"]')).toBeNull();
    expect(document.querySelector('select[aria-label="Last name to"]')).toBeNull();
    expect(screen.queryByRole('option', { name: 'From A' })).not.toBeInTheDocument();

    await user.click(from);
    const fromA = await screen.findByRole('option', { name: 'From A' });
    expect(fromA.closest('[role="listbox"]')).not.toHaveAttribute('aria-label', 'Training check-in queue');
    expect(screen.getByRole('option', { name: 'From Z' })).toBeInTheDocument();
  });

  test('uses the dark-mode roster outlined primary color on the Session-row print button', () => {
    localStorage.clear();
    const darkTheme = createTheme({ primaryColor: 'honorFlightBlue' });
    render(
      <ThemeProvider theme={darkTheme} defaultMode="dark" storageWindow={null}>
        <TrainingCheckInMode
          pairs={buildPairs()}
          flightId="flight-1"
          flightName="Spring 2027 Sample Flight"
          flightDate="2027-04-17"
          readOnly={false}
          sessionFilter={SESSION_FILTER_ALL}
          onSessionFilterChange={jest.fn()}
          sessionOptions={buildSessionFilterOptions()}
          trainingTypeOptions={VALID_TRAINING_TYPES}
          onBatchCheckIn={jest.fn()}
          rosterToolbarProps={{}}
        />
      </ThemeProvider>
    );

    const printButton = screen.getByRole('button', { name: 'Print guardian list' });
    const cssText = emotionCss(printButton)
      .map((rule) => rule.text)
      .join('\n');
    expect(cssText).toMatch(/color:\s*#66a3ff/i);
    expect(cssText).not.toMatch(/color:\s*#003e80/i);
  });
});
