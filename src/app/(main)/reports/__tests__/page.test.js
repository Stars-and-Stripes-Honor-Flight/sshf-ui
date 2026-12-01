import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { pdf } from '@react-pdf/renderer';

import { api } from '@/lib/api';
import { downloadFlightRosterCSV } from '@/lib/exports';
import { getFlightsSorted } from '@/lib/flights';
import { toast } from '@/components/core/toaster';
import {
  flightPacketFixture,
  reportCatalogFixture,
} from '@/components/main/reports/__fixtures__/flight-packet-fixture';
import { openFlightPacketPdf } from '@/components/main/reports/flight-packet-pdf';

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

jest.mock('@/components/main/reports/flight-packet-pdf', () => {
  const actual = jest.requireActual('@/components/main/reports/flight-packet-pdf');
  return {
    __esModule: true,
    ...actual,
    openFlightPacketPdf: jest.fn((...args) => actual.openFlightPacketPdf(...args)),
  };
});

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

// fileName() in flight-packet-pdf.js collapses repeated hyphens.
// The page's own replace turns this into May----2026-flight-packet.pdf.
const SPACED_FLIGHT_NAME = 'May -- 2026';
const SHARED_PACKET_FILE_NAME = 'May-2026-flight-packet.pdf';
const BLOB_URL = 'blob:flight-packet';

function packetWithFlightName(flightName) {
  return {
    ...flightPacketFixture,
    warnings: [],
    sections: flightPacketFixture.sections.map((section) => ({
      ...section,
      meta: { ...section.meta, flightName },
    })),
  };
}

function fakeWindow() {
  return { close: jest.fn(), closed: false, location: { href: '' } };
}

function preparePacketBrowser() {
  const originalSetTimeout = window.setTimeout;
  window.setTimeout = (fn, delay, ...args) => {
    if (typeof delay === 'number' && delay >= 60000) {
      return 0;
    }
    return originalSetTimeout.call(window, fn, delay, ...args);
  };

  const urlSpies = [];
  if (typeof URL.createObjectURL !== 'function') {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: () => BLOB_URL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: () => {},
    });
  } else {
    urlSpies.push(jest.spyOn(URL, 'createObjectURL').mockReturnValue(BLOB_URL));
    if (typeof URL.revokeObjectURL === 'function') {
      urlSpies.push(jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {}));
    }
  }

  const downloads = [];
  const originalClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function patchedClick() {
    if (this.hasAttribute('download')) {
      downloads.push({ download: this.download, href: this.href });
      return undefined;
    }
    return originalClick.apply(this, arguments);
  };

  return {
    downloads,
    restore() {
      window.setTimeout = originalSetTimeout;
      HTMLAnchorElement.prototype.click = originalClick;
      for (const spy of urlSpies) {
        spy.mockRestore();
      }
    },
  };
}

