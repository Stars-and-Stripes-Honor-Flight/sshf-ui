/**
 * Phase 1 (#330): Flight Details page structure — header, KPI strip, three tabs.
 */
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';

import {
  assignmentPayload,
  flightDetailsPayload,
  mockViewport,
} from '../test-fixtures/roster-screen-fixture';
import { openAssignmentsTab } from '../test-fixtures/flight-details-navigation';

import Page from '../page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-330' : null),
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

jest.setTimeout(15000);

async function renderLoaded(width) {
  mockViewport(width);
  localStorage.clear();
  api.getFlight.mockResolvedValue({
    _id: 'flight-330',
    _rev: '1-rev',
    type: 'Flight',
    name: 'Fall 2026 Flight',
    flight_date: '2026-10-17',
    capacity: 40,
    completed: false,
    stops: { alpha: ['BWI', 'DCA'], bravo: [] },
  });
  api.getFlightDetails.mockResolvedValue(flightDetailsPayload);
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);

  render(<Page />);
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
}

function expectThreeSectionTabs() {
  const tabs = screen.getByRole('tablist', { name: 'Flight details sections' });
  expect(within(tabs).getAllByRole('tab')).toHaveLength(3);
  expect(within(tabs).getByRole('tab', { name: /Roster/ })).toBeInTheDocument();
  expect(within(tabs).getByRole('tab', { name: /Assignments & Bus Check/ })).toBeInTheDocument();
  expect(within(tabs).getByRole('tab', { name: /Stops & Stats/ })).toBeInTheDocument();
  return tabs;
}

function concealedFromAssistiveTech(node) {
  return Boolean(node.closest('[hidden], [inert]'));
}

function expectSingleGlobalAction(name) {
  const tabs = screen.getByRole('tablist', { name: 'Flight details sections' });
  const matches = screen.getAllByRole('button', { name, hidden: true });
  expect(matches).toHaveLength(1);
  expect(matches[0].compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  screen.getAllByRole('tabpanel', { hidden: true }).forEach((panel) => {
    expect(within(panel).queryByRole('button', { name, hidden: true })).not.toBeInTheDocument();
  });
  return matches[0];
}

describe('Flight Details sections (#330 phase 1)', () => {
  test('organizes content into Roster, Assignments & Bus Check, and Stops & Stats tabs', async () => {
    await renderLoaded(1280);

    const tabs = expectThreeSectionTabs();
    expect(within(tabs).getByRole('tab', { name: /Roster/ })).toHaveAttribute('aria-selected', 'true');

    const rosterPanel = document.getElementById('flight-details-panel-roster');
    expect(rosterPanel).toBeVisible();
    expect(within(rosterPanel).getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(within(rosterPanel).queryByRole('button', { name: 'Fix Bus Mismatches', hidden: true })).not.toBeInTheDocument();

    expectSingleGlobalAction('Print guardian list');
    expectSingleGlobalAction('Flight packet');
    expectSingleGlobalAction('Export flight data');
    expectSingleGlobalAction('Complete Flight');
  });

  test('shows KPI tiles and shared seat capacity above the tabs on every tab', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    const summary = screen.getByRole('region', { name: 'Flight summary' });
    expect(within(summary).getByRole('group', { name: 'Veterans' })).toHaveTextContent('4');
    expect(within(summary).getByRole('group', { name: 'Guardians' })).toHaveTextContent('1');
    expect(within(summary).getByRole('group', { name: 'Crew' })).toHaveTextContent('1');
    expect(within(summary).getByRole('group', { name: 'Unpaired' })).toHaveTextContent('2');
    expect(within(summary).getByRole('button', { name: 'Bus mismatches' })).toHaveTextContent('2');
    expect(summary).toHaveTextContent(/filled/);

    await user.click(within(summary).getByRole('button', { name: 'Bus mismatches' }));
    expect(screen.getByRole('tab', { name: /Assignments & Bus Check/ })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('tab', { name: /Stops & Stats/ }));
    expect(screen.getByRole('region', { name: 'Flight summary' })).toBeVisible();
  });

  test('keeps assignment actions on the Assignments tab with mounted inactive panels', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    await openAssignmentsTab(user);
    const panel = document.getElementById('flight-details-panel-assignments');
    expect(panel).toBeVisible();
    await user.click(within(panel).getByRole('button', { name: 'Add Veterans from Waitlist' }));
    expect(await screen.findByRole('dialog', { name: 'Add Veterans from Waitlist' })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(within(panel).getByRole('button', { name: 'Fix Bus Mismatches' }));
    expect(await screen.findByRole('dialog', { name: 'Fix Bus Mismatches' })).toBeInTheDocument();

    const rosterWhileHidden = document.getElementById('flight-details-panel-roster');
    expect(concealedFromAssistiveTech(rosterWhileHidden)).toBe(true);
    expect(within(rosterWhileHidden).getByRole('link', { name: 'Ada Example', hidden: true })).toBeInTheDocument();
  });

  test('exposes a mobile flight actions menu on narrow viewports', async () => {
    const user = userEvent.setup();
    await renderLoaded(390);

    const menuButton = screen.getByRole('button', { name: 'Flight actions' });
    await user.click(menuButton);
    expect(screen.getByRole('menuitem', { name: 'Print guardian list' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Flight packet' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Export flight data…' })).toBeInTheDocument();
  });
});