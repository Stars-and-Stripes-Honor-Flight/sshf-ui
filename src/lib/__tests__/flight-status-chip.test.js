/** @jest-environment node */

import { getFlightStatusChipColor } from '@/lib/flight-status-chip';

describe('getFlightStatusChipColor', () => {
  test('colors Deceased, Copied, and Future-PostRestriction the same way for forms and search', () => {
    const deceased = getFlightStatusChipColor('Deceased');
    const copied = getFlightStatusChipColor('Copied');
    const restricted = getFlightStatusChipColor('Future-PostRestriction');
    const removed = getFlightStatusChipColor('Removed');

    expect(deceased.mui).toBe('error');
    expect(copied.mui).toBe('default');
    expect(restricted.mui).toBe('error');

    expect(copied.bgcolor).toBe(deceased.bgcolor);
    expect(copied.color).toBe(deceased.color);
    expect(restricted.bgcolor).toBe(removed.bgcolor);
    expect(restricted.color).toBe(removed.color);
  });

  test('keeps the existing search tints for Active and the other future statuses', () => {
    expect(getFlightStatusChipColor('Active')).toMatchObject({
      mui: 'success',
      bgcolor: '#dcfce7',
      color: '#14532d',
    });
    expect(getFlightStatusChipColor('Future-Spring').mui).toBe('warning');
    expect(getFlightStatusChipColor('Future-Fall').mui).toBe('warning');
  });

  test('uses a neutral chip when the status is unknown', () => {
    expect(getFlightStatusChipColor('No Status')).toEqual({
      mui: 'default',
      bgcolor: 'action.selected',
      color: 'text.primary',
    });
  });
});
