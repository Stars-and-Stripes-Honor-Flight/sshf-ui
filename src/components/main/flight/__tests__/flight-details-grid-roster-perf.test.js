import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

function buildManyPairs(count) {
  return Array.from({ length: count }, (_, index) => {
    const label = String.fromCharCode(65 + (index % 26));
    return buildPair(`pair-${index}`, `vet-${index}`, `Vet${label}${index}`, `grd-${index}`, `Grd${label}${index}`, `${index}A`);
  });
}

const ProfiledPairRow = React.memo(function ProfiledPairRow({ pairId, onRender, ...props }) {
  return (
    <React.Profiler id={pairId} onRender={onRender}>
      <PairRowStacked {...props} />
    </React.Profiler>
  );
});

describe('FlightDetailsGrid roster performance (#462)', () => {
  beforeEach(() => {
    mockViewport(1280);
  });

  test('clears active edit when the activity view changes and returns to Ops without a stuck editor', async () => {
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

    rerender(
      <FlightDetailsGrid pairs={pairs} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.OPS} />
    );
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Seat for Ada Example/i })).toBeInTheDocument();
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

    const renderCounts = new Map();
    const onProfilerRender = (pairId, phase) => {
      if (phase === 'mount' || phase === 'update') {
        renderCounts.set(pairId, (renderCounts.get(pairId) ?? 0) + 1);
      }
    };

    function PairTable({ rows }) {
      return (
        <RosterClickToEditProvider readOnly={false} activityPreset={ACTIVITY_PRESETS.OPS}>
          <table>
            {rows.map((pair, index) => (
              <ProfiledPairRow
                key={pair.pairId}
                pairId={pair.pairId}
                pair={pair}
                index={index}
                onRender={onProfilerRender}
                {...sharedRowProps}
              />
            ))}
          </table>
        </RosterClickToEditProvider>
      );
    }

    const { rerender } = render(<PairTable rows={[pairA, pairB]} />);

    expect(screen.getByText('Ada Example')).toBeInTheDocument();
    expect(screen.getByText('Bea Example')).toBeInTheDocument();
    const countsAfterMount = Object.fromEntries(renderCounts);

    const updatedPairB = {
      ...pairB,
      people: pairB.people.map((person) =>
        person.id === 'vet-b' ? { ...person, seat: '2A' } : person
      ),
    };

    rerender(<PairTable rows={[pairA, updatedPairB]} />);

    expect(screen.getByText('2A')).toBeInTheDocument();
    const deltaA = renderCounts.get('pair-a') - countsAfterMount['pair-a'];
    const deltaB = renderCounts.get('pair-b') - countsAfterMount['pair-b'];
    expect(deltaB).toBeGreaterThan(deltaA);
  });

  test('virtualized desktop roster renders a subset of pairs with rowcount metadata', async () => {
    const user = userEvent.setup();
    const pairs = buildManyPairs(24);

    render(<FlightDetailsGrid pairs={pairs} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.OPS} />);

    const scrollContainer = screen.getByTestId('roster-scroll-container');
    expect(scrollContainer).toBeInTheDocument();

    const mountedPairs = screen.getAllByTestId(/^roster-pair-pair-/);
    expect(mountedPairs.length).toBeGreaterThan(0);
    expect(mountedPairs.length).toBeLessThan(pairs.length);

    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', String(pairs.length + 1));

    const firstPair = mountedPairs[0];
    const visibleIndex = Number(firstPair.getAttribute('data-index'));
    const visibleVeteranName = `Vet${String.fromCharCode(65 + (visibleIndex % 26))}${visibleIndex} Example`;
    expect(screen.getByText(visibleVeteranName)).toBeInTheDocument();

    const expandButton = within(firstPair).getByRole('button', { name: 'expand row' });
    await user.click(expandButton);
    expect(within(firstPair).getByText(/Veteran:/)).toBeInTheDocument();
  });

  test('keeps expanded detail rows after the pair unmounts and remounts', async () => {
    const user = userEvent.setup();
    const pairs = buildManyPairs(12);
    const onUpdate = jest.fn();
    const { rerender } = render(
      <FlightDetailsGrid pairs={pairs} onUpdate={onUpdate} activityPreset={ACTIVITY_PRESETS.OPS} />
    );

    const initialPair = screen.getAllByTestId(/^roster-pair-pair-/)[0];
    const expandedPairId = initialPair.getAttribute('data-testid').replace('roster-pair-', '');
    await user.click(within(initialPair).getByRole('button', { name: 'expand row' }));
    expect(within(initialPair).getByText(/Veteran:/)).toBeInTheDocument();

    const withoutExpanded = pairs.filter((pair) => pair.pairId !== expandedPairId);
    rerender(
      <FlightDetailsGrid pairs={withoutExpanded} onUpdate={onUpdate} activityPreset={ACTIVITY_PRESETS.OPS} />
    );
    expect(screen.queryByTestId(`roster-pair-${expandedPairId}`)).not.toBeInTheDocument();

    rerender(<FlightDetailsGrid pairs={pairs} onUpdate={onUpdate} activityPreset={ACTIVITY_PRESETS.OPS} />);

    const remounted = await screen.findByTestId(`roster-pair-${expandedPairId}`);
    expect(within(remounted).getByText(/Veteran:/)).toBeInTheDocument();
    expect(within(remounted).getByRole('button', { name: 'expand row' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('commits a seat edit when the edited pair unmounts from the roster list', async () => {
    const user = userEvent.setup();
    const pairs = buildManyPairs(12);
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <FlightDetailsGrid pairs={pairs} onUpdate={onUpdate} activityPreset={ACTIVITY_PRESETS.OPS} />
    );

    const pairFive = screen.getByTestId('roster-pair-pair-5');
    const seatButton = within(pairFive).getByRole('button', { name: /Seat for Vet[A-Z]5 Example/i });
    await user.click(seatButton);
    const input = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    await user.clear(input);
    await user.type(input, '9Z');

    const filtered = pairs.filter((pair) => pair.pairId !== 'pair-5');
    rerender(
      <FlightDetailsGrid pairs={filtered} onUpdate={onUpdate} activityPreset={ACTIVITY_PRESETS.OPS} />
    );

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalled();
    });
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
  });


  test('closes an open Bus select when the roster scroll container scrolls', async () => {
    const user = userEvent.setup();
    const pairs = buildManyPairs(8);
    render(<FlightDetailsGrid pairs={pairs} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.OPS} />);

    const firstPair = screen.getByTestId('roster-pair-pair-0');
    const busButton = within(firstPair).getByRole('button', { name: /Bus for VetA0 Example/i });
    await user.click(busButton);

    expect(await screen.findByRole('listbox')).toBeInTheDocument();

    const scrollContainer = screen.getByTestId('roster-scroll-container');
    fireEvent.scroll(scrollContainer, { target: { scrollTop: 400 } });

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  test('keeps virtualized roster stable when pairs shrink while scrolled down', async () => {
    const pairs = buildManyPairs(20);
    const { rerender } = render(
      <FlightDetailsGrid pairs={pairs} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.OPS} />
    );

    const scrollContainer = screen.getByTestId('roster-scroll-container');
    fireEvent.scroll(scrollContainer, { target: { scrollTop: 6000 } });

    const filtered = pairs.slice(0, 6);
    rerender(
      <FlightDetailsGrid pairs={filtered} onUpdate={jest.fn()} activityPreset={ACTIVITY_PRESETS.OPS} />
    );

    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', String(filtered.length + 1));
    expect(screen.getAllByTestId(/^roster-pair-pair-/).length).toBeGreaterThan(0);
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