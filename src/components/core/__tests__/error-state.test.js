import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ErrorState } from '@/components/core/error-state';
import { renderWithUser } from '@/test/render-with-user';

describe('ErrorState (#336)', () => {
  test('renders a persistent inline alert with plain-language copy', () => {
    renderWithUser(<ErrorState message="Couldn't load these results." />);

    expect(
      screen.getByRole('alert', { name: "Couldn't load these results." })
    ).toBeInTheDocument();
  });

  test('runs the next action when Try again is clicked', async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();

    renderWithUser(
      <ErrorState
        message="Couldn't load these results."
        actionLabel="Try again"
        onAction={onAction}
      />
    );

    const alert = screen.getByRole('alert', { name: /Couldn't load these results/i });
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(alert).toBeInTheDocument();
  });
});
