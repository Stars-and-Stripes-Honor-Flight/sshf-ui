/**
 * Failing tests for #215 — flight-scoped issue-type chips.
 *
 * Chips are single-select, built from getPairStatusIssues() labels that are
 * actually on this flight, with counts, highest count first (label A–Z on a tie).
 * No Guardian is one of those chips. Narrow widths collapse the rest into "+N more".
 * The choice is stored per flight as issueTypeFilter. Issues | All counts use the
 * same issue list, so a person with no bus is included only when a chip type matches.
 */
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';

import {
  assignmentPayload,
  expectBefore,
  flightDetailsPayload,
  guardian,
  mockViewport,
  rosterPairs,
  veteran,
} from '../test-fixtures/roster-screen-fixture';

import Page from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-215' : null),
  }),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    runReport: jest.fn(),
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

jest.setTimeout(20000);

const STORAGE_KEY = 'sshf.flightRosterControls.v1.flight-215';

function pair(id, people) {
  return {
    pairId: id,
    busMismatch: false,
    missingPairedPerson: false,
    people,
  };
}

function trainedGuardian(id, overrides) {
  return guardian({
    id,
    name_first: 'G',
    name_last: id,
    ...overrides,
  });
}

/** Seven issue types, counts 7 down to 1, so desktop keeps six and mobile keeps two. */
function manyIssuePairs() {
  const pairs = [];

  for (let index = 1; index <= 7; index += 1) {
    pairs.push(
      pair(`unconfirmed-${index}`, [
        veteran({
          id: `vet-unconfirmed-${index}`,
          name_first: 'Unconfirmed',
          name_last: String(index),
          confirmed: false,
          mail_call_received: true,
        }),
        trainedGuardian(`grd-unconfirmed-${index}`),
      ])
    );
  }

  for (let index = 1; index <= 6; index += 1) {
    pairs.push(
      pair(`training-${index}`, [
        veteran({
          id: `vet-training-${index}`,
          name_first: 'Training',
          name_last: String(index),
          mail_call_received: true,
        }),
        trainedGuardian(`grd-training-${index}`, {
          training: '',
          training_complete: false,
        }),
      ])
    );
  }

  for (let index = 1; index <= 5; index += 1) {
    pairs.push(
      pair(`medical-form-${index}`, [
        veteran({
          id: `vet-form-${index}`,
          name_first: 'Form',
          name_last: String(index),
          medical_form: false,
          mail_call_received: true,
        }),
        trainedGuardian(`grd-form-${index}`),
      ])
    );
  }

  for (let index = 1; index <= 4; index += 1) {
    pairs.push(
      pair(`grd-confirm-${index}`, [
        veteran({
          id: `vet-grd-confirm-${index}`,
          name_first: 'GuardianConfirm',
          name_last: String(index),
          mail_call_received: true,
        }),
        trainedGuardian(`grd-confirm-${index}`, { confirmed: false }),
      ])
    );
  }

  for (let index = 1; index <= 3; index += 1) {
    pairs.push(
      pair(`no-bus-${index}`, [
        veteran({
          id: `vet-no-bus-${index}`,
          name_first: 'Nobus',
          name_last: String(index),
          bus: 'None',
          mail_call_received: true,
        }),
        trainedGuardian(`grd-no-bus-${index}`),
      ])
    );
  }

  for (let index = 1; index <= 2; index += 1) {
    pairs.push(
      pair(`no-guardian-${index}`, [
        veteran({
          id: `vet-no-guardian-${index}`,
          name_first: 'Solo',
          name_last: String(index),
        }),
      ])
    );
  }

  pairs.push(
    pair('medical-level-1', [
      veteran({
        id: 'vet-level',
        name_first: 'Level',
        name_last: 'Missing',
        medical_level: '',
        mail_call_received: true,
      }),
      trainedGuardian('grd-level'),
    ])
  );

  return pairs;
}

