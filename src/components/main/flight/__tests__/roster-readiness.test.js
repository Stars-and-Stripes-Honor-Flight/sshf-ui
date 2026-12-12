import {
  getRosterReadiness,
  getRosterReadinessLabels,
  readinessChipTone,
} from '@/components/main/flight/roster-readiness';
import { readyPair, twoProblemPair, unpairedPair } from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';

describe('roster readiness priority', () => {
  test('ready pair yields Ready with no extras', () => {
    expect(getRosterReadiness(readyPair)).toEqual({ primary: 'Ready', extraCount: 0 });
    expect(getRosterReadinessLabels(readyPair)).toEqual(['Ready']);
  });

  test('unpaired veteran surfaces Needs guardian first', () => {
    expect(getRosterReadinessLabels(unpairedPair)[0]).toBe('Needs guardian');
    expect(readinessChipTone('Needs guardian')).toBe('red');
  });

  test('orders guardian before bus mismatch and mail on a multi-issue pair', () => {
    const labels = getRosterReadinessLabels(twoProblemPair);
    expect(labels[0]).toBe('Needs guardian');
    expect(labels[1]).toBe('Bus mismatch');
  });
});