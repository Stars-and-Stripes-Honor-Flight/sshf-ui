/** @jest-environment node */

import {
  collectRosterSheetTasks,
  pairedRosterWrites,
  runRosterWrites,
} from '@/components/main/flight/roster-writes';

const busUpdate = { flight: { bus: 'Alpha1' } };

describe('pairedRosterWrites', () => {
  test('cascades a veteran edit to the paired guardian', () => {
    expect(pairedRosterWrites('vet-1', 'Veteran', busUpdate, { id: 'grd-1' })).toEqual([
      { personId: 'vet-1', personType: 'Veteran', updates: busUpdate },
      { personId: 'grd-1', personType: 'Guardian', updates: busUpdate },
    ]);
  });

  test('writes only the veteran when the pair has no guardian', () => {
    expect(pairedRosterWrites('vet-1', 'Veteran', busUpdate, null)).toEqual([
      { personId: 'vet-1', personType: 'Veteran', updates: busUpdate },
    ]);
  });

  test('does not cascade a guardian edit back to the veteran', () => {
    expect(pairedRosterWrites('grd-1', 'Guardian', busUpdate, { id: 'vet-1' })).toEqual([
      { personId: 'grd-1', personType: 'Guardian', updates: busUpdate },
    ]);
  });
});

describe('runRosterWrites', () => {
  test('refreshes once, on the last write of a paired edit', async () => {
    const updatePerson = jest.fn().mockResolvedValue(undefined);
    const writes = pairedRosterWrites('vet-1', 'Veteran', busUpdate, { id: 'grd-1' });

    await runRosterWrites(updatePerson, writes);

    expect(updatePerson).toHaveBeenCalledTimes(2);
    expect(updatePerson).toHaveBeenNthCalledWith(1, 'vet-1', 'Veteran', busUpdate, { refresh: false });
    expect(updatePerson).toHaveBeenNthCalledWith(2, 'grd-1', 'Guardian', busUpdate, { refresh: true });
  });

  test('refreshes a single-person edit', async () => {
    const updatePerson = jest.fn().mockResolvedValue(undefined);

    await runRosterWrites(updatePerson, pairedRosterWrites('vet-1', 'Veteran', busUpdate, null));

    expect(updatePerson).toHaveBeenCalledTimes(1);
    expect(updatePerson).toHaveBeenCalledWith('vet-1', 'Veteran', busUpdate, { refresh: true });
  });

  test('can suppress refresh on every write so the caller refreshes once', async () => {
    const updatePerson = jest.fn().mockResolvedValue(undefined);
    const writes = [
      { personId: 'grd-1', personType: 'Guardian', updates: busUpdate },
      { personId: 'vet-2', personType: 'Veteran', updates: { flight: { bus: 'Bravo1' } } },
    ];

    await runRosterWrites(updatePerson, writes, { refresh: false });

    expect(updatePerson.mock.calls.map((call) => call[3])).toEqual([{ refresh: false }, { refresh: false }]);
  });

  test('does not start later writes after an earlier write fails', async () => {
    const updatePerson = jest.fn().mockRejectedValue(new Error('Invalid bus'));
    const writes = pairedRosterWrites('vet-1', 'Veteran', busUpdate, { id: 'grd-1' });

    await expect(runRosterWrites(updatePerson, writes)).rejects.toThrow('Invalid bus');
    expect(updatePerson).toHaveBeenCalledTimes(1);
  });
});

describe('collectRosterSheetTasks', () => {
  function sheetForm({ values, baselineValues, pendingCallerSync = false }) {
    const bus = {
      kind: 'bus',
      label: 'Veteran Bus',
      key: 'Veteran.bus',
      role: 'Veteran',
      personId: 'vet-1',
      cascadeToGuardian: true,
      toPayload: (value) => ({ flight: { bus: value } }),
    };
    const seat = {
      kind: 'text',
      label: 'Veteran Seat',
      key: 'Veteran.seat',
      role: 'Veteran',
      personId: 'vet-1',
      toPayload: (value) => ({ flight: { seat: value } }),
    };
    const notes = {
      kind: 'readonly',
      label: 'Notes',
      key: 'Veteran.notes',
      role: 'Veteran',
      personId: 'vet-1',
    };
    return {
      form: {
        sections: [{ role: 'Veteran', fields: [bus, seat, notes] }],
        values,
        guardianId: 'grd-1',
        pendingCallerSync,
      },
      baseline: { values: baselineValues },
    };
  }

  test('batches a changed bus as one task that also writes the guardian', () => {
    const { form, baseline } = sheetForm({
      values: { 'Veteran.bus': 'Alpha1', 'Veteran.seat': '1A' },
      baselineValues: { 'Veteran.bus': 'Alpha4', 'Veteran.seat': '1A' },
    });

    const tasks = collectRosterSheetTasks(form, baseline, 'Sam');

    expect(tasks).toHaveLength(1);
    expect(tasks[0].errorMessage).toBe('Failed to update Veteran Bus');
    expect(tasks[0].writes).toEqual([
      { personId: 'vet-1', personType: 'Veteran', updates: { flight: { bus: 'Alpha1' } } },
      { personId: 'grd-1', personType: 'Guardian', updates: { flight: { bus: 'Alpha1' } } },
    ]);
  });

  test('keeps each changed field as its own task and skips unchanged and read-only fields', () => {
    const { form, baseline } = sheetForm({
      values: { 'Veteran.bus': 'Alpha1', 'Veteran.seat': '9Z', 'Veteran.notes': 'ignored' },
      baselineValues: { 'Veteran.bus': 'Alpha4', 'Veteran.seat': '1A', 'Veteran.notes': '' },
    });

    const tasks = collectRosterSheetTasks(form, baseline, 'Sam');

    expect(tasks.map((task) => task.writes.map((write) => write.updates))).toEqual([
      [{ flight: { bus: 'Alpha1' } }, { flight: { bus: 'Alpha1' } }],
      [{ flight: { seat: '9Z' } }],
    ]);
  });

  test('adds a guardian caller sync task when the sheet asked to sync', () => {
    const { form, baseline } = sheetForm({
      values: { 'Veteran.bus': 'Alpha4', 'Veteran.seat': '1A' },
      baselineValues: { 'Veteran.bus': 'Alpha4', 'Veteran.seat': '1A' },
      pendingCallerSync: true,
    });

    const tasks = collectRosterSheetTasks(form, baseline, 'Sam Caller');

    expect(tasks).toEqual([
      expect.objectContaining({
        errorMessage: 'Failed to sync guardian caller',
        writes: [
          {
            personId: 'grd-1',
            personType: 'Guardian',
            updates: { call: { assigned_to: 'Sam Caller' } },
          },
        ],
      }),
    ]);
  });
});