const DESKTOP_CHIP_NAMES = [
  'Vet Not Confirmed (7)',
  'Grd Training (6)',
  'Vet Medical Form (5)',
  'Grd Not Confirmed (4)',
  'Vet No Bus (3)',
  'No Guardian (2)',
];

function primeApi(pairs = rosterPairs) {
  api.getFlight.mockResolvedValue({
    _id: 'flight-215',
    _rev: '1-rev',
    type: 'Flight',
    name: 'Fall 2026 Flight',
    flight_date: '2026-10-17',
    capacity: 40,
    completed: false,
  });
  api.getFlightDetails.mockResolvedValue({
    ...flightDetailsPayload,
    pairs,
  });
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);
}

async function renderLoaded(width = 1280, { pairs = rosterPairs, beforeRender } = {}) {
  mockViewport(width);
  localStorage.clear();
  if (beforeRender) {
    beforeRender();
  }
  primeApi(pairs);
  render(<Page />);
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
}

function chip(name) {
  return screen.queryByRole('button', { name });
}

function savedControls() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

describe('Flight Details issue-type chips (#215)', () => {
  test('shows only issue types on this flight, with counts, highest first', async () => {
    await renderLoaded();

    expect(chip('No guardian')).not.toBeInTheDocument();
    expect(chip(/^No Guardian \(2\)/)).toBeInTheDocument();
    expect(chip(/^Bus Mismatch \(2\)/)).toBeInTheDocument();
    expect(chip(/^Grd Training/)).not.toBeInTheDocument();
    expect(chip(/^\+\d+ more$/)).not.toBeInTheDocument();

    const mismatch = chip(/^Bus Mismatch \(2\)/);
    const noGuardian = chip(/^No Guardian \(2\)/);
    expect(mismatch).toHaveAttribute('aria-pressed', 'false');
    expect(noGuardian).toHaveAttribute('aria-pressed', 'false');
    expectBefore(mismatch, noGuardian);

    const scope = within(screen.getByRole('toolbar', { name: 'Roster controls' })).getByRole('group', {
      name: 'Roster scope',
    });
    expect(within(scope).getByRole('button', { name: /^Issues/ })).toHaveTextContent(/Issues\s*3/);
    expect(within(scope).getByRole('button', { name: /^All/ })).toHaveTextContent(/All\s*4/);
  });

  test('omits the No Guardian chip when every veteran has a guardian', async () => {
    await renderLoaded(1280, { pairs: rosterPairs.filter((entry) => entry.pairId === 'ready' || entry.pairId === 'mismatch') });

    expect(chip(/^No Guardian/)).not.toBeInTheDocument();
    expect(chip('No guardian')).not.toBeInTheDocument();
    expect(chip(/^Bus Mismatch \(1\)/)).toBeInTheDocument();
  });

  test('selects one chip at a time, filters to that issue, and clears when the chip is tapped again', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.click(chip(/^No Guardian \(2\)/));

    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^Bus Mismatch \(2\)/)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/Showing 2 veterans with No Guardian/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ida Issue' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();

    await user.click(chip(/^Bus Mismatch \(2\)/));

    expect(chip(/^Bus Mismatch \(2\)/)).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/Showing 2 veterans with Bus Mismatch/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ida Issue' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Uma Unpaired' })).not.toBeInTheDocument();

    await user.click(chip(/^Bus Mismatch \(2\)/));

    expect(chip(/^Bus Mismatch \(2\)/)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.queryByText(/veterans with Bus Mismatch/)).not.toBeInTheDocument();
  });

  test('Clear in the result strip resets the selected chip', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await user.click(chip(/^No Guardian \(2\)/));
    expect(screen.getByText(/Showing 2 veterans with No Guardian/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.queryByText(/veterans with No Guardian/)).not.toBeInTheDocument();
    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
  });

  test('remembers the selected chip per flight and migrates noGuardianOnly', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280, {
      beforeRender() {
        localStorage.setItem(
          'sshf.flightRosterControls.v1.flight-other',
          JSON.stringify({ version: 1, issueTypeFilter: 'Grd Training' })
        );
      },
    });

    const noGuardian = chip(/^No Guardian \(2\)/);
    expect(noGuardian).toBeInTheDocument();
    await user.click(noGuardian);

    await waitFor(() => {
      expect(savedControls().issueTypeFilter).toBe('No Guardian');
      expect(savedControls()).not.toHaveProperty('noGuardianOnly');
    });
    expect(JSON.parse(localStorage.getItem('sshf.flightRosterControls.v1.flight-other')).issueTypeFilter).toBe(
      'Grd Training'
    );
  });

  test('opens a flight with a stored noGuardianOnly true on the No Guardian chip', async () => {
    await renderLoaded(1280, {
      beforeRender() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, noGuardianOnly: true }));
      },
    });

    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(savedControls().issueTypeFilter).toBe('No Guardian');
    });
  });

  test('clears a saved issue type that is no longer on the flight', async () => {
    await renderLoaded(1280, {
      beforeRender() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, issueTypeFilter: 'Grd Training' }));
      },
    });

    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
    expect(chip(/^Bus Mismatch \(2\)/)).toHaveAttribute('aria-pressed', 'false');
    await waitFor(() => {
      expect(savedControls()).toHaveProperty('issueTypeFilter', '');
    });
  });

  test('keeps the Issues count aligned with chip types when a bus-less non-roster person is on the flight', async () => {
    const user = userEvent.setup();
    const stray = pair('stray', [
      {
        type: 'Volunteer',
        name_first: 'Sam',
        name_last: 'Stray',
        bus: 'None',
      },
    ]);
    const noBusVeteran = pair('nobus-vet', [
      veteran({
        id: 'vet-nora',
        name_first: 'Nora',
        name_last: 'Nobus',
        bus: 'None',
        mail_call_received: true,
      }),
      trainedGuardian('grd-nora'),
    ]);

    await renderLoaded(1280, { pairs: [...rosterPairs, stray, noBusVeteran] });

    const scope = within(screen.getByRole('toolbar', { name: 'Roster controls' })).getByRole('group', {
      name: 'Roster scope',
    });
    expect(within(scope).getByRole('button', { name: /^Issues/ })).toHaveTextContent(/Issues\s*4/);
    expect(chip(/^Vet No Bus \(1\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sam Stray' })).toBeInTheDocument();

    await user.click(within(scope).getByRole('button', { name: /^Issues/ }));

    expect(screen.getByRole('link', { name: 'Nora Nobus' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sam Stray' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 4/)).toBeInTheDocument();
  });

  test('collapses overflow chips into +N more on a narrow width and reveals them', async () => {
    const user = userEvent.setup();
    const pairs = manyIssuePairs();
    await renderLoaded(1280, { pairs });

    DESKTOP_CHIP_NAMES.forEach((name, index) => {
      expect(chip(name)).toBeInTheDocument();
      if (index > 0) {
        expectBefore(chip(DESKTOP_CHIP_NAMES[index - 1]), chip(name));
      }
    });
    expect(chip('Vet Medical Level (1)')).not.toBeInTheDocument();
    expect(chip('+1 more')).toBeInTheDocument();

    await user.click(chip('+1 more'));
    expect(chip('Vet Medical Level (1)')).toBeInTheDocument();
  });

  test('shows two chips and +5 more at 390px', async () => {
    await renderLoaded(390, { pairs: manyIssuePairs() });

    expect(chip('Vet Not Confirmed (7)')).toBeInTheDocument();
    expect(chip('Grd Training (6)')).toBeInTheDocument();
    expect(chip('Vet Medical Form (5)')).not.toBeInTheDocument();
    expect(chip('No Guardian (2)')).not.toBeInTheDocument();
    expect(chip('+5 more')).toBeInTheDocument();
  });
});