describe('Reports page', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    api.listReports.mockResolvedValue(reportCatalogFixture);
    api.runReport.mockResolvedValue(flightPacketFixture);
    getFlightsSorted.mockResolvedValue(flights);
    pdf.mockImplementation(() => ({ toBlob: jest.fn().mockResolvedValue(new Blob(['pdf'])) }));
    pdf.mockClear();
    openFlightPacketPdf.mockClear();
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
    api.runReport.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRun = resolve;
        })
    );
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

  test('opens a window synchronously within the click handler, then loads the PDF through openFlightPacketPdf', async () => {
    const browser = preparePacketBrowser();
    const targetWindow = fakeWindow();
    const opened = [];
    let resolved = false;
    let resolveRun;
    window.open = jest.fn(() => {
      opened.push('open');
      return targetWindow;
    });
    api.runReport.mockImplementation(() => {
      opened.push('runReport');
      return new Promise((resolve) => {
        resolveRun = (value) => {
          resolved = true;
          resolve(value);
        };
      });
    });
    const user = userEvent.setup();

    try {
      renderPage();
      await chooseFlightAndReport(user);
      const button = screen.getByRole('button', { name: /download pdf/i });

      // Stay in the click turn. userEvent flushes microtasks, so an open() after
      // the first await would look synchronous.
      await act(() => {
        button.click();
        expect(opened[0]).toBe('open');
        expect(window.open).toHaveBeenCalledTimes(1);
        expect(window.open).toHaveBeenCalledWith('', '_blank');
        expect(resolved).toBe(false);
        expect(openFlightPacketPdf).not.toHaveBeenCalled();
        expect(targetWindow.location.href).toBe('');
        expect(browser.downloads).toEqual([]);
      });

      await waitFor(() => {
        expect(api.runReport).toHaveBeenCalledWith('flight-packet', { flightId: 'flight-214' });
      });
      expect(resolved).toBe(false);
      expect(openFlightPacketPdf).not.toHaveBeenCalled();

      resolveRun(flightPacketFixture);

      await waitFor(() => {
        expect(targetWindow.location.href).toBe(BLOB_URL);
      });
      expect(browser.downloads).toEqual([]);
      const request = openFlightPacketPdf.mock.calls[0][0];
      expect(request.result).toEqual(flightPacketFixture);
      expect(request.targetWindow).toBe(targetWindow);
      expect(request).not.toHaveProperty('fileName');
    } finally {
      browser.restore();
    }
  });

  test('uses openFlightPacketPdf and its file name when the pop-up is blocked', async () => {
    const browser = preparePacketBrowser();
    window.open = jest.fn(() => null);
    const result = packetWithFlightName(SPACED_FLIGHT_NAME);
    api.runReport.mockResolvedValue(result);
    const user = userEvent.setup();

    try {
      renderPage();
      await chooseFlightAndReport(user);
      await user.click(screen.getByRole('button', { name: /download pdf/i }));

      expect(window.open).toHaveBeenCalledWith('', '_blank');
      await waitFor(() => expect(openFlightPacketPdf).toHaveBeenCalled());
      const request = openFlightPacketPdf.mock.calls[0][0];
      expect(request.result).toEqual(result);
      expect(request.targetWindow).toBeNull();
      expect(request).not.toHaveProperty('fileName');
      expect(browser.downloads.map((entry) => entry.download)).toEqual([SHARED_PACKET_FILE_NAME]);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    } finally {
      browser.restore();
    }
  });

  test('closes the pre-opened window and keeps the error alert when the report request fails', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockRejectedValue(new Error('offline'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to run report/i);
    await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
    expect(openFlightPacketPdf).not.toHaveBeenCalled();
  });

  test('closes the pre-opened window when the PDF cannot be built', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    pdf.mockImplementation(() => ({
      toBlob: () => Promise.reject(new Error('render failed')),
    }));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to run report/i);
    await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
    expect(targetWindow.location.href).toBe('');
  });

  test('closes the pre-opened window and keeps the info message when the packet has no sections', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockResolvedValue({ ...flightPacketFixture, sections: [], warnings: [] });
    const user = userEvent.setup();

    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    expect(window.open).toHaveBeenCalledWith('', '_blank');
    const alert = await screen.findByRole('alert');
    expect(alert.className).toMatch(/Info/);
    expect(alert).toHaveTextContent('This flight has no bus data to include in the packet.');
    await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
    expect(pdf).not.toHaveBeenCalled();
    expect(targetWindow.location.href).toBe('');
  });

  test('a 403 shows no second error alert and logs a fixed string plus status', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    const error = new Error('internal detail 9f3c');
    error.status = 403;
    api.runReport.mockRejectedValue(error);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/internal detail 9f3c/)).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expectFixedStatusLog(errorSpy, 403, 'internal detail 9f3c');
  });

  test('logs a fixed string and status when a non-403 report request fails', async () => {
    const error = new Error('internal detail 9f3c');
    error.status = 502;
    api.runReport.mockRejectedValue(error);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    renderPage();
    await chooseFlightAndReport(user);
    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to run report/i);
    expect(screen.queryByText(/internal detail 9f3c/)).not.toBeInTheDocument();
    expectFixedStatusLog(errorSpy, 502, 'internal detail 9f3c');
  });
});

function safeStringify(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

function expectFixedStatusLog(spy, status, secret) {
  const calls = spy.mock.calls;
  const secretPattern = secret.toLowerCase();
  expect(calls.flat().filter((arg) => arg instanceof Error)).toEqual([]);
  expect(calls).toEqual(expect.arrayContaining([expect.arrayContaining([expect.any(String), status])]));
  for (const args of calls) {
    for (const arg of args) {
      if (typeof arg === 'string') {
        expect(arg.toLowerCase()).not.toContain(secretPattern);
      } else if (arg && typeof arg === 'object') {
        expect(safeStringify(arg).toLowerCase()).not.toContain(secretPattern);
      }
    }
  }
}
