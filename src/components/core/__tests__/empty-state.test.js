import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { EmptyState } from '@/components/core/empty-state';
import { renderWithUser } from '@/test/render-with-user';

function expectNamedBy(element, pattern) {
  expect(element).not.toHaveAttribute('aria-label');
  const ids = element.getAttribute('aria-labelledby');
  expect(ids).toEqual(expect.any(String));
  const text = ids
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ');
  expect(text).toMatch(pattern);
}

describe('EmptyState (#336)', () => {
  test('shows a plain-language message and no action when none applies', () => {
    renderWithUser(<EmptyState message="No veterans on the waitlist." />);

    const empty = screen.getByRole('status', { name: /No veterans on the waitlist/i });
    expectNamedBy(empty, /No veterans on the waitlist/i);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('runs Clear filters from click, Enter, and Space', async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();

    renderWithUser(
      <EmptyState
        message="No results match these filters."
        actionLabel="Clear filters"
        onAction={onAction}
      />
    );

    const empty = screen.getByRole('status', { name: /No results match these filters/i });
    const clear = within(empty).getByRole('button', { name: 'Clear filters' });
    await user.click(clear);
    clear.focus();
    await user.keyboard('{Enter}');
    await user.keyboard('{Space}');

    expect(onAction).toHaveBeenCalledTimes(3);
  });
});
