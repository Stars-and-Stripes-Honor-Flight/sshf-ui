/**
 * Failing tests for #458 — Clear all must keep the selected View and sort.
 * People here are fictional.
 */
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';

import {
  assignmentPayload,
  mockViewport,
  resetRosterTestIsolation,
} from '../test-fixtures/roster-screen-fixture';
import {
  chooseViewPreset,
  closeRosterFilters,
  mailCallViewContext,
  rosterToolbar,
  setGuardiansFocus,
  sortCombobox,
  toggleMissingMailOnly,
  toggleNoGuardian,
  trainingViewContext,
  viewButton,
} from '../test-fixtures/roster-toolbar-interaction';

import Page from '../page';
import {
  FlightDetailsPageUnderTest,
  resetFlightDetailsNavigationMock,
  rosterControlParam,
  seedRosterControlsInUrl,
} from '@/test/flight-details-navigation-mock';

const FLIGHT_ID = 'flight-458';
const mockReplace = jest.fn();
let renderedRoster = null;

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  const base = createFlightDetailsNavigationMock('flight-458');
  return {
    ...base,
    useRouter: () => {
      const router = base.useRouter();
      return {
        ...router,
        replace: (url, options) => {
          mockReplace(url, options);
          return router.replace(url, options);
        },
      };
    },
  };
});

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    runReport: jest.fn(),
    getGuardian: jest.fn(),
    updateGuardian: jest.fn(),
    updateVeteranMailCallReceived: jest.fn(),
    updateVeteranMailCallAdopt: jest.fn(),
    updateVeteranMailCallNotes: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(30000);

function veteran(overrides) {
  return {
    type: 'Veteran',
    bus: 'Alpha4',
    seat: '1A',
    confirmed: true,
    medical_form: true,
    medical_level: 'Level 1',
    nofly: false,
    mail_call_received: true,
    city: 'Exampleville',
    phone_mbl: '555-0100',
    assigned_to: 'Pat Caller',
    ...overrides,
  };
}

function guardian(overrides) {
  return {
    type: 'Guardian',
    bus: 'Alpha4',
    seat: '1B',
    confirmed: true,
    medical_form: true,
    training_complete: true,
    training: 'Complete',
    nofly: false,
    city: 'Exampleville',
    phone_mbl: '555-0101',
    crew: { crew_position: '' },
    assigned_to: 'Pat Caller',
    ...overrides,
  };
}

const rosterPairs = [
  {
    pairId: 'ready',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      veteran({ id: 'vet-ada', name_first: 'Ada', name_last: 'Example', seat: '2A' }),
      guardian({ id: 'grd-gus', name_first: 'Gus', name_last: 'Example', seat: '2B' }),
    ],
  },
  {
    pairId: 'unpaired',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      veteran({
        id: 'vet-uma',
        name_first: 'Uma',
        name_last: 'Unpaired',
        mail_call_received: false,
        assigned_to: 'Riley Caller',
      }),
    ],
  },
  {
    pairId: 'mismatch',
    busMismatch: true,
    missingPairedPerson: false,
    people: [
      veteran({
        id: 'vet-ned',
        name_first: 'Ned',
        name_last: 'District',
        bus: 'Alpha1',
        seat: '3A',
        mail_call_received: false,
      }),
      guardian({
        id: 'grd-dana',
        name_first: 'Dana',
        name_last: 'District',
        bus: 'Alpha2',
        seat: '3B',
        crew: { crew_position: 'Photographer' },
        training: 'Main',
        training_complete: false,
      }),
    ],
  },
  {
    pairId: 'bravo',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      veteran({
        id: 'vet-bea',
        name_first: 'Bea',
        name_last: 'Bravo',
        bus: 'Bravo1',
        seat: '4A',
      }),
      guardian({
        id: 'grd-glen',
        name_first: 'Glen',
        name_last: 'Bravo',
        bus: 'Bravo1',
        seat: '4B',
        training: 'Web',
      }),
    ],
  },
];

