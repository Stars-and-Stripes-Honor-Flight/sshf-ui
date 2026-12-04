import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { pdf } from '@react-pdf/renderer';

import { UserContext } from '@/contexts/auth/domain/user-context';
import { api } from '@/lib/api';
import {
  downloadCallCenterFollowupCSV,
  downloadFlightRosterCSV,
  downloadTourLeadCSV,
} from '@/lib/exports';
import { getFlightsSorted } from '@/lib/flights';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { ThemeProvider } from '@/components/core/theme-provider/theme-provider';
import { toast } from '@/components/core/toaster';
import { flightPacketFixture } from '@/components/main/reports/__fixtures__/flight-packet-fixture';
import { openFlightPacketPdf } from '@/components/main/reports/flight-packet-pdf';
import { paths } from '@/paths';

/**
 * Issue #341 Phase 1. Report ids are stable query values:
 * flight-packet, tour-lead, flight-roster, call-center-follow-up.
 */

jest.mock('@/lib/api', () => ({
  api: {
    listReports: jest.fn(),
    runReport: jest.fn(),
    exportFlightRoster: jest.fn(),
    exportCallCenterFollowup: jest.fn(),
    exportTourLead: jest.fn(),
  },
}));

jest.mock('@/lib/flights', () => ({
  getFlightsSorted: jest.fn(),
  formatFlightNameForDisplay: (name) => name,
}));

jest.mock('@/lib/exports', () => ({
  downloadFlightRosterCSV: jest.fn(),
  downloadCallCenterFollowupCSV: jest.fn(),
  downloadTourLeadCSV: jest.fn(),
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

let searchParams = new URLSearchParams();

jest.mock('next/navigation', () => ({
  useSearchParams: () => searchParams,
  usePathname: () => '/reports',
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useServerInsertedHTML: () => {},
}));

const TODAY = new Date('2026-12-04T15:00:00Z').getTime();

/** Newest first, matching getFlightsSorted. The next upcoming flight is May 2027, not the first row. */
const flights = [
  { _id: 'flight-sep-2027', name: 'September 2027', flight_date: '2027-09-01' },
  { _id: 'flight-may-2027', name: 'May 2027', flight_date: '2027-05-15' },
  { _id: 'flight-214', name: 'May 2026', flight_date: '2026-05-01' },
  { _id: 'flight-oct-2025', name: 'October 2025', flight_date: '2025-10-01' },
];

const PACKET_DESCRIPTION = 'Printable packet with the roster, cell list, and crew for one flight.';
const ROSTER_DESCRIPTION = 'Complete roster data for one flight. Export is CSV only.';
const TOUR_LEAD_DESCRIPTION = 'Tour lead sheet for one flight. Export is CSV only.';
const CALL_CENTER_DESCRIPTION = 'Call center follow-up list for one flight. Export is CSV only.';

function renderPage(permissions = [PERMISSIONS.EXPORTS_READ, PERMISSIONS.RECORDS_READ]) {
  const Page = require('../page').default;
  return render(
    <ThemeProvider>
      <UserContext.Provider value={{ user: { permissions } }}>
        <Page />
      </UserContext.Provider>
    </ThemeProvider>
  );
}

function setupUser() {
  return userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
}

function setViewport(mobile) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: mobile,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

async function chooseReport(user, reportTitle) {
  await user.click(await screen.findByRole('combobox', { name: 'Report' }));
  await user.click(screen.getByRole('option', { name: new RegExp(reportTitle, 'i') }));
}

async function chooseFlight(user, flightName) {
  await user.click(screen.getByRole('combobox', { name: 'Flight' }));
  await user.click(screen.getByRole('option', { name: new RegExp(flightName, 'i') }));
}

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
  const usingFakeTimers = Object.prototype.hasOwnProperty.call(window.setTimeout, 'clock');
  const originalSetTimeout = window.setTimeout;
  if (!usingFakeTimers) {
    window.setTimeout = (fn, delay, ...args) => {
      if (typeof delay === 'number' && delay >= 60000) {
        return 0;
      }
      return originalSetTimeout.call(window, fn, delay, ...args);
    };
  }

  const blobs = [];
  const urlSpies = [];
  const createObjectURL = jest.fn((blob) => {
    blobs.push(blob);
    return BLOB_URL;
  });
  if (typeof URL.createObjectURL !== 'function') {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: () => {},
    });
  } else {
    urlSpies.push(jest.spyOn(URL, 'createObjectURL').mockImplementation(createObjectURL));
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
    blobs,
    downloads,
    restore() {
      if (!usingFakeTimers) {
        window.setTimeout = originalSetTimeout;
      }
      HTMLAnchorElement.prototype.click = originalClick;
      for (const spy of urlSpies) {
        spy.mockRestore();
      }
    },
  };
}

