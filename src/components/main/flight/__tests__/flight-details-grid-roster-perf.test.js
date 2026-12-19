import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { mockViewport, readyPair, veteran, guardian } from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';

import { ACTIVITY_PRESETS } from '../column-configs';
import { FlightDetailsGrid, PairRowStacked } from '../flight-details-grid';
import { RosterClickToEditProvider } from '../roster-click-to-edit-cell';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }) => <a href={href}>{children}</a>,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getGuardian: jest.fn(),
    updateGuardian: jest.fn(),
    search: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const pairRowRenderCounts = new Map();

function buildPair(pairId, vetId, vetFirst, grdId, grdFirst, seat = '1A') {
  return {
    pairId,
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      veteran({
        id: vetId,
        name_first: vetFirst,
        name_last: 'Example',
        assigned_to: 'Pat Caller',
        seat,
      }),
      guardian({
        id: grdId,
        name_first: grdFirst,
        name_last: 'Example',
        crew: { crew_position: '' },
      }),
    ],
  };
}

describe('FlightDetailsGrid roster performance (#462)', () => {
  beforeEach(() => {
    mockViewport(1280);
    pairRowRenderCounts.clear();
    globalThis.__rosterPairRowRender = (pairId) => {
      pairRowRenderCounts.set(pairId, (pairRowRenderCounts.get(pairId) ?? 0) + 1);
    };
  });

  afterEach(() => {
    delete globalThis.__rosterPairRowRender;
  });

  test('clears active edit when the activity view changes', async () => {
    const user = userEvent.setup();
    const pairs = [buildPair('pair-a', 'vet-a', 'Ada', 'grd-a', 'Gus')];
    const { rerender } = render(
      <FlightDetailsGrid pairs={pairs} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.OPS} />
    );

    const seatButton = screen.getByRole('button', { name: /Seat for Ada Example/i });
    await user.click(seatButton);
    expect(screen.getByRole('textbox', { name: 'Veteran seat assignment' })).toBeInTheDocument();

    rerender(
      <FlightDetailsGrid pairs={pairs} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.APPAREL} />
    );

    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Shirt/i })).toBeInTheDocument();
  });

  test('does not re-render unchanged PairRowStacked rows when a sibling pair updates', () => {
    const pairA = buildPair('pair-a', 'vet-a', 'Ada', 'grd-a', 'Gus', '1A');
    const pairB = buildPair('pair-b', 'vet-b', 'Bea', 'grd-b', 'Ben', '1B');
    const onUpdate = jest.fn();
    const onOpenPairingDialog = jest.fn();
    const sharedRowProps = {
      onUpdate,
      onOpenPairingDialog,
      activityPreset: ACTIVITY_PRESETS.OPS,
      readOnly: false,
      compactRoster: true,
      stickyEnabled: true,
    };

    function PairTable({ rows }) {
      return (
        <RosterClickToEditProvider readOnly={false} activityPreset={ACTIVITY_PRESETS.OPS}>
          <table>
            {rows.map((pair, index) => (
              <PairRowStacked key={pair.pairId} pair={pair} index={index} {...sharedRowProps} />
            ))}
          </table>
        </RosterClickToEditProvider>
      );
    }

    const { rerender } = render(<PairTable rows={[pairA, pairB]} />);

    expect(screen.getByText('Ada Example')).toBeInTheDocument();
    expect(screen.getByText('Bea Example')).toBeInTheDocument();
    const countsAfterMount = Object.fromEntries(pairRowRenderCounts);

    const updatedPairB = {
      ...pairB,
      people: pairB.people.map((person) =>
        person.id === 'vet-b' ? { ...person, seat: '2A' } : person
      ),
    };

    rerender(<PairTable rows={[pairA, updatedPairB]} />);

    expect(screen.getByText('2A')).toBeInTheDocument();
    expect(pairRowRenderCounts.get('pair-a')).toBe(countsAfterMount['pair-a']);
    expect(pairRowRenderCounts.get('pair-b')).toBeGreaterThan(countsAfterMount['pair-b']);
  });

  test('virtualized desktop roster renders pairs and expanded details', async () => {
    const user = userEvent.setup();
    const pairs = Array.from({ length: 24 }, (_, index) => {
      const label = String.fromCharCode(65 + (index % 26));
      return buildPair(`pair-${index}`, `vet-${index}`, `Vet${label}${index}`, `grd-${index}`, `Grd${label}${index}`);
    });

    render(<FlightDetailsGrid pairs={pairs} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.OPS} />);

    const scrollContainer = document.querySelector('[data-scroll-container="true"]');
    expect(scrollContainer).toBeTruthy();

    const measuredGroups = document.querySelectorAll('tbody[data-index]');
    expect(measuredGroups.length).toBeGreaterThan(0);
    expect(measuredGroups.length).toBeLessThan(pairs.length);

    const firstVisibleGroup = measuredGroups[0];
    const visibleIndex = Number(firstVisibleGroup.getAttribute('data-index'));
    const visibleVeteranName = `Vet${String.fromCharCode(65 + (visibleIndex % 26))}${visibleIndex} Example`;
    expect(screen.getByText(visibleVeteranName)).toBeInTheDocument();

    const expandButton = within(firstVisibleGroup).getByRole('button', { name: 'expand row' });
    await user.click(expandButton);

    expect(within(firstVisibleGroup).getByText(/Veteran:/)).toBeInTheDocument();
  });

  test('read-only grid still renders roster rows in jsdom without a measured scroll height', () => {
    render(
      <FlightDetailsGrid
        pairs={[readyPair]}
        onUpdate={jest.fn()}
        readOnly
        activityPreset={ACTIVITY_PRESETS.OPS}
      />
    );
    expect(screen.getByText('Ada Example')).toBeInTheDocument();
    expect(screen.getByText('Gus Example')).toBeInTheDocument();
  });
});