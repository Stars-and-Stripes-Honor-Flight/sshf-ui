import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { renderWithUser } from '@/test/render-with-user';

import { ErrorState } from '@/components/core/error-state';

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

describe('ErrorState (#336)', () => {
  test('renders a persistent error alert named by its message', () => {
    renderWithUser(<ErrorState message="Couldn't load these results." />);

    const alert = screen.getByRole('alert', { name: /Couldn't load these results/i });
    expect(alert).toHaveClass('MuiAlert-colorError');
    expect(alert).not.toHaveClass('MuiAlert-colorSuccess');
    expectNamedBy(alert, /Couldn't load these results/i);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('shows no button when Try again has no handler', () => {
    renderWithUser(<ErrorState message="Couldn't load these results." actionLabel="Try again" />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  test('runs Try again from click, Enter, and Space', async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();

    renderWithUser(<ErrorState message="Couldn't load these results." actionLabel="Try again" onAction={onAction} />);

    const alert = screen.getByRole('alert', { name: /Couldn't load these results/i });
    const retry = within(alert).getByRole('button', { name: 'Try again' });
    await user.click(retry);
    retry.focus();
    await user.keyboard('{Enter}');
    await user.keyboard('{Space}');

    expect(onAction).toHaveBeenCalledTimes(3);
    expect(alert).toBeInTheDocument();
  });

  test('renders an optional title and a secondary action for a missing record', async () => {
    const user = userEvent.setup();
    const onBack = jest.fn();

    renderWithUser(
      <ErrorState
        title="Flight not found"
        message="This flight is not in the system."
        secondaryActionLabel="Back to Flights"
        onSecondaryAction={onBack}
      />
    );

    expect(screen.getByRole('heading', { name: 'Flight not found' })).toBeInTheDocument();
    expect(screen.getByRole('alert', { name: /This flight is not in the system/i })).toHaveClass('MuiAlert-colorError');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to Flights' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test('offers Retry and a secondary Back action together', async () => {
    const user = userEvent.setup();
    const onRetry = jest.fn();
    const onBack = jest.fn();

    renderWithUser(
      <ErrorState
        title="Couldn't load this flight"
        message="Something went wrong while loading this flight."
        actionLabel="Retry"
        onAction={onRetry}
        secondaryActionLabel="Back to Flights"
        onSecondaryAction={onBack}
      />
    );

    const alert = screen.getByRole('alert');
    expect(within(alert).getByRole('heading', { name: "Couldn't load this flight" })).toBeInTheDocument();
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    await user.click(within(alert).getByRole('button', { name: 'Back to Flights' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test('renders an illustrated full-page mode with the shared illustration', () => {
    renderWithUser(
      <ErrorState
        illustrated
        title="Something went wrong"
        message="This page couldn’t be displayed. Try again, or go back to Search."
        illustration="/assets/error.svg"
        helper="If it keeps happening, contact an SSHF administrator."
      />
    );

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText('This page couldn’t be displayed. Try again, or go back to Search.')).toBeInTheDocument();
    expect(screen.getByText('If it keeps happening, contact an SSHF administrator.')).toBeInTheDocument();
    expect(document.querySelector('img[src="/assets/error.svg"]')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
