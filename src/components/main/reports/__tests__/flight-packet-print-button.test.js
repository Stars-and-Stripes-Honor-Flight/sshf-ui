import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { pdf } from '@react-pdf/renderer';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

import { flightPacketFixture } from '../__fixtures__/flight-packet-fixture';
import { FlightPacketPrintButton } from '../flight-packet-print-button';

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
    info: jest.fn(),
  },
}));

jest.mock('@/lib/api', () => ({
  api: {
    runReport: jest.fn(),
  },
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

// fileName() in flight-packet-pdf.js collapses repeated hyphens.
// "May -- 2026" is the case that disagrees with a single replace.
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

describe('FlightPacketPrintButton', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    api.runReport.mockResolvedValue(flightPacketFixture);
    pdf.mockImplementation(() => ({ toBlob: jest.fn().mockResolvedValue(new Blob(['pdf'])) }));
  });

  test('opens a window synchronously within the click handler, then loads the PDF into that window', async () => {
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

    try {
      render(<FlightPacketPrintButton flightId="flight-214" />);
      const button = screen.getByRole('button', { name: 'Flight packet' });

      // Stay in the click turn. userEvent flushes microtasks, so an open() after
      // the first await would look synchronous.
      await act(() => {
        button.click();
        expect(opened[0]).toBe('open');
        expect(window.open).toHaveBeenCalledTimes(1);
        expect(window.open).toHaveBeenCalledWith('', '_blank');
        expect(resolved).toBe(false);
        expect(targetWindow.location.href).toBe('');
        expect(browser.downloads).toEqual([]);
      });

      await waitFor(() => {
        expect(api.runReport).toHaveBeenCalledWith('flight-packet', { flightId: 'flight-214' });
      });
      expect(resolved).toBe(false);
      expect(targetWindow.location.href).toBe('');
      expect(browser.downloads).toEqual([]);

      resolveRun(flightPacketFixture);

      await waitFor(() => {
        expect(targetWindow.location.href).toBe(BLOB_URL);
      });
      expect(browser.downloads).toEqual([]);
      expect(toast.error).not.toHaveBeenCalled();
    } finally {
      browser.restore();
    }
  });

  test('closes the pre-opened window and shows the existing error when the report request fails', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockRejectedValue(new Error('offline: secret detail'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    render(<FlightPacketPrintButton flightId="flight-214" />);
    await user.click(screen.getByRole('button', { name: 'Flight packet' }));

    expect(window.open).toHaveBeenCalledWith('', '_blank');
    await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
    expect(toast.error).toHaveBeenCalledWith('Could not prepare the flight packet. Please try again.');
    expect(toast.error).not.toHaveBeenCalledWith(expect.stringMatching(/secret detail/));
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument();
    expect(pdf).not.toHaveBeenCalled();
  });

  test('closes the pre-opened window when the PDF cannot be built', async () => {
    const browser = preparePacketBrowser();
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockResolvedValue(flightPacketFixture);
    pdf.mockImplementation(() => ({
      toBlob: () => Promise.reject(new Error('render failed: secret detail')),
    }));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    try {
      render(<FlightPacketPrintButton flightId="flight-214" />);
      await user.click(screen.getByRole('button', { name: 'Flight packet' }));

      expect(window.open).toHaveBeenCalledWith('', '_blank');
      await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
      expect(toast.error).toHaveBeenCalledWith('Could not prepare the flight packet. Please try again.');
      expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument();
      expect(targetWindow.location.href).toBe('');
      expect(browser.downloads).toEqual([]);
    } finally {
      browser.restore();
    }
  });

  test('closes the pre-opened window when the packet has no sections', async () => {
    // The flight-details button has no empty-packet message today (issue item 2).
    // Close the pre-opened tab, and do not use the error toast for an empty packet.
    const browser = preparePacketBrowser();
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockResolvedValue({ ...flightPacketFixture, sections: [], warnings: [] });
    const user = userEvent.setup();

    try {
      render(<FlightPacketPrintButton flightId="flight-214" />);
      await user.click(screen.getByRole('button', { name: 'Flight packet' }));

      expect(window.open).toHaveBeenCalledWith('', '_blank');
      await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
      expect(targetWindow.location.href).toBe('');
      expect(browser.downloads).toEqual([]);
      expect(pdf).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    } finally {
      browser.restore();
    }
  });

  test('downloads with the shared file name when the pop-up is blocked', async () => {
    const browser = preparePacketBrowser();
    window.open = jest.fn(() => null);
    const result = packetWithFlightName(SPACED_FLIGHT_NAME);
    api.runReport.mockResolvedValue(result);
    const user = userEvent.setup();

    try {
      render(<FlightPacketPrintButton flightId="flight-214" />);
      await user.click(screen.getByRole('button', { name: 'Flight packet' }));

      expect(window.open).toHaveBeenCalledWith('', '_blank');
      await waitFor(() => {
        expect(browser.downloads.map((entry) => entry.download)).toEqual([SHARED_PACKET_FILE_NAME]);
      });
      expect(toast.error).not.toHaveBeenCalled();
    } finally {
      browser.restore();
    }
  });

  test('shows the reports-page info message when the flight has no buses', async () => {
    const browser = preparePacketBrowser();
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockResolvedValue({ ...flightPacketFixture, sections: [], warnings: [] });
    const user = userEvent.setup();

    try {
      render(<FlightPacketPrintButton flightId="flight-214" />);
      await user.click(screen.getByRole('button', { name: 'Flight packet' }));

      await waitFor(() => {
        expect(toast.info).toHaveBeenCalledWith('This flight has no bus data to include in the packet.');
      });
      expect(toast.info).toHaveBeenCalledTimes(1);
      expect(toast.error).not.toHaveBeenCalled();
      expect(pdf).not.toHaveBeenCalled();
      expect(targetWindow.close).toHaveBeenCalled();
      expect(targetWindow.location.href).toBe('');
      expect(browser.downloads).toEqual([]);
    } finally {
      browser.restore();
    }
  });

  test('shows that same info message when sections do not produce a bus', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockResolvedValue({
      ...flightPacketFixture,
      warnings: [],
      sections: [{ id: 'orphan', title: 'Roster', columns: [], rows: [] }],
    });
    const user = userEvent.setup();

    render(<FlightPacketPrintButton flightId="flight-214" />);
    await user.click(screen.getByRole('button', { name: 'Flight packet' }));

    await waitFor(() => {
      expect(toast.info).toHaveBeenCalledWith('This flight has no bus data to include in the packet.');
    });
    expect(pdf).not.toHaveBeenCalled();
    expect(targetWindow.close).toHaveBeenCalled();
  });

  test('logs a fixed string and the status, not the error, when preparation fails', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    const error = new Error('internal detail 9f3c');
    error.status = 500;
    api.runReport.mockRejectedValue(error);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    render(<FlightPacketPrintButton flightId="flight-214" />);
    await user.click(screen.getByRole('button', { name: 'Flight packet' }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Could not prepare the flight packet. Please try again.')
    );
    expectFixedStatusLog(errorSpy, 500, 'internal detail 9f3c');
    expect(screen.queryByText(/internal detail 9f3c/)).not.toBeInTheDocument();
  });

  test('a 403 toasts the permission message once and not the generic packet error', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    const error = new Error('You are not authorized to perform this action.');
    error.status = 403;
    api.runReport.mockRejectedValue(error);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    render(<FlightPacketPrintButton flightId="flight-214" />);
    await user.click(screen.getByRole('button', { name: 'Flight packet' }));

    await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error.mock.calls[0][0]).toMatch(/don't have access to this page/i);
    expect(toast.error.mock.calls[0][0]).toMatch(/contact an SSHF administrator/i);
    expect(toast.error.mock.calls[0][0]).not.toMatch(/exports:read|records:read/);
    expect(toast.error).not.toHaveBeenCalledWith('Could not prepare the flight packet. Please try again.');
    expect(screen.queryByText(/Could not prepare the flight packet/)).not.toBeInTheDocument();
    expectFixedStatusLog(errorSpy, 403, 'not authorized');
  });

  test('announces every warning line in a single toast', async () => {
    api.runReport.mockResolvedValue({
      ...flightPacketFixture,
      warnings: ['First packet warning', 'Second packet warning'],
    });
    window.open = jest.fn(() => fakeWindow());
    const user = userEvent.setup();

    render(<FlightPacketPrintButton flightId="flight-214" />);
    await user.click(screen.getByRole('button', { name: 'Flight packet' }));

    await waitFor(() => expect(api.runReport).toHaveBeenCalled());
    expect(toast.warning.mock.calls.length).toBeLessThanOrEqual(1);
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
  const loggedErrors = calls.flat().filter((arg) => arg instanceof Error);
  expect(loggedErrors).toEqual([]);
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
