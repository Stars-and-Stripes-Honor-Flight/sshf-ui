import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { ThemeProvider } from '@mui/material/styles';

import { createTheme } from '@/styles/theme/create-theme';

import { LETTERS } from '../guardian-list-range';
import { buildSessionFilterOptions, SESSION_FILTER_ALL, VALID_TRAINING_TYPES } from '../training-check-in-helpers';
import { TrainingCheckInMode } from '../training-check-in-mode';

const TRAINING_LAST_NAME_RANGE_STORAGE_KEY = 'sshf.trainingCheckIn.lastNameRange';

jest.mock('@/components/main/flight/roster-toolbar', () => ({
  RosterToolbar: () => <div data-testid="roster-toolbar-mock" />,
}));

const theme = createTheme({ primaryColor: 'neonBlue' });

function guardian(overrides) {
  return {
    type: 'Guardian',
    training_complete: false,
    flight_waiver: false,
    flight_paid: false,
    flight_training_see_doc: false,
    training: 'Main',
    flight_training_notes: '',
    ...overrides,
  };
}

function veteran(overrides) {
  return { type: 'Veteran', ...overrides };
}

function buildRangePairs() {
  return [
    {
      pairId: 'p-zulu',
      people: [
        veteran({ id: 'v-zulu', name_first: 'Val', name_last: 'Zulu' }),
        guardian({ id: 'g-zulu', name_first: 'Zoe', name_last: 'Zulu', phone_mbl: '555-100-0001' }),
      ],
    },
    {
      pairId: 'p-adams',
      people: [
        veteran({ id: 'v-adams', name_first: 'Val', name_last: 'Zimm' }),
        guardian({ id: 'g-adams', name_first: 'Ann', name_last: 'Adams', phone_mbl: '555-100-0002' }),
      ],
    },
    {
      pairId: 'p-baker',
      people: [
        veteran({ id: 'v-baker', name_first: 'Val', name_last: 'Baker' }),
        guardian({
          id: 'g-baker',
          name_first: 'Blair',
          name_last: 'Baker',
          phone_mbl: '555-100-0003',
          flight_training_see_doc: true,
        }),
      ],
    },
    {
      pairId: 'p-moss',
      people: [
        veteran({ id: 'v-moss', name_first: 'Val', name_last: 'Moss' }),
        guardian({
          id: 'g-moss',
          name_first: 'Mary',
          name_last: 'Moss',
          phone_mbl: '555-100-0004',
          training_complete: true,
          flight_waiver: true,
        }),
      ],
    },
    {
      pairId: 'p-blank',
      people: [
        veteran({ id: 'v-blank', name_first: 'Val', name_last: 'Blank' }),
        guardian({ id: 'g-blank', name_first: 'Quinn', name_last: '', phone_mbl: '555-100-0005' }),
      ],
    },
    {
      pairId: 'p-ost',
      people: [
        veteran({ id: 'v-ost', name_first: 'Val', name_last: 'Other' }),
        guardian({ id: 'g-ost', name_first: 'Otto', name_last: 'Østergaard', phone_mbl: '555-100-0006' }),
      ],
    },
  ];
}

