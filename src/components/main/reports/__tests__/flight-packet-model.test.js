/** @jest-environment node */

import { flightPacketFixture } from '../__fixtures__/flight-packet-fixture';

function buildFlightPacketModel(result) {
  const loaded = require('@/components/main/reports/flight-packet-model');
  return loaded.buildFlightPacketModel(result);
}

describe('buildFlightPacketModel', () => {
  test('keeps buses in API section order', () => {
    const model = buildFlightPacketModel(flightPacketFixture);

    expect(model.buses.map((bus) => bus.meta.bus)).toEqual(['Bravo1', 'Alpha4']);
  });

  test('places paired rows, a gap, unpaired rows, then crew', () => {
    const model = buildFlightPacketModel(flightPacketFixture);
    const bravo = model.buses[0];

    expect(bravo.rosterRows.map((row) => row.kind || row.marker)).toEqual(['pair', 'gap', 'unpaired']);
    expect(bravo.crew.rows.map((row) => row.position)).toEqual(['Medical Team']);
  });

  test('copies header fields from section meta', () => {
    const model = buildFlightPacketModel(flightPacketFixture);
    const alpha = model.buses[1];

    expect(alpha.meta).toEqual(
      expect.objectContaining({
        flightDate: '2026-05-01',
        flightName: 'May 2026',
        busLabel: 'Alpha Green',
        company: 'North Bus Co',
        color: 'Green',
        stops: ['IAD', 'ANC'],
        busCaptain: 'Jordan Example',
        busDriver: '',
        returnTime: '',
      })
    );
    expect(alpha.dateLabel).toBe('May 01, 2026');
    expect(alpha.cellBusLabel).toBe('ALPHA GREEN');
  });

  test('keeps roster columns from the section, including the blank tip and stop columns, and drops Warning', () => {
    const model = buildFlightPacketModel(flightPacketFixture);
    const alpha = model.buses[1];

    expect(alpha.rosterColumns.map((column) => column.id)).toEqual([
      'conflict',
      'branch',
      'seat',
      'medLevel',
      'veteranLast',
      'veteranFirst',
      'guardianLast',
      'guardianFirst',
      'tip',
      'stop_1',
      'stop_2',
    ]);
    expect(alpha.rosterColumns.map((column) => column.label)).toEqual([
      'Conflict',
      'Branch',
      'Seat',
      'Med Level',
      'Veteran Last',
      'Veteran First',
      'Guardian Last',
      'Guardian First',
      '$',
      'IAD',
      'ANC',
    ]);
    expect(alpha.rosterColumns.some((column) => column.id === 'warning' || column.label === 'Warning')).toBe(false);
  });

  test('marks a row with a bus-mismatch warning and adds a legend only for that bus', () => {
    const model = buildFlightPacketModel(flightPacketFixture);
    const bravo = model.buses[0];
    const alpha = model.buses[1];
    const paired = bravo.rosterRows.find((row) => row.kind === 'pair');
    const unpaired = bravo.rosterRows.find((row) => row.kind === 'unpaired');

    expect(paired.mismatch).toBe(false);
    expect(unpaired.mismatch).toBe(true);
    expect(unpaired.warning).toBe('Rivera is on Alpha Green but paired guardian Quinn is on Bravo Red.');
    expect(bravo.mismatchLegend).toBe('* Bus mismatch');
    expect(alpha.rosterRows.every((row) => row.mismatch !== true)).toBe(true);
    expect(alpha.mismatchLegend).toBe('');
  });

  test('emits no bus pages when sections are empty', () => {
    const model = buildFlightPacketModel({ ...flightPacketFixture, sections: [] });

    expect(model.buses).toEqual([]);
  });

  test('puts each cross-bus warning in the banner once', () => {
    const model = buildFlightPacketModel(flightPacketFixture);

    expect(model.banner).toEqual(['Alex Example is paired on two buses']);
  });
});
