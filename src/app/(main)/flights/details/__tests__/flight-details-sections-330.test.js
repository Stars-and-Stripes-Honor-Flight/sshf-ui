/**
 * Failing tests for #330 — Flight Details sections and a scannable roster.
 *
 * Desktop target is 1280px. Mobile target is 390px.
 * Summary counts stay visible above the tabs. The roster itself is a short,
 * labeled readiness column (text, not color alone) and becomes stacked cards
 * on a phone.
 */
import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';

import {
  assignmentPayload,
  flightDetailsPayload,
  mockViewport,
} from '../test-fixtures/roster-screen-fixture';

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
  });
  api.getFlightDetails.mockResolvedValue(flightDetailsPayload);
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);

  render(<Page />);
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
}

function expectSectionTabs() {
  const tabs = screen.getByRole('tablist', { name: 'Flight details sections' });
  expect(within(tabs).getByRole('tab', { name: 'Roster' })).toBeInTheDocument();
  expect(within(tabs).getByRole('tab', { name: 'Assignments & Bus Check' })).toBeInTheDocument();
  expect(within(tabs).getByRole('tab', { name: 'Exports & Actions' })).toBeInTheDocument();
  return tabs;
}

/** Print, export, and complete live once, in the page header above the tabs. */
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

function concealedFromAssistiveTech(node) {
  return Boolean(node.closest('[hidden], [inert]'));
}

function expectTabPanelContract() {
  const tablist = screen.getByRole('tablist', { name: 'Flight details sections' });
  const names = ['Roster', 'Assignments & Bus Check', 'Exports & Actions'];
  const selected = names.filter((name) => (
    within(tablist).getByRole('tab', { name }).getAttribute('aria-selected') === 'true'
  ));
  expect(selected).toHaveLength(1);

  names.forEach((name) => {
    const tab = within(tablist).getByRole('tab', { name });
    expect(tab.id).toBeTruthy();
    const panelId = tab.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    const panel = document.getElementById(panelId);
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute('role', 'tabpanel');
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
    if (name === selected[0]) {
      expect(panel).toBeVisible();
      expect(panel).not.toHaveAttribute('hidden');
      expect(panel.closest('[inert]')).toBeNull();
    } else {
      expect(concealedFromAssistiveTech(panel)).toBe(true);
    }
  });
}

