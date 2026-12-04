import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { EmptyState } from '@/components/core/empty-state';
import { renderWithUser } from '@/test/render-with-user';

describe('EmptyState (#336)', () => {
  test('shows a plain-language message and no action when none applies', () => {
    renderWithUser(<EmptyState message="No veterans on the waitlist." />);

    expect(screen.getByRole('status', { name: 'No veterans on the waitlist.' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('offers Clear filters as the next action and runs it when clicked', async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();

    renderWithUser(
      <EmptyState
        message="No veterans match these filters."
        actionLabel="Clear filters"
        onAction={onAction}
      />
    );

    const empty = screen.getByRole('status', { name: /No veterans match these filters/i });
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
