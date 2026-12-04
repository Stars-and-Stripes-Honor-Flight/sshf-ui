/**
 * Failing tests for #215 — flight-scoped issue-type chips.
 *
 * Chips are single-select, built from getPairStatusIssues() labels that are
 * actually on this flight, with counts, highest count first (label A–Z on a tie).
 * No Guardian is one of those chips. maxVisible collapses the rest into "+N more".
 * visibleChipLimit(width) is 2 below 600px, 4 from 600px through 1199px, and 6 from 1200px up.
 * The choice is stored per flight as issueTypeFilter. Issues | All counts use the
 * same issue list, so a person with no bus is included only when a chip type matches.
 */
import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { RosterResultStrip } from '@/components/main/flight/roster-result-strip';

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

const OVERFLOW_ISSUE_TYPES = [
  { label: 'Vet Not Confirmed', count: 7 },
  { label: 'Grd Training', count: 6 },
  { label: 'Vet Medical Form', count: 5 },
  { label: 'Grd Not Confirmed', count: 4 },
  { label: 'Vet No Bus', count: 3 },
  { label: 'No Guardian', count: 2 },
  { label: 'Vet Medical Level', count: 1 },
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

function issueTypeGroup() {
  return screen.getByRole('group', { name: 'Issue types' });
}

function chip(name) {
  return within(issueTypeGroup()).getByRole('button', { name });
}

function queryChip(name) {
  const group = screen.queryByRole('group', { name: 'Issue types' });
  if (!group) {
    return null;
  }
  return within(group).queryByRole('button', { name });
}

function renderIssueTypes({ maxVisible, onIssueTypeFilterChange = jest.fn() }) {
  render(
    <RosterResultStrip
      filteredCount={28}
      onClear={jest.fn()}
      busFilter="all"
      onBusFilterClear={jest.fn()}
      crewFilter="all"
      onCrewFilterClear={jest.fn()}
      assignedCallerFilter="all"
      onCallerFilterClear={jest.fn()}
      issueTypes={OVERFLOW_ISSUE_TYPES}
      maxVisible={maxVisible}
      issueTypeFilter=""
      onIssueTypeFilterChange={onIssueTypeFilterChange}
    />
  );
  return onIssueTypeFilterChange;
}

function savedControls() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

describe('Flight Details issue-type chips (#215)', () => {
  test('shows only issue types on this flight, with counts, highest first', async () => {
    await renderLoaded();

    expect(screen.queryByRole('button', { name: 'No guardian' })).not.toBeInTheDocument();
    expect(chip(/^No Guardian \(2\)/)).toBeInTheDocument();
    expect(chip(/^Bus Mismatch \(2\)/)).toBeInTheDocument();
    expect(queryChip(/^Grd Training/)).not.toBeInTheDocument();
    expect(queryChip(/^\+\d+ more$/)).not.toBeInTheDocument();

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

    expect(queryChip(/^No Guardian/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'No guardian' })).not.toBeInTheDocument();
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

    await user.click(within(issueTypeGroup()).getByRole('button', { name: 'Clear' }));

    expect(screen.queryByText(/veterans with No Guardian/)).not.toBeInTheDocument();
    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
  });

  test('saves the selected chip on this flight only', async () => {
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

  test('with maxVisible 6, collapses the rest into +1 more and the revealed chip can be selected', async () => {
    const user = userEvent.setup();
    const onIssueTypeFilterChange = renderIssueTypes({ maxVisible: 6 });

    expect(chip('Vet Not Confirmed (7)')).toBeInTheDocument();
    expect(chip('No Guardian (2)')).toBeInTheDocument();
    expect(queryChip('Vet Medical Level (1)')).not.toBeInTheDocument();

    await user.click(chip('+1 more'));

    await user.click(chip('Vet Medical Level (1)'));
    expect(onIssueTypeFilterChange).toHaveBeenCalledWith('Vet Medical Level');
  });

  test('with maxVisible 2, collapses the rest into +5 more and the revealed chip can be selected', async () => {
    const user = userEvent.setup();
    const onIssueTypeFilterChange = renderIssueTypes({ maxVisible: 2 });

    expect(chip('Vet Not Confirmed (7)')).toBeInTheDocument();
    expect(chip('Grd Training (6)')).toBeInTheDocument();
    expect(queryChip('Vet Medical Form (5)')).not.toBeInTheDocument();
    expect(queryChip('No Guardian (2)')).not.toBeInTheDocument();

    await user.click(chip('+5 more'));

    await user.click(chip('No Guardian (2)'));
    expect(onIssueTypeFilterChange).toHaveBeenCalledWith('No Guardian');
  });

  test('issue-type chips are at least 44px tall on a phone', async () => {
    await renderLoaded(390);

    const button = chip(/^No Guardian \(2\)/);
    expect(button.style.minHeight).toBe('');
    const styles = window.getComputedStyle(button);
    const token = Number.parseFloat(styles.getPropertyValue('--Button-minHeight'));
    const minHeight = Number.parseFloat(styles.minHeight);
    expect(token >= 44 || minHeight >= 44).toBe(true);
  });

  test('reselects a saved No Guardian filter when the page is opened again', async () => {
    await renderLoaded(1280, {
      beforeRender() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, issueTypeFilter: 'No Guardian' }));
      },
    });

    cleanup();
    render(<Page />);
    expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();

    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ida Issue' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
  });

  test('keeps a selected chip when switching between Issues and All', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const scope = within(screen.getByRole('toolbar', { name: 'Roster controls' })).getByRole('group', {
      name: 'Roster scope',
    });
    await user.click(within(scope).getByRole('button', { name: /^Issues/ }));
    await user.click(chip(/^No Guardian \(2\)/));

    expect(within(scope).getByRole('button', { name: /^Issues/ })).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();

    await user.click(within(scope).getByRole('button', { name: /^All/ }));

    expect(within(scope).getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^No Guardian \(2\)/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
  });
});
