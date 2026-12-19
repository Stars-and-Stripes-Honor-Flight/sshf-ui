import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ACTIVITY_PRESETS } from '../column-configs';
import { rosterCellKey, RosterClickToEditProvider, useRosterClickToEdit } from '../roster-click-to-edit-cell';
import { RosterClickToEditCell } from '../roster-click-to-edit-cell';

function ProviderInstanceProbe() {
  const ctx = useRosterClickToEdit();
  return <span data-testid="provider-instance" data-id={String(ctx?.providerInstanceId ?? '')} />;
}

function DemoCell({ activityPreset }) {
  const cellKey = rosterCellKey('vet-1', 'Veteran', 'seat');
  return (
    <RosterClickToEditProvider readOnly={false} activityPreset={activityPreset}>
      <ProviderInstanceProbe />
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
    const { rerender } = render(<DemoCell activityPreset={ACTIVITY_PRESETS.OPS} />);

    const instanceBefore = screen.getByTestId('provider-instance').dataset.id;
    const readButton = screen.getByRole('button', { name: 'Seat for Ada Example: 1A' });
    await user.click(readButton);
    expect(screen.getByLabelText('Seat editor')).toBeInTheDocument();

    rerender(<DemoCell activityPreset={ACTIVITY_PRESETS.APPAREL} />);

    expect(screen.getByTestId('provider-instance').dataset.id).toBe(instanceBefore);
    expect(screen.queryByLabelText('Seat editor')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seat for Ada Example: 1A' })).toBeInTheDocument();
  });
});