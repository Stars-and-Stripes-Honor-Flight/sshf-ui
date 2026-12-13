import { flightPacketFixture } from '@/components/main/reports/__fixtures__/flight-packet-fixture';
import {
  downloadFlightPacketCsv,
  flightPacketResultToCsv,
} from '@/lib/flight-packet-csv';

describe('flightPacketResultToCsv', () => {
  test('preserves bus display labels such as Alpha Green per AGENTS.md naming', () => {
    const csv = flightPacketResultToCsv({
      sections: [
        {
          columns: [{ id: 'group', label: 'Group' }],
          rows: [{ group: 'Alpha Green' }, { group: 'Bravo Red' }],
        },
      ],
    });

    expect(csv).toContain('Alpha Green');
    expect(csv).toContain('Bravo Red');
  });

  test('serializes roster values from a flight packet fixture', () => {
    const csv = flightPacketResultToCsv(flightPacketFixture);
    const alphaSection = flightPacketFixture.sections.find((section) => section.group === 'Alpha4');
    expect(csv).toContain(alphaSection.rows[0].veteranLast);
    expect(csv).toContain('Veteran Last');
  });

  test('quotes fields that contain commas and escapes embedded quotes', () => {
    const csv = flightPacketResultToCsv({
      sections: [
        {
          columns: [
            { id: 'note', label: 'Note' },
            { id: 'pair', label: 'Pair' },
          ],
          rows: [
            { note: 'Needs, wheelchair', pair: 'Say "hello"' },
          ],
        },
      ],
    });

    expect(csv).toContain('"Needs, wheelchair"');
    expect(csv).toContain('"Say ""hello"""');
  });

  test('skips gap markers and returns only a trailing newline for empty sections', () => {
    const empty = flightPacketResultToCsv({ sections: [] });
    expect(empty).toBe('\n');

    const withGap = flightPacketResultToCsv({
      sections: [
        {
          columns: [{ id: 'name', label: 'Name' }],
          rows: [{ marker: 'gap' }, { name: 'Rivera' }],
        },
      ],
    });

    expect(withGap).toBe('Name\nRivera\n');
    expect(withGap).not.toContain('gap');
  });

  test('collapses embedded newlines inside cell values', () => {
    const csv = flightPacketResultToCsv({
      sections: [
        {
          columns: [{ id: 'notes', label: 'Notes' }],
          rows: [{ notes: 'line one\nline two' }],
        },
      ],
    });

    expect(csv).toBe('Notes\nline one line two\n');
  });
});

describe('downloadFlightPacketCsv', () => {
  let createObjectURL;
  let revokeObjectURL;
  let clickSpy;
  let downloadedFilename;

  beforeEach(() => {
    downloadedFilename = undefined;
    createObjectURL = jest.fn(() => 'blob:packet-csv');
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
  });

  afterEach(() => {
    clickSpy.mockRestore();
  });

  test('downloads a CSV named after the flight with bus-color roster content', () => {
    downloadFlightPacketCsv(flightPacketFixture);

    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    const blobArg = createObjectURL.mock.calls[0][0];
    expect(blobArg.type).toBe('text/csv;charset=utf-8');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:packet-csv');
    expect(clickSpy).toHaveBeenCalled();

    expect(downloadedFilename).toBe('May-2026-flight-packet.csv');
  });
});