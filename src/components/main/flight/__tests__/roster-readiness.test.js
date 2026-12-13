import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import '@testing-library/jest-dom';

import {
  computeReadinessVisibleChipCount,
  getRosterReadiness,
  getRosterReadinessLabels,
  ReadinessChipsCell,
  readinessChipTone,
  resetReadinessChipMeasureCache,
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

describe('computeReadinessVisibleChipCount', () => {
  test('fits all chips when width is generous', () => {
    expect(computeReadinessVisibleChipCount([80, 90, 70], 36, 400)).toBe(3);
  });

  test('reserves space for +N badge when trailing chips do not fit', () => {
    expect(computeReadinessVisibleChipCount([120, 120, 120], 40, 180)).toBe(1);
  });

  test('does not show two chips when a third label still needs a +N badge', () => {
    expect(computeReadinessVisibleChipCount([100, 80, 70], 30, 190)).toBe(1);
  });

  test('shows two chips when they fit with the +N badge', () => {
    expect(computeReadinessVisibleChipCount([100, 80, 70], 30, 222)).toBe(2);
  });
});

describe('ReadinessChipsCell', () => {
  beforeEach(() => {
    resetReadinessChipMeasureCache();
  });

  test('renders readiness chips for a multi-issue pair', () => {
    render(
      <div style={{ width: 480 }}>
        <ReadinessChipsCell pair={twoProblemPair} />
      </div>
    );
    for (const label of getRosterReadinessLabels(twoProblemPair)) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  test('shows +N when chip row is narrower than the sum of chip widths', async () => {
    const OriginalResizeObserver = global.ResizeObserver;
    global.ResizeObserver = class {
      constructor(callback) {
        this.callback = callback;
      }

      observe(element) {
        Object.defineProperty(element, 'clientWidth', { configurable: true, value: 88 });
        this.callback();
      }

      disconnect() {}
    };

    render(
      <div style={{ width: 88 }}>
        <ReadinessChipsCell pair={twoProblemPair} />
      </div>
    );

    await waitFor(() => {
      expect(screen.getByRole('status', { name: /more:/i })).toBeInTheDocument();
    });

    global.ResizeObserver = OriginalResizeObserver;
  });
});