function renderMode(overrides = {}) {
  const onBatchCheckIn = jest.fn().mockResolvedValue(undefined);
  const pairs = overrides.pairs ?? buildRangePairs();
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

function queueNames() {
  const queue = screen.getByRole('listbox', { name: 'Training check-in queue' });
  return within(queue)
    .getAllByRole('option')
    .map((option) => option.textContent);
}

function fromSelect() {
  return screen.getByRole('combobox', { name: 'Last name from' });
}

function toSelect() {
  return screen.getByRole('combobox', { name: 'Last name to' });
}

function selectLabel(combobox) {
  return combobox.textContent.replace(/\u200b/g, '').trim();
}

async function chooseLetter(user, combobox, optionName) {
  await user.click(combobox);
  await user.click(await screen.findByRole('option', { name: optionName }));
}

async function openSelectOptionNames(user, combobox) {
  await user.click(combobox);
  const option = (await screen.findAllByRole('option', { name: /^(From|To) [A-Z]$/ }))[0];
  const listbox = option.closest('[role="listbox"]');
  expect(listbox).not.toHaveAttribute('aria-label', 'Training check-in queue');
  return within(listbox)
    .getAllByRole('option')
    .map((entry) => entry.textContent);
}

describe('TrainingCheckInMode last-name sort and range (#280)', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  test('renders the queue sorted by guardian last name, then first name, with blank last names last', () => {
    renderMode();

    const names = queueNames();
    expect(names[0]).toMatch(/Ann Adams/);
    expect(names[1]).toMatch(/Blair Baker/);
    expect(names[2]).toMatch(/Otto Østergaard/);
    expect(names[3]).toMatch(/Zoe Zulu/);
    expect(names[4]).toMatch(/Quinn/);
    expect(names.join(' ')).not.toMatch(/Mary Moss/);
  });

  test('does not add a sort dropdown', () => {
    renderMode();
    expect(screen.queryByRole('combobox', { name: /sort/i })).not.toBeInTheDocument();
  });

  test('keeps Not trained as the default quick-filter chip', () => {
    renderMode();
    expect(screen.getByRole('button', { name: /^Not trained \(\d+\)/ })).toBeInTheDocument();
    expect(screen.queryByText('Mary Moss')).not.toBeInTheDocument();
  });

  test('renders compact MUI From and To selects with accessible names and self-explanatory option text', async () => {
    const user = userEvent.setup();
    renderMode();

    const from = fromSelect();
    const to = toSelect();

    expect(from.tagName).not.toBe('SELECT');
    expect(to.tagName).not.toBe('SELECT');
    expect(from).toHaveClass('MuiSelect-select');
    expect(to).toHaveClass('MuiSelect-select');
    expect(selectLabel(from)).toBe('From A');
    expect(selectLabel(to)).toBe('To Z');
    expect(screen.queryByText('Last name from')).not.toBeInTheDocument();
    expect(screen.queryByText('Last name to')).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'From A' })).not.toBeInTheDocument();

    expect(await openSelectOptionNames(user, from)).toEqual(LETTERS.map((letter) => `From ${letter}`));
    await user.keyboard('{Escape}');
    expect(await openSelectOptionNames(user, to)).toEqual(LETTERS.map((letter) => `To ${letter}`));
  });

  test('places From and To dropdowns on the Last name line, separate from search and quick-filter chips', () => {
    renderMode();

    const lastNameLine = screen.getByRole('group', { name: 'Last name' });
    expect(screen.getByRole('textbox', { name: 'Search guardians' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Training quick filters' })).toBeInTheDocument();
    expect(lastNameLine).toContainElement(fromSelect());
    expect(lastNameLine).toContainElement(toSelect());
    expect(lastNameLine).not.toContainElement(screen.getByRole('textbox', { name: 'Search guardians' }));
  });

  test('renders From and To dropdowns on a mobile viewport', () => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: true,
      media: query,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));

    renderMode();

    expect(fromSelect()).toBeInTheDocument();
    expect(toSelect()).toBeInTheDocument();
    expect(selectLabel(fromSelect())).toBe('From A');
    expect(selectLabel(toSelect())).toBe('To Z');
    expect(screen.getByRole('group', { name: 'Last name' })).toBeInTheDocument();
  });

  test('narrowing the letter range filters the queue and updates chip counts while progress stays flight-wide', async () => {
    const user = userEvent.setup();
    renderMode();

    expect(screen.getByText(/1 of 6 trained/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Not trained (5)' })).toBeInTheDocument();

    await chooseLetter(user, fromSelect(), 'From B');
    await chooseLetter(user, toSelect(), 'To B');

    const names = queueNames();
    expect(names).toHaveLength(1);
    expect(names[0]).toMatch(/Blair Baker/);
    expect(screen.queryByText('Ann Adams')).not.toBeInTheDocument();
    expect(screen.queryByText('Quinn')).not.toBeInTheDocument();
    expect(screen.queryByText('Otto Østergaard')).not.toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Not trained (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^See Medical \(1\)/ })).toBeInTheDocument();
    expect(screen.getByText(/1 of 6 trained/)).toBeInTheDocument();
  });

  test('combines the letter range with search', async () => {
    const user = userEvent.setup();
    renderMode();

    await chooseLetter(user, fromSelect(), 'From A');
    await chooseLetter(user, toSelect(), 'To B');
    await user.type(screen.getByRole('textbox', { name: 'Search guardians' }), 'blair');

    const names = queueNames();
    expect(names).toHaveLength(1);
    expect(names[0]).toMatch(/Blair Baker/);
    expect(screen.queryByText('Ann Adams')).not.toBeInTheDocument();
  });

  test('constrains From and To options so an inverted range cannot be chosen', async () => {
    const user = userEvent.setup();
    renderMode();

    await chooseLetter(user, fromSelect(), 'From M');
    expect(await openSelectOptionNames(user, toSelect())).toEqual(
      LETTERS.filter((letter) => letter >= 'M').map((letter) => `To ${letter}`)
    );
    expect(screen.queryByRole('option', { name: 'To A' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');

    await chooseLetter(user, toSelect(), 'To T');
    expect(await openSelectOptionNames(user, fromSelect())).toEqual(
      LETTERS.filter((letter) => letter <= 'T').map((letter) => `From ${letter}`)
    );
    expect(screen.queryByRole('option', { name: 'From Z' })).not.toBeInTheDocument();
  });

  test('keeps From and To dropdowns enabled on a read-only flight', () => {
    renderMode({ readOnly: true });

    expect(fromSelect()).toBeEnabled();
    expect(toSelect()).toBeEnabled();
    expect(screen.getByRole('button', { name: /Check in & Next/ })).toBeDisabled();
  });

  test('persists the selected range across unmount and remount', async () => {
    const user = userEvent.setup();
    const { unmount } = renderMode();

    await chooseLetter(user, fromSelect(), 'From C');
    await chooseLetter(user, toSelect(), 'To M');
    unmount();

    renderMode();
    expect(selectLabel(fromSelect())).toBe('From C');
    expect(selectLabel(toSelect())).toBe('To M');
  });

  test('reuses the same global range when opening a different flight', async () => {
    const user = userEvent.setup();
    const { unmount } = renderMode({ flightId: 'flight-1' });

    await chooseLetter(user, fromSelect(), 'From D');
    await chooseLetter(user, toSelect(), 'To K');
    unmount();

    renderMode({ flightId: 'flight-2' });
    expect(selectLabel(fromSelect())).toBe('From D');
    expect(selectLabel(toSelect())).toBe('To K');
  });

  test('does not hijack ArrowDown or Enter when a last-name range select is focused', async () => {
    const user = userEvent.setup();
    const { onBatchCheckIn } = renderMode();
    const from = fromSelect();
    const queue = within(screen.getByRole('listbox', { name: 'Training check-in queue' }));
    const selectedLabel = () => queue.getByRole('option', { selected: true, hidden: true }).textContent;

    expect(selectedLabel()).toMatch(/Ann Adams/);
    from.focus();
    expect(from).toHaveFocus();

    const dispatchKey = (key) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      from.dispatchEvent(event);
      return event;
    };

    dispatchKey('ArrowDown');
    expect(await screen.findByRole('option', { name: 'From A' })).toBeInTheDocument();
    expect(selectedLabel()).toMatch(/Ann Adams/);

    dispatchKey('Enter');
    expect(onBatchCheckIn).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('option', { name: 'From A' })).not.toBeInTheDocument();

    const to = toSelect();
    to.focus();
    const arrowUp = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
    to.dispatchEvent(arrowUp);
    expect(selectedLabel()).toMatch(/Ann Adams/);
    expect(onBatchCheckIn).not.toHaveBeenCalled();
  });

  test('falls back to From A and To Z when stored range JSON is invalid or inverted', () => {
    localStorage.setItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY, '{not json');
    const { unmount } = renderMode();
    expect(selectLabel(fromSelect())).toBe('From A');
    expect(selectLabel(toSelect())).toBe('To Z');
    unmount();

    localStorage.setItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY, JSON.stringify({ from: 'T', to: 'B' }));
    renderMode();
    expect(selectLabel(fromSelect())).toBe('From A');
    expect(selectLabel(toSelect())).toBe('To Z');
  });
});
