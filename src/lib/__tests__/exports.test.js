import { api } from '@/lib/api';
import { friendlyForbiddenMessage } from '@/lib/auth/permissions';
import { notifyPermissionsStale } from '@/lib/auth/permissions-refresh';
import {
  downloadFlightRosterCSV,
  downloadFullDataExport,
  formatFullExportError,
  getFullExportFilename,
} from '@/lib/exports';

jest.mock('@/lib/api', () => ({
  api: {
    exportFlightRoster: jest.fn(),
    exportCallCenterFollowup: jest.fn(),
    exportTourLead: jest.fn(),
    exportFullData: jest.fn(),
  },
}));

jest.mock('@/lib/auth/permissions-refresh', () => ({
  notifyPermissionsStale: jest.fn(),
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
    clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clickAnchor() {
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

describe('getFullExportFilename', () => {
  const fixedDate = new Date('2027-01-02T15:30:45.000Z');
  const fallbackName = 'sshf-data-export-2027-01-02T15-30-45Z.zip';

  test('extracts a quoted filename from Content-Disposition', () => {
    expect(getFullExportFilename('attachment; filename="sshf-full-export-2027-01-02T15-00-00Z.zip"', fixedDate)).toBe(
      'sshf-full-export-2027-01-02T15-00-00Z.zip'
    );
  });

  test('extracts an unquoted filename from Content-Disposition', () => {
    expect(getFullExportFilename('attachment; filename=sshf-export.zip', fixedDate)).toBe('sshf-export.zip');
  });

  test('extracts an RFC 5987 filename from Content-Disposition', () => {
    expect(getFullExportFilename("attachment; filename*=UTF-8''sshf-archive-2027.zip", fixedDate)).toBe(
      'sshf-archive-2027.zip'
    );
  });

  test.each([
    [null],
    [''],
    ['attachment'],
    ['attachment; filename="../etc/passwd"'],
    ['attachment; filename="..\\secret.zip"'],
  ])('falls back to a UTC timestamped filename when header is %p', (header) => {
    expect(getFullExportFilename(header, fixedDate)).toBe(fallbackName);
  });
});

describe('downloadFullDataExport', () => {
  let createObjectURL;
  let revokeObjectURL;
  let clickSpy;
  let downloadedFilename;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2027-01-02T15:30:45.000Z'));
    downloadedFilename = undefined;
    createObjectURL = jest.fn(() => 'blob:full-export');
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
    clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clickAnchor() {
      downloadedFilename = this.download;
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    clickSpy.mockRestore();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('posts the trimmed reason, downloads the ZIP with Content-Disposition filename, and returns exportId', async () => {
    api.exportFullData.mockResolvedValue({
      headers: new Headers({
        'Content-Disposition': 'attachment; filename="sshf-full-export-2027-01-02.zip"',
        'X-Export-Id': 'exp-9f8e7d6c',
      }),
      blob: () => Promise.resolve(new Blob(['zip-bytes'], { type: 'application/zip' })),
    });

    const result = await downloadFullDataExport({ reason: '  Annual board archive  ' });

    expect(api.exportFullData).toHaveBeenCalledWith({ reason: 'Annual board archive' });
    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(downloadedFilename).toBe('sshf-full-export-2027-01-02.zip');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:full-export');
    expect(result).toEqual({
      filename: 'sshf-full-export-2027-01-02.zip',
      exportId: 'exp-9f8e7d6c',
    });
  });

  test('uses the UTC fallback filename and null exportId when headers are absent', async () => {
    api.exportFullData.mockResolvedValue({
      headers: new Headers(),
      blob: () => Promise.resolve(new Blob(['zip-bytes'], { type: 'application/zip' })),
    });

    const result = await downloadFullDataExport({ reason: 'Platform migration archive' });

    expect(downloadedFilename).toBe('sshf-data-export-2027-01-02T15-30-45Z.zip');
    expect(result).toEqual({
      filename: 'sshf-data-export-2027-01-02T15-30-45Z.zip',
      exportId: null,
    });
  });

  test('refreshes stale permissions and rethrows on 403', async () => {
    const forbidden = Object.assign(new Error(friendlyForbiddenMessage()), { status: 403 });
    api.exportFullData.mockRejectedValue(forbidden);

    await expect(downloadFullDataExport({ reason: 'Annual board archive' })).rejects.toBe(forbidden);
    expect(notifyPermissionsStale).toHaveBeenCalledTimes(1);
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  test('throws a DOWNLOAD_INTERRUPTED error without creating a blob URL when streaming fails', async () => {
    api.exportFullData.mockResolvedValue({
      headers: new Headers({ 'X-Export-Id': 'exp-interrupted' }),
      blob: () => Promise.reject(new TypeError('network error')),
    });

    await expect(downloadFullDataExport({ reason: 'Annual board archive' })).rejects.toMatchObject({
      code: 'DOWNLOAD_INTERRUPTED',
    });
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  test('always revokes the blob URL if anchor click throws', async () => {
    clickSpy.mockImplementation(() => {
      throw new Error('click blocked');
    });
    api.exportFullData.mockResolvedValue({
      headers: new Headers(),
      blob: () => Promise.resolve(new Blob(['zip-bytes'], { type: 'application/zip' })),
    });

    await expect(downloadFullDataExport({ reason: 'Annual board archive' })).rejects.toThrow('click blocked');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:full-export');
  });
});

describe('formatFullExportError', () => {
  test('maps 400 to a clear validation message', () => {
    const message = formatFullExportError({ status: 400, message: 'Invalid reason' });
    expect(message).toMatch(/reason|request/i);
    expect(message).not.toMatch(/exports:admin|localhost/i);
  });

  test('maps 403 to the shared safe access-denied message', () => {
    const message = formatFullExportError({
      status: 403,
      message: 'Forbidden: requires permission exports:admin',
    });
    expect(message).toBe(friendlyForbiddenMessage());
    expect(message).not.toMatch(/exports:admin|Forbidden|localhost/i);
  });

  test('distinguishes single-flight 429 from rate-limit 429 using real API messages and Retry-After', () => {
    const inProgress = formatFullExportError({
      status: 429,
      message: 'A full data export is already in progress. Please try again shortly.',
      retryAfter: 60,
    });
    const inProgressDefault = formatFullExportError({
      status: 429,
      message: 'A full data export is already in progress. Please try again shortly.',
    });
    const inProgressTwoMinutes = formatFullExportError({
      status: 429,
      message: 'A full data export is already in progress. Please try again shortly.',
      retryAfter: 120,
    });
    const rateLimited = formatFullExportError({
      status: 429,
      message: 'Too many requests. Please wait and try again.',
    });
    const otherRateLimited = formatFullExportError({
      status: 429,
      message: 'Too many requests',
    });

    expect(inProgress).toMatch(/already in progress/i);
    expect(inProgress).toMatch(/about a minute/i);
    expect(inProgressDefault).toMatch(/already in progress/i);
    expect(inProgressDefault).toMatch(/about a minute/i);
    expect(inProgressTwoMinutes).toMatch(/already in progress/i);
    expect(inProgressTwoMinutes).toMatch(/about 2 minutes/i);

    expect(rateLimited).toMatch(/too many|rate limit|wait and try again/i);
    expect(rateLimited).not.toMatch(/hourly/i);
    expect(rateLimited).not.toBe(inProgress);

    expect(otherRateLimited).toMatch(/too many|rate limit|wait and try again/i);
    expect(otherRateLimited).not.toMatch(/already in progress/i);
    expect(otherRateLimited).not.toMatch(/hourly/i);

    for (const msg of [inProgress, inProgressDefault, inProgressTwoMinutes, rateLimited, otherRateLimited]) {
      expect(msg).not.toMatch(/exports:admin|localhost/i);
    }
  });

  test('maps 500, 503, and mid-stream download interruptions to clear messages', () => {
    const serverError = formatFullExportError({ status: 500, message: 'Failed to build export' });
    const unavailable = formatFullExportError({ status: 503, message: 'Service unavailable' });
    const interrupted = formatFullExportError({ code: 'DOWNLOAD_INTERRUPTED' });
    const networkFailure = formatFullExportError(new TypeError('network error'));

    expect(serverError).toMatch(/could not|failed|error/i);
    expect(unavailable).toMatch(/unavailable|try again/i);
    expect(interrupted).toMatch(/interrupt|incomplete|retry|try again/i);
    expect(networkFailure).toMatch(/interrupt|incomplete|network|try again/i);

    for (const msg of [serverError, unavailable, interrupted, networkFailure]) {
      expect(msg).not.toMatch(/exports:admin|localhost/i);
    }
  });
});