describe('Flight Details sections (#330)', () => {
  test('splits the page into Roster, Assignments & Bus Check, and Exports & Actions', async () => {
    await renderLoaded(1280);

    const tabs = expectSectionTabs();
    expect(within(tabs).getByRole('tab', { name: 'Roster' })).toHaveAttribute('aria-selected', 'true');
    expect(within(tabs).getByRole('tab', { name: 'Assignments & Bus Check' })).toBeInTheDocument();
    expect(within(tabs).getByRole('tab', { name: 'Exports & Actions' })).toBeInTheDocument();

    const roster = screen.getByRole('tabpanel', { name: 'Roster' });
    expect(within(roster).getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Fix Bus Mismatches', hidden: true })).not.toBeInTheDocument();
    expect(within(roster).queryByRole('button', { name: 'Add Veterans from Waitlist', hidden: true })).not.toBeInTheDocument();

    expectSingleGlobalAction('Print guardian list');
    expectSingleGlobalAction('Flight packet');
    expectSingleGlobalAction('Export flight data');
    expectSingleGlobalAction('Complete Flight');
    expect(screen.queryByRole('button', { name: 'Add Veterans from Waitlist' })).not.toBeInTheDocument();
    const addVeteran = screen.getByRole('button', { name: 'Add Veterans from Waitlist', hidden: true });
    expect(concealedFromAssistiveTech(addVeteran)).toBe(true);
    expectTabPanelContract();
  });

  test('keeps veteran, guardian, mismatch, and unpaired counts visible on every tab', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    const summary = screen.getByRole('region', { name: 'Flight summary' });
    expect(within(summary).getByRole('group', { name: 'Veterans' })).toHaveTextContent('4');
    expect(within(summary).getByRole('group', { name: 'Guardians' })).toHaveTextContent('2');
    expect(within(summary).getByRole('group', { name: 'Unpaired' })).toHaveTextContent('2');

    const mismatches = within(summary).queryByRole('button', { name: /Bus mismatches/ })
      || within(summary).queryByRole('link', { name: /Bus mismatches/ });
    expect(mismatches).toHaveTextContent('2');
    await user.click(mismatches);
    expect(screen.getByRole('tab', { name: 'Assignments & Bus Check' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Assignments & Bus Check' })).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Exports & Actions' }));

    expect(screen.getByRole('region', { name: 'Flight summary' })).toBeVisible();
    expect(screen.getByRole('heading', { name: /Fall 2026 Flight/ })).toBeVisible();
  });

  test('shows one text readiness label per roster row, and the bus color name', async () => {
    await renderLoaded(1280);

    const roster = screen.getByRole('tabpanel', { name: 'Roster' });
    expect(within(roster).getByRole('columnheader', { name: 'Readiness' })).toBeInTheDocument();

    const ada = within(roster).getByRole('row', { name: /Ada Example/ });
    expect(within(ada).getByText('Ready')).toBeVisible();
    expect(within(ada).getByText('Alpha Green')).toBeVisible();
    expect(within(ada).queryByText('OK')).not.toBeInTheDocument();

    const uma = within(roster).getByRole('row', { name: /Uma Unpaired/ });
    expect(within(uma).getByText('Needs guardian')).toBeVisible();
    expect(within(uma).queryByText('+1')).not.toBeInTheDocument();

    const ned = within(roster).getByRole('row', { name: /Ned District/ });
    expect(within(ned).getByText('Bus mismatch')).toBeVisible();

    const ida = within(roster).getByRole('row', { name: /Ida Issue/ });
    expect(within(ida).getByText('Needs guardian')).toBeVisible();
    expect(within(ida).getByText('+1')).toBeVisible();
    expect(within(ida).queryByText('Bus mismatch')).not.toBeInTheDocument();
  });

  test('keeps assignment and bus-mismatch actions working on their own tab', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    await user.click(screen.getByRole('tab', { name: 'Assignments & Bus Check' }));
    expectTabPanelContract();
    const panel = screen.getByRole('tabpanel', { name: 'Assignments & Bus Check' });
    expect(panel).toBeVisible();
    const rosterWhileAssignments = screen.getByRole('tabpanel', { name: 'Roster', hidden: true });
    expect(concealedFromAssistiveTech(rosterWhileAssignments)).toBe(true);
    expect(within(rosterWhileAssignments).getByRole('link', { name: 'Ada Example', hidden: true })).toBeInTheDocument();

    const addButtons = screen.getAllByRole('button', { name: 'Add Veterans from Waitlist', hidden: true });
    expect(addButtons).toHaveLength(1);
    await user.click(within(panel).getByRole('button', { name: 'Add Veterans from Waitlist' }));
    expect(await screen.findByRole('dialog', { name: 'Add Veterans from Waitlist' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    const fixButtons = screen.getAllByRole('button', { name: 'Fix Bus Mismatches', hidden: true });
    expect(fixButtons).toHaveLength(1);
    expect(within(panel).getByRole('button', { name: 'Fix Bus Mismatches' })).toBe(fixButtons[0]);
    expect(within(screen.getByRole('tabpanel', { name: 'Roster', hidden: true })).queryByRole('button', { name: 'Fix Bus Mismatches', hidden: true })).not.toBeInTheDocument();

    await user.click(fixButtons[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Fix Bus Mismatches' });
    expect(within(dialog).getByText(/Ned District/)).toBeInTheDocument();
    const roster = screen.getByRole('tabpanel', { name: 'Roster', hidden: true });
    expect(within(roster).getByRole('link', { name: 'Ned District', hidden: true })).toBeInTheDocument();
  });

  test('keeps print, export, and complete flight once in the page header', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    await user.click(screen.getByRole('tab', { name: 'Exports & Actions' }));
    const panel = screen.getByRole('tabpanel', { name: 'Exports & Actions' });

    expect(within(panel).queryByRole('button', { name: 'Export flight data', hidden: true })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Complete Flight', hidden: true })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Print guardian list', hidden: true })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Flight packet', hidden: true })).not.toBeInTheDocument();

    const complete = expectSingleGlobalAction('Complete Flight');
    expect(complete).toBeEnabled();
    await user.click(complete);
    expect(await screen.findByRole('dialog', { name: 'Complete Flight' })).toBeInTheDocument();
  });

  test('uses stacked roster cards at 390px and a table at 1280px', async () => {
    await renderLoaded(390);

    expectSectionTabs();
    const roster = screen.getByRole('tabpanel', { name: 'Roster' });
    const cards = within(roster).getByRole('list', { name: 'Roster' });
    const adaCard = within(cards).getByRole('article', { name: /Ada Example/ });
    expect(within(adaCard).getByText('Ready')).toBeVisible();
    expect(within(roster).queryByRole('table')).not.toBeInTheDocument();
    expect(within(adaCard).getByText('Alpha Green')).toBeVisible();
    within(adaCard).getAllByRole('link').forEach((control) => {
      expect(control).toHaveAttribute('data-tap-target', '44');
    });
    const idaCard = within(cards).getByRole('article', { name: /Ida Issue/ });
    expect(within(idaCard).getByText('Needs guardian')).toBeVisible();
    expect(within(idaCard).getByText('+1')).toBeVisible();

    const summary = screen.getByRole('region', { name: 'Flight summary' });
    expect(['row', '2x2']).toContain(summary.getAttribute('data-layout'));
    expect(summary.compareDocumentPosition(roster) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    cleanup();
    mockViewport(1280);
    render(<Page />);
    expectSectionTabs();
    const desktopRoster = await screen.findByRole('tabpanel', { name: 'Roster' });
    expect(within(desktopRoster).getByRole('table')).toBeInTheDocument();
    expect(within(desktopRoster).queryByRole('list', { name: 'Roster' })).not.toBeInTheDocument();
  });
});