function expectDesktopInput(combobox) {
  const root = combobox.closest('.MuiInputBase-root');
  expect(root).not.toBeNull();
  expect(root).not.toHaveClass('MuiInputBase-sizeSmall');
  expect(window.getComputedStyle(root).getPropertyValue('--Input-minHeight').trim()).toBe('40px');
}

describe('Reports page (#341)', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    searchParams = new URLSearchParams();
  });

  beforeEach(() => {
    jest.useFakeTimers({ now: TODAY });
    setViewport(false);
    api.listReports.mockResolvedValue({ reports: [] });
    api.runReport.mockResolvedValue(flightPacketFixture);
    getFlightsSorted.mockResolvedValue(flights);
    pdf.mockImplementation(() => ({ toBlob: jest.fn().mockResolvedValue(new Blob(['pdf'])) }));
    pdf.mockClear();
    openFlightPacketPdf.mockClear();
    downloadFlightRosterCSV.mockResolvedValue(undefined);
    downloadCallCenterFollowupCSV.mockResolvedValue(undefined);
    downloadTourLeadCSV.mockResolvedValue(undefined);
  });

  test('shows one report picker and the ad-hoc link, and nothing else until a report is picked', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Reports' })).toBeInTheDocument();
    expect(screen.getByText(/pick a report, set only the options it needs/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ad-hoc query/i })).toHaveAttribute('href', paths.main.tools.query);
    expect(screen.getByText(/need something custom\?/i)).toBeInTheDocument();

    expect(screen.queryByRole('heading', { name: 'Exports' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Flight Roster' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Tour Lead' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Call Center Follow-up' })).not.toBeInTheDocument();

    expect(screen.getByRole('combobox', { name: 'Report' })).toHaveTextContent(/select a report/i);
    expect(screen.queryByRole('combobox', { name: 'Flight' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /export/i })).not.toBeInTheDocument();
    expect(screen.queryByText(PACKET_DESCRIPTION)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'All' })).not.toBeInTheDocument();
  });

  test('lists the four reports in groups with PDF and CSV badges', async () => {
    const user = setupUser();
    renderPage();

    await user.click(await screen.findByRole('combobox', { name: 'Report' }));

    const flightDay = screen.getByText(/^flight day$/i);
    const rosters = screen.getByText(/^rosters$/i);
    const callCenter = screen.getByText(/^call center$/i);
    expect(flightDay.compareDocumentPosition(rosters) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(rosters.compareDocumentPosition(callCenter) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const packet = screen.getByRole('option', { name: /flight packet/i });
    expect(packet).toHaveTextContent('PDF');
    expect(packet).toHaveTextContent('CSV');
    expect(within(packet).queryByText(/^PDF$/)).toBeInTheDocument();

    const tour = screen.getByRole('option', { name: /tour lead/i });
    expect(tour).toHaveTextContent('CSV');
    expect(tour).not.toHaveTextContent('PDF');

    const roster = screen.getByRole('option', { name: /flight roster/i });
    expect(roster).toHaveTextContent('CSV');
    expect(roster).not.toHaveTextContent('PDF');

    const calls = screen.getByRole('option', { name: /call center follow-up/i });
    expect(calls).toHaveTextContent('CSV');
    expect(calls).not.toHaveTextContent('PDF');

    const packetClassNames = packet.className.split(' ');
    const packetStyle = [...document.styleSheets]
      .flatMap((sheet) => {
        try {
          return [...sheet.cssRules].map((rule) => rule.cssText);
        } catch {
          return [];
        }
      })
      .find((rule) => packetClassNames.some((className) => rule.startsWith(`.${className} {`)));
    expect(Number.parseFloat(window.getComputedStyle(flightDay).paddingLeft)).toBe(16);
    expect(packetStyle).toContain('padding-left: calc(4 * var(--mui-spacing))');

    expect(screen.queryByRole('option', { name: /meal needs/i })).not.toBeInTheDocument();
    expect(api.listReports).not.toHaveBeenCalled();
  });

  test('uses 40px-tall report and flight selects on desktop', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');

    expectDesktopInput(screen.getByRole('combobox', { name: 'Report' }));
    expectDesktopInput(screen.getByRole('combobox', { name: 'Flight' }));
  });

  test('uses full-width 44px export buttons on a phone', async () => {
    setViewport(true);
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');

    for (const button of [
      screen.getByRole('button', { name: /export pdf/i }),
      screen.getByRole('button', { name: /export csv/i }),
    ]) {
      expect(button).toHaveClass('MuiButton-fullWidth');
      expect(button).not.toHaveClass('MuiButton-sizeSmall');
      expect(window.getComputedStyle(button).getPropertyValue('--Button-minHeight').trim()).toBe('44px');
    }
  });

  test('after Flight Packet, shows its description, the next upcoming flight, and PDF plus CSV', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');

    expect(screen.getByText(PACKET_DESCRIPTION)).toBeInTheDocument();
    expect(screen.getByText(/defaults to the next upcoming flight/i)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Flight' })).toHaveTextContent(/May 2027/);
    expect(screen.getByRole('button', { name: /export pdf/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^All$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /print/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText(/missing/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+\s+rows?\b/i)).not.toBeInTheDocument();
  });

  test('Tour Lead shows only a flight select and Export CSV', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Tour Lead');

    expect(screen.getByText(TOUR_LEAD_DESCRIPTION)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Flight' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /export pdf/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^All$/ })).not.toBeInTheDocument();
  });

  test('Flight Roster adds an Include control and hides PDF', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Roster');

    expect(screen.getByText(ROSTER_DESCRIPTION)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^All$/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Veterans' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardians' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /export pdf/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /print/i })).not.toBeInTheDocument();
  });

  test('Call Center Follow-up shows only a flight select and Export CSV', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Call Center Follow-up');

    expect(screen.getByText(CALL_CENTER_DESCRIPTION)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Flight' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /export pdf/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^All$/ })).not.toBeInTheDocument();
  });

  test.each([
    ['flight-packet', PACKET_DESCRIPTION],
    ['tour-lead', TOUR_LEAD_DESCRIPTION],
    ['flight-roster', ROSTER_DESCRIPTION],
    ['call-center-follow-up', CALL_CENTER_DESCRIPTION],
  ])('preselects ?report=%s', async (reportId, description) => {
    searchParams = new URLSearchParams(`report=${reportId}`);
    renderPage();

    expect(await screen.findByText(description)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Flight' })).toHaveTextContent(/May 2027/);
  });

  test('hides the report card when the user lacks exports:read', async () => {
    renderPage([PERMISSIONS.RECORDS_READ]);

    expect(screen.queryByRole('heading', { name: 'Reports' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Report' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /export/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /ad-hoc query/i })).not.toBeInTheDocument();
  });

  test.each(['Flight Packet', 'Tour Lead', 'Flight Roster', 'Call Center Follow-up'])(
    '%s hides Export CSV until a flight is selected',
    async (reportTitle) => {
      getFlightsSorted.mockResolvedValue([
        { _id: 'flight-214', name: 'May 2026', flight_date: '2026-05-01' },
      ]);
      const user = setupUser();
      renderPage();
      await chooseReport(user, reportTitle);

      expect(screen.getByRole('combobox', { name: 'Flight' })).not.toHaveTextContent(/May 2026/);
      expect(screen.queryByRole('button', { name: /export csv/i })).not.toBeInTheDocument();

      await chooseFlight(user, 'May 2026');

      expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
      expect(downloadFlightRosterCSV).not.toHaveBeenCalled();
      expect(downloadTourLeadCSV).not.toHaveBeenCalled();
      expect(downloadCallCenterFollowupCSV).not.toHaveBeenCalled();
      expect(api.runReport).not.toHaveBeenCalled();
    }
  );

  test('roster CSV sends flightName and the Include filter', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Roster');
    await user.click(screen.getByRole('button', { name: 'Veterans' }));
    await user.click(screen.getByRole('button', { name: /export csv/i }));

    await waitFor(() => {
      expect(downloadFlightRosterCSV).toHaveBeenCalledWith({
        flightName: 'May 2027',
        filter: 'Veterans',
      });
    });
    expect(api.runReport).not.toHaveBeenCalled();
  });

  test('tour lead and call center CSVs send flightName', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Tour Lead');
    await chooseFlight(user, 'September 2027');
    await user.click(screen.getByRole('button', { name: /export csv/i }));

    await waitFor(() => {
      expect(downloadTourLeadCSV).toHaveBeenCalledWith({ flightName: 'September 2027' });
    });

    await chooseReport(user, 'Call Center Follow-up');
    await chooseFlight(user, 'September 2027');
    await user.click(screen.getByRole('button', { name: /export csv/i }));

    await waitFor(() => {
      expect(downloadCallCenterFollowupCSV).toHaveBeenCalledWith({ flightName: 'September 2027' });
    });
    expect(api.exportFlightRoster).not.toHaveBeenCalled();
  });

  test('Flight Packet CSV flattens nested sections into rows and does not call the roster export', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');

    const browser = preparePacketBrowser();
    try {
      await user.click(screen.getByRole('button', { name: /export csv/i }));

      await waitFor(() => {
        expect(api.runReport).toHaveBeenCalledWith('flight-packet', { flightId: 'flight-may-2027' });
      });
      await waitFor(() => expect(browser.blobs.length).toBeGreaterThan(0));

      const csv = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(browser.blobs[0]);
      });
      const lines = csv.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const rosterHeader = lines.find((line) => line.includes('Veteran Last') && line.includes('Guardian First'));
      const cellHeader = lines.find((line) => line.includes('Cell number'));
      const rosterRow = lines.find((line) => line.includes('Rivera') && line.includes('Alex'));
      const cellRow = lines.find((line) => line.includes('555-0100'));

      expect(rosterHeader).toEqual(expect.any(String));
      expect(cellHeader).toEqual(expect.any(String));
      expect(lines.indexOf(rosterHeader)).toBeLessThan(lines.indexOf(cellHeader));
      expect(rosterRow).toEqual(expect.stringContaining('Nguyen'));
      expect(rosterRow).toEqual(expect.stringContaining('Blair'));
      expect(rosterRow).not.toMatch(/[{[]/);
      expect(cellRow).toEqual(expect.stringContaining('Nguyen'));
      expect(csv).toEqual(expect.stringContaining('Medical Team'));
      expect(csv).toEqual(expect.stringContaining('Stone'));
      expect(csv).toEqual(expect.stringContaining('555-0101'));
      expect(csv).not.toContain('"sections"');
      expect(browser.downloads.map((entry) => entry.download).join(' ')).toMatch(/flight-packet.*\.csv$/i);
      expect(downloadFlightRosterCSV).not.toHaveBeenCalled();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    } finally {
      browser.restore();
    }
  });

  test('downloads the flight packet PDF for the selected flight id and does not call exports', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');

    await user.click(screen.getByRole('button', { name: /export pdf/i }));

    await waitFor(() => {
      expect(api.runReport).toHaveBeenCalledWith('flight-packet', { flightId: 'flight-214' });
    });
    expect(pdf).toHaveBeenCalled();
    expect(downloadFlightRosterCSV).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('does not show report warnings', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

    await waitFor(() => expect(openFlightPacketPdf).toHaveBeenCalled());
    expect(screen.queryByText(/paired on two buses/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('shows an info note and does not download when the report has no sections', async () => {
    api.runReport.mockResolvedValue({ ...flightPacketFixture, sections: [], warnings: [] });
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/no bus data/i);
    expect(pdf).not.toHaveBeenCalled();
  });

  test('shows an error alert when the report request throws', async () => {
    api.runReport.mockRejectedValue(new Error('offline'));
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to run report/i);
  });

  test('disables export while the report request is in flight', async () => {
    let resolveRun;
    api.runReport.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRun = resolve;
        })
    );
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');

    const button = screen.getByRole('button', { name: /export pdf/i });
    await user.click(button);

    expect(button).toBeDisabled();
    resolveRun(flightPacketFixture);
  });

  test('does not render a roster grid', async () => {
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));
    await waitFor(() => expect(openFlightPacketPdf).toHaveBeenCalled());

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Veteran Last' })).not.toBeInTheDocument();
  });

  test('opens a window synchronously within the click handler, then loads the PDF through openFlightPacketPdf', async () => {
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
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    const browser = preparePacketBrowser();

    try {
      const button = screen.getByRole('button', { name: /export pdf/i });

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
    window.open = jest.fn(() => null);
    const result = packetWithFlightName(SPACED_FLIGHT_NAME);
    api.runReport.mockResolvedValue(result);
    const user = setupUser();
    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    const browser = preparePacketBrowser();

    try {
      await user.click(screen.getByRole('button', { name: /export pdf/i }));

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
    const user = setupUser();

    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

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
    const user = setupUser();

    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to run report/i);
    await waitFor(() => expect(targetWindow.close).toHaveBeenCalled());
    expect(targetWindow.location.href).toBe('');
  });

  test('closes the pre-opened window and keeps the info message when the packet has no sections', async () => {
    const targetWindow = fakeWindow();
    window.open = jest.fn(() => targetWindow);
    api.runReport.mockResolvedValue({ ...flightPacketFixture, sections: [], warnings: [] });
    const user = setupUser();

    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

    expect(window.open).toHaveBeenCalledWith('', '_blank');
    const alert = await screen.findByRole('alert');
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
    const user = setupUser();

    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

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
    const user = setupUser();

    renderPage();
    await chooseReport(user, 'Flight Packet');
    await chooseFlight(user, 'May 2026');
    await user.click(screen.getByRole('button', { name: /export pdf/i }));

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
