/**
 * Tests for #215 — issue-type filter in roster Filters (URL state, not chips).
 */
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { collectFlightIssueTypeOptions, filterPairs, getPairStatusIssues } from '@/components/main/flight/roster-helpers';

import {
  assignmentPayload,
  flightDetailsPayload,
  mockViewport,
  readyPair,
  resetRosterTestIsolation,
  rosterPairs,
} from '../test-fixtures/roster-screen-fixture';

import Page from '../page';
import {
  FlightDetailsPageUnderTest,
  rosterControlParam,
  rosterUrlHas,
} from '@/test/flight-details-navigation-mock';

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  return createFlightDetailsNavigationMock('flight-215');
});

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

async function renderRoster(width = 1280) {
  mockViewport(width);
  localStorage.clear();
  primeApi();
  render(<FlightDetailsPageUnderTest Page={Page} />);
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
}

function rosterLinks() {
  const roster = screen.getByRole('tabpanel', { name: 'Roster' });
  return within(roster).getAllByRole('link').map((link) => link.textContent);
}

async function openFilters(user) {
  const existing = screen.queryByRole('dialog', { name: 'Filters' });
  if (existing) {
    return existing;
  }
  const bar = screen.getByRole('toolbar', { name: 'Roster toolbar' });
  const filters = within(bar).getAllByRole('button', { name: /^Filters/ });
  await user.click(filters[filters.length - 1]);
  return screen.findByRole('dialog', { name: 'Filters' });
}

describe('Flight Details issue-type filter (#215)', () => {
  beforeEach(() => {
    resetRosterTestIsolation('flight-215');
  });

  afterEach(() => {
    resetRosterTestIsolation('flight-215');
  });

  test('collectFlightIssueTypeOptions counts issues on this flight only', () => {
    const options = collectFlightIssueTypeOptions(rosterPairs);
    const ids = new Set(options.map((option) => option.id));
    for (const pair of rosterPairs) {
      for (const issue of getPairStatusIssues(pair)) {
        expect(ids.has(issue.id)).toBe(true);
      }
    }
    expect(options.find((option) => option.id === 'busMismatch')?.count).toBe(2);
    expect(options.find((option) => option.id === 'noGuardian')?.count).toBe(2);
    expect(options.every((option, index, list) => index === 0 || list[index - 1].count >= option.count)).toBe(true);
  });

  test('filterPairs keeps pairs that have the selected issue id', () => {
    const busMismatch = filterPairs(rosterPairs, { issueTypeFilter: 'busMismatch' }).map((pair) => pair.pairId);
    expect(busMismatch).toEqual(expect.arrayContaining(['mismatch', 'two-problems']));
    expect(busMismatch).not.toContain('ready');

    const noGuardian = filterPairs(rosterPairs, { issueTypeFilter: 'noGuardian' }).map((pair) => pair.pairId);
    expect(noGuardian.sort()).toEqual(['two-problems', 'unpaired'].sort());
  });

  test('lists issue types with counts in Filters and commits issue to the URL', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);
    const filters = await openFilters(user);
    const issueSelect = within(filters).getByRole('combobox', { name: 'Issue type' });
    await user.click(issueSelect);
    expect(screen.getByRole('option', { name: 'Bus Mismatch (2)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'No Guardian (2)' })).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'No Guardian (2)' }));

    await waitFor(() => {
      expect(rosterUrlHas('issue', 'noGuardian')).toBe(true);
      expect(screen.getByText(/Showing 2 of 4 pairs/)).toBeInTheDocument();
    });
  });

  test('works from the mobile Filters sheet and shows a removable chip', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    const filters = await openFilters(user);
    await user.click(within(filters).getByRole('combobox', { name: 'Issue type' }));
    await user.click(screen.getByRole('option', { name: 'Bus Mismatch (2)' }));
    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(rosterControlParam('issue')).toBe('busMismatch');
    });
    expect(screen.getByRole('button', { name: 'Remove filter Issue: Bus Mismatch' })).toBeInTheDocument();
    expect(rosterLinks().sort()).toEqual(['Dana District', 'Ida Issue', 'Ned District'].sort());
  });

  test('combines with Issues scope without clearing status from the URL', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);
    const toolbar = screen.getByRole('toolbar', { name: 'Roster toolbar' });
    await user.click(within(toolbar).getByRole('button', { name: /^Issues/ }));
    await waitFor(() => {
      expect(rosterControlParam('status')).toBe('issues');
    });

    const filters = await openFilters(user);
    await user.click(within(filters).getByRole('combobox', { name: 'Issue type' }));
    await user.click(screen.getByRole('option', { name: 'Bus Mismatch (2)' }));

    await waitFor(() => {
      expect(rosterControlParam('status')).toBe('issues');
      expect(rosterControlParam('issue')).toBe('busMismatch');
    });
    await waitFor(() => {
      expect(screen.getByText(/Showing 2 of 4 pairs/)).toBeInTheDocument();
    });
  });

  test('clears issue type from Reset in Filters and from Clear all', async () => {
    const user = userEvent.setup();
    await renderRoster(1280);
    let filters = await openFilters(user);
    await user.click(within(filters).getByRole('combobox', { name: 'Issue type' }));
    await user.click(screen.getByRole('option', { name: 'No Guardian (2)' }));
    await waitFor(() => expect(rosterUrlHas('issue', 'noGuardian')).toBe(true));

    filters = await openFilters(user, 1280);
    await user.click(within(filters).getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(rosterControlParam('issue')).toBeNull());

    filters = await openFilters(user, 1280);
    await user.click(within(filters).getByRole('combobox', { name: 'Issue type' }));
    await user.click(screen.getByRole('option', { name: 'Bus Mismatch (2)' }));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(rosterControlParam('issue')).toBe('busMismatch'));

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await waitFor(() => expect(rosterControlParam('issue')).toBeNull());
  });

  test('omits the issue-type control when the flight has no readiness issues', async () => {
    const user = userEvent.setup();
    mockViewport(1280);
    localStorage.clear();
    primeApi([readyPair]);
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
    const filters = await openFilters(user);
    expect(within(filters).queryByRole('combobox', { name: 'Issue type' })).not.toBeInTheDocument();
  });
});