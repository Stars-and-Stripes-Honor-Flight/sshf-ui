import { api } from '@/lib/api';
import { downloadFlightRosterCSV } from '@/lib/exports';

jest.mock('@/lib/api', () => ({
  api: {
    exportFlightRoster: jest.fn(),
    exportCallCenterFollowup: jest.fn(),
    exportTourLead: jest.fn(),
  },
}));

describe('downloadFlightRosterCSV', () => {
  let createObjectURL;
  let revokeObjectURL;
  let clickSpy;
  let downloadedFilename;

  beforeEach(() => {
    jest.clearAllMocks();
    downloadedFilename = undefined;
    createObjectURL = jest.fn(() => 'blob:roster');
    revokeObjectURL = jest.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
    clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function clickAnchor() {
        downloadedFilename = this.download;
      });
    api.exportFlightRoster.mockResolvedValue({
      blob: () => Promise.resolve(new Blob(['seat,bus\n12A,Alpha Green'], { type: 'text/csv' })),
    });
  });

  afterEach(() => {
    clickSpy.mockRestore();
  });

  test('requests the roster export and triggers a download with the flight name', async () => {
    await downloadFlightRosterCSV({ flightName: 'May 2026', filter: 'Veterans' });

    expect(api.exportFlightRoster).toHaveBeenCalledWith('May 2026', 'Veterans');
    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(downloadedFilename).toBe('flight-roster-May 2026.csv');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:roster');
  });

  test('uses the default filename when no flight name is provided', async () => {
    await downloadFlightRosterCSV();

    expect(api.exportFlightRoster).toHaveBeenCalledWith(undefined, 'All');
    expect(downloadedFilename).toBe('flight-roster.csv');
  });

  test('rethrows when the blob download fails', async () => {
    api.exportFlightRoster.mockResolvedValue({
      blob: () => Promise.reject(new Error('read failed')),
    });

    await expect(downloadFlightRosterCSV()).rejects.toThrow('read failed');
  });
});