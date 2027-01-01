/**
 * Follow-up for #219: Training Check-In Mode should show one desktop print action.
 * People here are fictional.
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
import { chooseViewPreset } from '../test-fixtures/roster-toolbar-interaction';

import Page from '../page';
import {
  FlightDetailsPageUnderTest,
  resetFlightDetailsNavigationMock,
} from '@/test/flight-details-navigation-mock';

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  return createFlightDetailsNavigationMock('flight-219-print');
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

jest.setTimeout(15000);

function primeApi() {
  api.getFlight.mockResolvedValue({
    _id: 'flight-219-print',
    _rev: '1-rev',
    type: 'Flight',
    name: 'Fall 2026 Flight',
    flight_date: '2026-10-17',
    capacity: 40,
    completed: false,
  });
  api.getFlightDetails.mockResolvedValue(flightDetailsPayload);
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);
}

async function renderLoaded(width = 1280) {
  mockViewport(width);
  localStorage.clear();
  resetFlightDetailsNavigationMock('flight-219-print');
  primeApi();
  render(
    <FlightDetailsPageUnderTest Page={Page} />
  );
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
}

describe('Training Check-In print actions (#219)', () => {
  test('shows exactly one Print guardian list button on desktop Training Check-In, next to Session', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    await chooseViewPreset(user, 'Training');
    await screen.findByRole('combobox', { name: 'Session' });

    const printButtons = screen.getAllByRole('button', { name: 'Print guardian list' });
    expect(printButtons).toHaveLength(1);

    const session = screen.getByRole('combobox', { name: 'Session' });
    expect(session.compareDocumentPosition(printButtons[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Flight packet' })).toBeInTheDocument();
  });

  test('keeps the header Print guardian list action on other desktop roster views', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    expect(screen.getByRole('button', { name: 'Print guardian list' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Session' })).not.toBeInTheDocument();

    await chooseViewPreset(user, 'Training');
    await screen.findByRole('combobox', { name: 'Session' });

    await chooseViewPreset(user, 'Mail Call');
    expect(screen.queryByRole('combobox', { name: 'Session' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Print guardian list' })).toBeInTheDocument();
  });

  test('keeps the mobile header overflow Print guardian list action in Training Check-In', async () => {
    const user = userEvent.setup();
    await renderLoaded(390);

    const bar = screen.getByRole('toolbar', { name: 'Roster toolbar' });
    await user.click(within(bar).getByRole('combobox', { name: 'View' }));
    await user.click(await screen.findByRole('option', { name: 'Training' }));
    const session = await screen.findByRole('combobox', { name: 'Session' });
    const sessionRow = session.closest('.MuiFormControl-root')?.parentElement;

    expect(sessionRow).toBeTruthy();
    expect(within(sessionRow).queryByRole('button', { name: 'Print guardian list' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Flight actions' }));
    expect(screen.getByRole('menuitem', { name: 'Print guardian list' })).toBeInTheDocument();
  });
});
