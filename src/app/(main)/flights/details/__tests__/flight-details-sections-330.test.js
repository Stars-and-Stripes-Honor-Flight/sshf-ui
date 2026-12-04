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

describe('Flight Details sections (#330)', () => {
  test('splits the page into Roster, Assignments & Bus Check, and Exports & Actions', async () => {
    await renderLoaded(1280);

    const tabs = expectSectionTabs();
    expect(within(tabs).getByRole('tab', { name: 'Roster' })).toHaveAttribute('aria-selected', 'true');
    expect(within(tabs).getByRole('tab', { name: 'Assignments & Bus Check' })).toBeInTheDocument();
    expect(within(tabs).getByRole('tab', { name: 'Exports & Actions' })).toBeInTheDocument();

    const roster = screen.getByRole('tabpanel', { name: 'Roster' });
    expect(within(roster).getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(within(roster).queryByRole('button', { name: 'Add Veterans from Waitlist' })).not.toBeInTheDocument();
    expect(within(roster).queryByRole('button', { name: 'Fix Bus Mismatches' })).not.toBeInTheDocument();
    expect(within(roster).queryByRole('button', { name: 'Export flight data' })).not.toBeInTheDocument();
    expect(within(roster).queryByRole('button', { name: 'Complete Flight' })).not.toBeInTheDocument();
  });

  test('keeps veteran, guardian, mismatch, and unpaired counts visible on every tab', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    const summary = screen.getByRole('region', { name: 'Flight summary' });
    expect(within(summary).getByRole('group', { name: 'Veterans' })).toHaveTextContent('4');
    expect(within(summary).getByRole('group', { name: 'Guardians' })).toHaveTextContent('2');
    expect(within(summary).getByRole('group', { name: 'Bus mismatches' })).toHaveTextContent('2');
    expect(within(summary).getByRole('group', { name: 'Unpaired' })).toHaveTextContent('2');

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
    const panel = screen.getByRole('tabpanel', { name: 'Assignments & Bus Check' });

    await user.click(within(panel).getByRole('button', { name: 'Add Veterans from Waitlist' }));
    expect(await screen.findByRole('dialog', { name: 'Add Veterans from Waitlist' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await user.click(within(panel).getByRole('button', { name: 'Fix Bus Mismatches' }));
    expect(await screen.findByRole('dialog', { name: 'Fix Bus Mismatches' })).toBeInTheDocument();
    expect(screen.getByText(/Ned District/)).toBeInTheDocument();
  });

  test('keeps export and complete-flight actions on Exports & Actions', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    await user.click(screen.getByRole('tab', { name: 'Exports & Actions' }));
    const panel = screen.getByRole('tabpanel', { name: 'Exports & Actions' });

    expect(within(panel).getByRole('button', { name: 'Export flight data' })).toBeEnabled();
    await user.click(within(panel).getByRole('button', { name: 'Complete Flight' }));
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
