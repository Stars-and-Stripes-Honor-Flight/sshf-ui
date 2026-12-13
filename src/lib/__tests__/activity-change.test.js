import {
  activityChangeFallbackLabel,
  isActivityChangeEmpty,
  parseActivityFieldChange,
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
  });

  test('returns null for freeform change text', () => {
    expect(parseActivityFieldChange('Updated the fictional phone number')).toBeNull();
  });

  test('uses contextual fallback labels by activity type', () => {
    expect(activityChangeFallbackLabel('modified')).toBe('Record modified');
    expect(activityChangeFallbackLabel('added')).toBe('Application added');
  });
});