const flightDetailsPayload = {
  flight: {
    name: 'Spring 2027 Flight',
    completed: false,
    flight_date: '2027-04-10',
    capacity: 40,
  },
  stats: {
    flight: { Alpha: 3, Bravo: 1, None: 0 },
    tours: { Alpha: 3, Bravo: 1, None: 0 },
    buses: { Alpha4: 2, Alpha1: 1, Alpha2: 1, Bravo1: 1 },
  },
  pairs: rosterPairs,
};

function primeApi() {
  api.getFlight.mockResolvedValue({
    _id: FLIGHT_ID,
    _rev: '1-rev',
    type: 'Flight',
    name: 'Spring 2027 Flight',
    flight_date: '2027-04-10',
    capacity: 40,
    completed: false,
  });
  api.getFlightDetails.mockResolvedValue(flightDetailsPayload);
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);
}

async function renderRoster(width = 1280, seedFields = null) {
  mockViewport(width);
  localStorage.clear();
  resetRosterTestIsolation(FLIGHT_ID);
  primeApi();
  mockReplace.mockClear();
  if (seedFields) {
    seedRosterControlsInUrl(seedFields, FLIGHT_ID);
  }
  renderedRoster = render(<FlightDetailsPageUnderTest Page={Page} />);
  expect(await screen.findByRole('heading', { name: /Spring 2027 Flight/ })).toBeInTheDocument();
}

async function chooseMobileView(user, label) {
  const bar = rosterToolbar();
  await user.click(within(bar).getByRole('combobox', { name: 'View' }));
  await user.click(await screen.findByRole('option', { name: label }));
}

async function setDesktopSort(user, optionName) {
  await user.click(sortCombobox());
  await user.click(await screen.findByRole('option', { name: optionName }));
}

async function setMobileSort(user, optionName) {
  const filters = await openMobileFilters(user);
  await user.click(within(filters).getByRole('combobox', { name: 'Sort by' }));
  await user.click(await screen.findByRole('option', { name: optionName }));
  await closeMobileFilters(user);
}

async function openMobileFilters(user) {
  const bar = rosterToolbar();
  const buttons = within(bar).getAllByRole('button', { name: /^Filters/ });
  await user.click(buttons[buttons.length - 1]);
  return screen.findByRole('dialog', { name: 'Filters' });
}

async function closeMobileFilters(user) {
  const dialog = screen.queryByRole('dialog', { name: 'Filters' });
  if (!dialog) {
    return;
  }
  const show = within(dialog).queryByRole('button', { name: /^Show \d+ pairs$/ });
  if (show) {
    await user.click(show);
    return;
  }
  await closeRosterFilters(user);
}

function lastReplaceCall() {
  expect(mockReplace).toHaveBeenCalled();
  return mockReplace.mock.calls.at(-1);
}

function paramsFromReplaceUrl(url) {
  const raw = String(url);
  const query = raw.includes('?') ? raw.slice(raw.indexOf('?') + 1) : raw.replace(/^\?/, '');
  return new URLSearchParams(query);
}

async function remountRosterFromSavedControls() {
  renderedRoster.unmount();
  mockViewport(1280);
  resetFlightDetailsNavigationMock(FLIGHT_ID);
  primeApi();
  mockReplace.mockClear();
  renderedRoster = render(<FlightDetailsPageUnderTest Page={Page} />);
  expect(await screen.findByRole('heading', { name: /Spring 2027 Flight/ })).toBeInTheDocument();
}

