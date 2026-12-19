import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import {
  clickToEditEditorProps,
  RosterClickToEditCell,
  RosterClickToEditProvider,
  rosterCellKey,
  useRosterClickToEdit,
  useRosterClickToEditCell,
} from '@/components/main/flight/roster-click-to-edit-cell';
import { RosterMobilePhoneField } from '@/components/main/shared/roster-mobile-phone-field';

describe('RosterMobilePhoneField click-to-edit exit', () => {
  test('exits edit mode before the save promise settles', async () => {
    const user = userEvent.setup();
    let resolveSave;
    const onBlur = jest.fn(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        })
    );
    const onEditComplete = jest.fn();

    render(
      <RosterMobilePhoneField
        value="414-111-0000"
        onBlur={onBlur}
        clickToEdit
        onEditComplete={onEditComplete}
        inputProps={{ 'aria-label': 'Mobile phone' }}
      />
    );

    const input = screen.getByRole('textbox', { name: 'Mobile phone' });
    await user.click(input);
    await user.clear(input);
    await user.type(input, '4145070565');
    await user.tab();

    await waitFor(() => {
      expect(onEditComplete).toHaveBeenCalled();
    });
    expect(onBlur).toHaveBeenCalled();
    await act(async () => {
      resolveSave();
    });
  });

  test('rolls back a rejected save without an unhandled rejection', async () => {
    const user = userEvent.setup();
    const onOptimisticSettled = jest.fn();
    const onBlur = jest.fn().mockRejectedValue(new Error('save failed'));
    const unhandled = [];
    const onUnhandled = (reason) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    function PhoneHarness() {
      const ctx = useRosterClickToEdit();
      const cellKey = rosterCellKey('vet-1', 'Veteran', 'phone_mbl');
      const cell = useRosterClickToEditCell(cellKey);
      const displayValue = cell?.hasOptimistic ? cell.optimistic : '414-111-0000';
      return (
        <RosterClickToEditCell
          cellKey={cellKey}
          kind="text"
          fieldLabel="Mobile phone"
          personName="Ada Example"
          displayValue={displayValue}
        >
          <RosterMobilePhoneField
            value="414-111-0000"
            onBlur={onBlur}
            clickToEdit
            inputProps={{ 'aria-label': 'Mobile phone' }}
            {...clickToEditEditorProps(ctx, cellKey)}
            onOptimisticSettled={(ok) => {
              clickToEditEditorProps(ctx, cellKey).onOptimisticSettled(ok);
              onOptimisticSettled(ok);
            }}
          />
        </RosterClickToEditCell>
      );
    }

    try {
      render(
        <RosterClickToEditProvider>
          <PhoneHarness />
        </RosterClickToEditProvider>
      );

      await user.click(screen.getByRole('button', { name: 'Mobile phone for Ada Example: 414-111-0000' }));
      const input = screen.getByRole('textbox', { name: 'Mobile phone' });
      await user.clear(input);
      await user.type(input, '4145070565');
      await user.tab();

      await waitFor(() => {
        expect(onOptimisticSettled).toHaveBeenCalledWith(false);
      });
      expect(await screen.findByRole('button', { name: 'Mobile phone for Ada Example: 414-111-0000' })).toBeInTheDocument();
      await act(async () => {
        await Promise.resolve();
      });
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});
