import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { pdf } from '@react-pdf/renderer';

import { api } from '@/lib/api';
import { getFlightsSorted } from '@/lib/flights';
import { downloadFlightRosterCSV } from '@/lib/exports';

import { flightPacketFixture, reportCatalogFixture } from '@/components/main/reports/__fixtures__/flight-packet-fixture';

jest.mock('@/lib/api', () => ({
  api: {
    listReports: jest.fn(),
    runReport: jest.fn(),
  },
}));

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn(),
  formatFlightNameForDisplay: (name) => name,
}));

jest.mock('@/lib/exports', () => ({
  downloadFlightRosterCSV: jest.fn(),
}));

jest.mock('@react-pdf/renderer', () => ({
  pdf: jest.fn(() => ({ toBlob: jest.fn().mockResolvedValue(new Blob(['pdf'])) })),
  Document: () => null,
  Page: () => null,
  View: () => null,
  Text: () => null,
  StyleSheet: { create: (styles) => styles },
  Font: { register: jest.fn() },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const flights = [
  { _id: 'flight-214', name: 'May 2026' },
  { _id: 'flight-100', name: 'October 2025' },
];

function renderPage() {
  const Page = require('../page').default;
  return render(<Page />);
}

async function chooseFlightAndReport(user, reportTitle = 'Flight Packet') {
  await user.click(await screen.findByRole('combobox', { name: 'Report' }));
  await user.click(screen.getByRole('option', { name: reportTitle }));
  await user.click(screen.getByRole('combobox', { name: 'Flight' }));
  await user.click(screen.getByRole('option', { name: 'May 2026' }));
}

describe('Reports page', () => {
  beforeEach(() => {
    api.listReports.mockResolvedValue(reportCatalogFixture);
    api.runReport.mockResolvedValue(flightPacketFixture);
    getFlightsSorted.mockResolvedValue(flights);
    pdf.mockClear();
    downloadFlightRosterCSV.mockResolvedValue(undefined);
  });

  test('lists catalog titles from listReports', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('combobox', { name: 'Report' }));

    expect(screen.getByRole('option', { name: 'Flight Packet' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Meal Needs' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Future Tour' })).toBeInTheDocument();
    expect(api.listReports).toHaveBeenCalled();
  });

  test('uses the flight document id as the flight option value', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('combobox', { name: 'Flight' }));

    expect(screen.getByRole('option', { name: 'May 2026' })).toHaveAttribute('data-value', 'flight-214');
  });

  test('disables download for a catalog report that is not flight-packet', async () => {
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user, 'Meal Needs');

    expect(screen.getByRole('button', { name: /download pdf/i })).toBeDisabled();
  });

  test('disables download and explains when the report param is not flightId', async () => {
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user, 'Future Tour');

    expect(screen.getByRole('button', { name: /download pdf/i })).toBeDisabled();
    expect(screen.getByText(/cannot be run from this page yet/i)).toBeInTheDocument();
  });

  test('downloads the flight packet for the selected flight id and does not call exports', async () => {
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user);

    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    await waitFor(() => {
      expect(api.runReport).toHaveBeenCalledWith('flight-packet', { flightId: 'flight-214' });
    });
    expect(pdf).toHaveBeenCalled();
    expect(downloadFlightRosterCSV).not.toHaveBeenCalled();
  });

  test('shows report warnings in an alert', async () => {
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Alex Example is paired on two buses');
    expect(alert.className).toMatch(/Warning/);
  });

  test('shows an info note and does not download when the report has no sections', async () => {
    api.runReport.mockResolvedValue({ ...flightPacketFixture, sections: [], warnings: [] });
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.className).toMatch(/Info/);
    expect(pdf).not.toHaveBeenCalled();
  });

  test('shows an error alert when the report request throws', async () => {
    api.runReport.mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to run report/i);
  });

  test('disables download while the report request is in flight', async () => {
    let resolveRun;
    api.runReport.mockImplementation(() => new Promise((resolve) => {
      resolveRun = resolve;
    }));
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user);

    const button = screen.getByRole('button', { name: /download pdf/i });
    await user.click(button);

    expect(button).toBeDisabled();
    resolveRun(flightPacketFixture);
  });

  test('does not render a roster grid', async () => {
    const user = userEvent.setup();
    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));
    await screen.findByRole('alert');

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Veteran Last' })).not.toBeInTheDocument();
  });
});