function expectClearAllKeptViewAndSort({ view, sort }) {
  const [url, options] = lastReplaceCall();
  expect(options).toEqual({ scroll: false });
  const params = paramsFromReplaceUrl(url);
  expect(params.get('id')).toBe(FLIGHT_ID);
  if (view === ACTIVITY_PRESETS.OPS) {
    expect(params.get('view')).toBeNull();
  } else {
    expect(params.get('view')).toBe(view);
  }
  expect(params.get('sort')).toBe(sort);
  expect(params.get('name')).toBeNull();
  expect(params.get('bus')).toBeNull();
  expect(params.get('crew')).toBeNull();
  expect(params.get('plane')).toBeNull();
  expect(params.get('caller')).toBeNull();
  expect(params.get('status')).toBeNull();
  expect(params.get('noGuardian')).toBeNull();
  expect(params.get('issue')).toBeNull();
  expect(params.get('trainingTypes')).toBeNull();
  expect(params.get('trainingFocus')).toBeNull();
  expect(params.get('missingMail')).toBeNull();
  expect(params.get('mailFocus')).toBeNull();
}

async function searchRoster(user, text) {
  const search = within(rosterToolbar()).getByRole('textbox', { name: 'Search roster' });
  await user.clear(search);
  await user.type(search, text);
  await waitFor(() => {
    expect(rosterControlParam('name')).toBe(text);
  });
  return search;
}

