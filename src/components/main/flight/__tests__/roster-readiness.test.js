import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import '@testing-library/jest-dom';

import {
  readyPair,
  twoProblemPair,
  unpairedPair,
} from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';

import {
  computeReadinessVisibleChipCount,
  getPairReadinessAccent,
  getRosterReadiness,
  getRosterReadinessLabels,
  ReadinessChipsCell,
  readinessChipTone,
  readyChipTextColor,
  resetReadinessChipMeasureCache,
} from '@/components/main/flight/roster-readiness';
import { kepple } from '@/styles/theme/colors';

function contrastRatio(foreground, background) {
  const linear = (hex, offset) => {
    const channel = Number.parseInt(hex.replace('#', '').slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (hex) => 0.2126 * linear(hex, 0) + 0.7152 * linear(hex, 2) + 0.0722 * linear(hex, 4);
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

describe('readyChipTextColor', () => {
  test('uses kepple 700 on the light ready chip so the label clears 4.5:1', () => {
    expect(readyChipTextColor(false)).toBe(kepple[700]);
    // Chip fill is alpha(success.main, 0.12) on white (#e3f6f3). kepple[600] is 3.40:1.
    expect(contrastRatio(kepple[700], '#e3f6f3')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(kepple[600], '#e3f6f3')).toBeLessThan(4.5);
  });

  test('keeps the light success tone in dark mode', () => {
    expect(readyChipTextColor(true)).toBe('success.light');
  });
});

describe('roster readiness priority', () => {
  test('ready pair yields Ready with no extras', () => {
    expect(getRosterReadiness(readyPair)).toEqual({ primary: 'Ready', extraCount: 0 });
    expect(getRosterReadinessLabels(readyPair)).toEqual(['Ready']);
  });

  test('unpaired veteran surfaces Needs guardian first', () => {
    expect(getRosterReadinessLabels(unpairedPair)[0]).toBe('Needs guardian');
    expect(readinessChipTone('Needs guardian')).toBe('red');
  });

  test('missing paired guardian surfaces only Missing Person, not Needs guardian', () => {
    const missingPairedPair = {
      pairId: 'missing-paired',
      busMismatch: false,
      missingPairedPerson: true,
      people: [
        {
          type: 'Veteran',
          id: 'vet-sage',
          name_first: 'Sage',
          name_last: 'Testerly',
          bus: 'Alpha4',
          confirmed: true,
          medical_form: true,
          medical_level: 'Level 1',
          mail_call_received: true,
        },
      ],
    };

    expect(getRosterReadinessLabels(missingPairedPair)).toEqual(['Missing Person']);
    expect(getRosterReadiness(missingPairedPair)).toEqual({ primary: 'Missing Person', extraCount: 0 });
    expect(getRosterReadinessLabels(missingPairedPair)).not.toContain('Needs guardian');
  });

  test('Missing Person stays red, matching error severity on mobile cards and compact Ops rows', () => {
    const missingPairedPair = {
      pairId: 'missing-paired',
      busMismatch: false,
      missingPairedPerson: true,
      people: [
        {
          type: 'Veteran',
          id: 'vet-sage',
          name_first: 'Sage',
          name_last: 'Testerly',
          bus: 'Alpha4',
          confirmed: true,
          medical_form: true,
          medical_level: 'Level 1',
          mail_call_received: true,
        },
      ],
    };

    expect(readinessChipTone('Missing Person')).toBe('red');
    expect(getPairReadinessAccent(missingPairedPair)).toBe('red');
    expect(getPairReadinessAccent(unpairedPair)).toBe('red');
    expect(readinessChipTone('Bus mismatch')).toBe('amber');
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
