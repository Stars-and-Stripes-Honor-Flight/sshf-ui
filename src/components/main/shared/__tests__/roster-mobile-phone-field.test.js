import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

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
});
