/** @jest-environment node */

import {
  activityChangeFallbackLabel,
  formatActivityChangeDisplayValue,
  isActivityChangeEmpty,
  parseActivityFieldChange,
  parseActivityPairingChange,
  splitActivityChangeAttribution,
} from '@/lib/activity-change';

describe('activity-change', () => {
  test('detects empty change markers', () => {
    expect(isActivityChangeEmpty('')).toBe(true);
    expect(isActivityChangeEmpty('—')).toBe(true);
    expect(isActivityChangeEmpty(' updated ')).toBe(false);
  });

  test('parses changed field from/to strings', () => {
    expect(parseActivityFieldChange('changed phone from: 555-0100 to: 555-0101')).toEqual({
      field: 'phone',
      from: '555-0100',
      to: '555-0101',
    });
    expect(
      parseActivityFieldChange('changed paid from: false to: true by: Debbie Krueger')
    ).toEqual({
      field: 'paid',
      from: 'false',
      to: 'true',
    });
    expect(parseActivityFieldChange('changed assigned caller from:  to: Mark by: Sam')).toEqual({
      field: 'assigned caller',
      from: '',
      to: 'Mark',
    });
  });

  test('splits trailing by: attribution from change text', () => {
    expect(splitActivityChangeAttribution('changed paid from: false to: true by: Debbie Krueger')).toEqual({
      body: 'changed paid from: false to: true',
      byUser: 'Debbie Krueger',
    });
  });

  test('formats display values for pills', () => {
    expect(formatActivityChangeDisplayValue('false')).toBe('No');
    expect(formatActivityChangeDisplayValue('true')).toBe('Yes');
    expect(formatActivityChangeDisplayValue('')).toBeNull();
    expect(formatActivityChangeDisplayValue('Mark')).toBe('Mark');
  });

  test('returns null for freeform change text', () => {
    expect(parseActivityFieldChange('Updated the fictional phone number')).toBeNull();
  });

  test('parses paired to and unpaired from change strings', () => {
    expect(parseActivityPairingChange('paired to: Timothy Quinn')).toEqual({
      action: 'paired',
      partnerName: 'Timothy Quinn',
    });
    expect(parseActivityPairingChange('unpaired from: Heather Newman by: Casey Morgan')).toEqual({
      action: 'unpaired',
      partnerName: 'Heather Newman',
    });
  });

  test('uses contextual fallback labels by activity type', () => {
    expect(activityChangeFallbackLabel('modified')).toBe('Record modified');
    expect(activityChangeFallbackLabel('added')).toBe('Application added');
  });
});