describe('Flight Details Clear all preserves View and sort (#458)', () => {
  beforeEach(() => {
    resetRosterTestIsolation(FLIGHT_ID);
    mockReplace.mockClear();
  });

  afterEach(() => {
    resetRosterTestIsolation(FLIGHT_ID);
  });

  test('desktop Clear all in Mail Call keeps View and sort while clearing search', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);

    await chooseViewPreset(user, 'Mail Call');
    await setDesktopSort(user, 'Seat');
    await waitFor(() => {
      expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
      expect(rosterControlParam('sort')).toBe('seat');
    });

    const search = await searchRoster(user, 'Ada');
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(search).toHaveValue('');
      expect(rosterControlParam('name')).toBeNull();
    });
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(sortCombobox()).toHaveTextContent('Seat');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
    expect(rosterControlParam('sort')).toBe('seat');
    expect(screen.getByRole('region', { name: 'Mail Call view filters' })).toBeInTheDocument();
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.MAIL_CALL, sort: 'seat' });
  });

  test('desktop Clear all removes every active roster filter and keeps id, view, and sort in the URL', async () => {
    const user = userEvent.setup();
    await renderRoster(1280, {
      view: ACTIVITY_PRESETS.MAIL_CALL,
      sort: 'seat',
      name: 'Ada',
      bus: 'Alpha4',
      crew: 'Photographer',
      plane: 'Alpha',
      caller: 'Pat Caller',
      status: 'issues',
      noGuardian: true,
      issue: 'busMismatch',
      missingMail: true,
    });

    expect(await screen.findByRole('button', { name: 'Clear all' })).toBeInTheDocument();
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(sortCombobox()).toHaveTextContent('Seat');

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('name')).toBeNull();
      expect(rosterControlParam('bus')).toBeNull();
      expect(rosterControlParam('crew')).toBeNull();
      expect(rosterControlParam('plane')).toBeNull();
      expect(rosterControlParam('caller')).toBeNull();
      expect(rosterControlParam('status')).toBeNull();
      expect(rosterControlParam('noGuardian')).toBeNull();
      expect(rosterControlParam('issue')).toBeNull();
      expect(rosterControlParam('missingMail')).toBeNull();
    });
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(sortCombobox()).toHaveTextContent('Seat');
    expect(within(rosterToolbar()).getByRole('textbox', { name: 'Search roster' })).toHaveValue('');
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.MAIL_CALL, sort: 'seat' });
  });

  test('Mail Call Clear all restores Missing mail and Veterans focus defaults and keeps Mail Call selected', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);

    await chooseViewPreset(user, 'Mail Call');
    await setDesktopSort(user, 'Seat');
    await toggleMissingMailOnly(user);
    const mailContext = mailCallViewContext();
    await user.click(within(mailContext).getByRole('button', { name: 'Veterans focus' }));

    await waitFor(() => {
      expect(rosterControlParam('missingMail')).toBe('1');
      expect(rosterControlParam('mailFocus')).toBe('0');
    });
    expect(within(mailCallViewContext()).getByRole('button', { name: 'Missing mail only' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(within(mailCallViewContext()).getByRole('button', { name: 'Veterans focus' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('missingMail')).toBeNull();
      expect(rosterControlParam('mailFocus')).toBeNull();
    });
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
    expect(rosterControlParam('sort')).toBe('seat');
    expect(within(mailCallViewContext()).getByRole('button', { name: 'Missing mail only' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(within(mailCallViewContext()).getByRole('button', { name: 'Veterans focus' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.MAIL_CALL, sort: 'seat' });
  });

  test('selecting a non-default View with no active filters keeps Clear all hidden, then Clear all after a filter keeps that View', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);

    await chooseViewPreset(user, 'Caller');
    await waitFor(() => {
      expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.CALLER);
    });
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();

    await chooseViewPreset(user, 'Mail Call');
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();

    await setDesktopSort(user, 'Seat');
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();

    await toggleNoGuardian(user);
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('noGuardian')).toBeNull();
    });
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
    expect(rosterControlParam('sort')).toBe('seat');
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.MAIL_CALL, sort: 'seat' });
  });

  test('empty-state Clear all in Mail Call restores matching rows and keeps View and sort', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);

    await chooseViewPreset(user, 'Mail Call');
    await setDesktopSort(user, 'Seat');
    await searchRoster(user, 'Nobody Matches');

    expect(await screen.findByText('No results found')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('name')).toBeNull();
    });
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(sortCombobox()).toHaveTextContent('Seat');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
    expect(rosterControlParam('sort')).toBe('seat');
    expect(screen.queryByText('No results found')).not.toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Mail Call view filters' })).toBeInTheDocument();
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.MAIL_CALL, sort: 'seat' });
  });

  test('desktop Clear all on Ops clears filters, keeps Ops selected, and omits view from the URL', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);

    expect(viewButton('Ops')).toHaveAttribute('aria-pressed', 'true');
    await setDesktopSort(user, 'Seat');
    await searchRoster(user, 'Ada');
    await user.click(within(rosterToolbar()).getByRole('combobox', { name: 'Bus' }));
    await user.click(await screen.findByRole('option', { name: 'Alpha Green' }));
    await waitFor(() => {
      expect(rosterControlParam('sort')).toBe('seat');
      expect(rosterControlParam('bus')).toBe('Alpha4');
    });
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('name')).toBeNull();
      expect(rosterControlParam('bus')).toBeNull();
    });
    expect(viewButton('Ops')).toHaveAttribute('aria-pressed', 'true');
    expect(sortCombobox()).toHaveTextContent('Seat');
    expect(rosterControlParam('view')).toBeNull();
    expect(rosterControlParam('sort')).toBe('seat');
    expect(within(rosterToolbar()).getByRole('textbox', { name: 'Search roster' })).toHaveValue('');
    expect(await screen.findByRole('link', { name: 'Bea Bravo' })).toBeInTheDocument();
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.OPS, sort: 'seat' });
  });

  test('reloading the flight after Clear all restores the preserved View and keeps filters cleared', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);

    await chooseViewPreset(user, 'Mail Call');
    await setDesktopSort(user, 'Seat');
    await searchRoster(user, 'Ada');
    await toggleNoGuardian(user);
    await waitFor(() => {
      expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
      expect(rosterControlParam('sort')).toBe('seat');
      expect(rosterControlParam('name')).toBe('Ada');
      expect(rosterControlParam('noGuardian')).toBe('1');
    });

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await waitFor(() => {
      expect(rosterControlParam('name')).toBeNull();
      expect(rosterControlParam('noGuardian')).toBeNull();
    });

    await remountRosterFromSavedControls();

    await waitFor(() => {
      expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
      expect(rosterControlParam('sort')).toBe('seat');
    });
    expect(viewButton('Mail Call')).toHaveAttribute('aria-pressed', 'true');
    expect(sortCombobox()).toHaveTextContent('Seat');
    expect(rosterControlParam('name')).toBeNull();
    expect(rosterControlParam('noGuardian')).toBeNull();
    expect(within(rosterToolbar()).getByRole('textbox', { name: 'Search roster' })).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Mail Call view filters' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
  });

  test('mobile 390px Clear all in Mail Call keeps View and sort while clearing filters', async () => {
    const user = userEvent.setup();
    await renderRoster(390);

    await chooseMobileView(user, 'Mail Call');
    await setMobileSort(user, 'Seat');
    await waitFor(() => {
      expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
      expect(rosterControlParam('sort')).toBe('seat');
    });

    await user.click(within(rosterToolbar()).getByRole('button', { name: 'No guardian' }));
    await waitFor(() => {
      expect(rosterControlParam('noGuardian')).toBe('1');
    });
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('noGuardian')).toBeNull();
    });
    expect(within(rosterToolbar()).getByRole('combobox', { name: 'View' })).toHaveTextContent('Mail Call');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.MAIL_CALL);
    expect(rosterControlParam('sort')).toBe('seat');

    const filters = await openMobileFilters(user);
    expect(within(filters).getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Seat');
    await closeMobileFilters(user);
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.MAIL_CALL, sort: 'seat' });
  });

  test('mobile Training Clear all restores Training type and Guardians focus defaults and keeps Training selected', async () => {
    const user = userEvent.setup();
    await renderRoster(390);

    await chooseMobileView(user, 'Training');
    await setMobileSort(user, 'Seat');
    await waitFor(() => {
      expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.TRAINING);
    });
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();

    const trainingContext = trainingViewContext();
    await user.click(within(trainingContext).getByRole('combobox', { name: 'Training type' }));
    await user.click(await screen.findByRole('option', { name: 'Main' }));
    await user.keyboard('{Escape}');
    await setGuardiansFocus(user, false);

    await waitFor(() => {
      expect(rosterControlParam('trainingTypes')).toBe('Main');
      expect(rosterControlParam('trainingFocus')).toBe('0');
    });
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('trainingTypes')).toBeNull();
      expect(rosterControlParam('trainingFocus')).toBeNull();
    });
    expect(within(rosterToolbar()).getByRole('combobox', { name: 'View' })).toHaveTextContent('Training');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.TRAINING);
    expect(rosterControlParam('sort')).toBe('seat');
    expect(within(trainingViewContext()).getByRole('combobox', { name: 'Training type' })).toHaveTextContent(
      'All types'
    );
    expect(within(trainingViewContext()).getByRole('button', { name: 'Guardians focus' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.TRAINING, sort: 'seat' });
  });

  test('desktop Clear all in Caller view keeps Caller selected after clearing bus and search', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);

    await chooseViewPreset(user, 'Caller');
    await setDesktopSort(user, 'Seat');
    await searchRoster(user, 'Ada');
    await user.click(within(rosterToolbar()).getByRole('combobox', { name: 'Bus' }));
    await user.click(await screen.findByRole('option', { name: 'Alpha Green' }));

    await waitFor(() => {
      expect(rosterControlParam('bus')).toBe('Alpha4');
    });

    mockReplace.mockClear();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(rosterControlParam('name')).toBeNull();
      expect(rosterControlParam('bus')).toBeNull();
    });
    expect(viewButton('Caller')).toHaveAttribute('aria-pressed', 'true');
    expect(sortCombobox()).toHaveTextContent('Seat');
    expect(rosterControlParam('view')).toBe(ACTIVITY_PRESETS.CALLER);
    expect(rosterControlParam('sort')).toBe('seat');
    expectClearAllKeptViewAndSort({ view: ACTIVITY_PRESETS.CALLER, sort: 'seat' });
  });
});
