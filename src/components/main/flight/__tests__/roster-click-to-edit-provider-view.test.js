import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ACTIVITY_PRESETS } from '../column-configs';
import { rosterCellKey, RosterClickToEditProvider, useRosterClickToEdit } from '../roster-click-to-edit-cell';
import { RosterClickToEditCell } from '../roster-click-to-edit-cell';

function StoreCapture({ onStore }) {
  const ctx = useRosterClickToEdit();
  React.useEffect(() => {
    if (ctx?.store) {
      onStore(ctx.store);
    }
  }, [ctx?.store, onStore]);
  return null;
}

function DemoCell({ activityPreset, flightId, onStore }) {
  const cellKey = rosterCellKey('vet-1', 'Veteran', 'seat');
  return (
    <RosterClickToEditProvider readOnly={false} activityPreset={activityPreset} flightId={flightId}>
      <StoreCapture onStore={onStore} />
      <RosterClickToEditCell
        cellKey={cellKey}
        kind="text"
        fieldLabel="Seat"
        personName="Ada Example"
        displayValue="1A"
      >
        <input aria-label="Seat editor" />
      </RosterClickToEditCell>
    </RosterClickToEditProvider>
  );
}

describe('RosterClickToEditProvider view switches (#462)', () => {
  test('stays mounted and clears active edit when activityPreset changes', async () => {
    const user = userEvent.setup();
    let storeBefore;
    const { rerender } = render(<DemoCell activityPreset={ACTIVITY_PRESETS.OPS} onStore={(s) => { storeBefore = s; }} />);

    const readButton = screen.getByRole('button', { name: 'Seat for Ada Example: 1A' });
    await user.click(readButton);
    expect(screen.getByLabelText('Seat editor')).toBeInTheDocument();

    rerender(<DemoCell activityPreset={ACTIVITY_PRESETS.APPAREL} onStore={(s) => { expect(s).toBe(storeBefore); }} />);

    expect(screen.queryByLabelText('Seat editor')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seat for Ada Example: 1A' })).toBeInTheDocument();
  });

  test('preserves in-flight optimistic values across activity view changes', () => {
    const cellKey = rosterCellKey('vet-1', 'Veteran', 'seat');
    let store;
    const { rerender } = render(
      <DemoCell activityPreset={ACTIVITY_PRESETS.OPS} onStore={(s) => { store = s; }} />
    );
    store.setOptimisticValue(cellKey, '2B', '1A');
    store.setPendingSave(cellKey, true);

    rerender(<DemoCell activityPreset={ACTIVITY_PRESETS.APPAREL} onStore={(s) => { expect(s).toBe(store); }} />);

    expect(store.getCellSnapshot(cellKey).hasOptimistic).toBe(true);
    expect(store.getCellSnapshot(cellKey).optimistic).toBe('2B');
    expect(store.getCellSnapshot(cellKey).pending).toBe(true);
    expect(store.getActiveCellKey()).toBeNull();
  });

  test('clears optimistic state when flightId changes', () => {
    const cellKey = rosterCellKey('vet-1', 'Veteran', 'seat');
    let store;
    const { rerender } = render(
      <DemoCell activityPreset={ACTIVITY_PRESETS.OPS} flightId="flight-a" onStore={(s) => { store = s; }} />
    );
    store.setOptimisticValue(cellKey, '2B', '1A');

    rerender(
      <DemoCell activityPreset={ACTIVITY_PRESETS.OPS} flightId="flight-b" onStore={(s) => { expect(s).toBe(store); }} />
    );

    expect(store.getCellSnapshot(cellKey).hasOptimistic).toBe(false);
  });
});