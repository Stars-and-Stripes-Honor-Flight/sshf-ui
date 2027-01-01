import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ErrorFallback, ErrorFallbackLayout } from '@/components/core/error-fallback';

describe('ErrorFallback (#469)', () => {
  test('renders the shared illustration, title, message, and helper copy', () => {
    render(
      <ErrorFallback
        title="Something went wrong"
        message="This page couldn’t be displayed. Try again, or go back to Search."
        illustration="/assets/error.svg"
        helper="If it keeps happening, contact an SSHF administrator."
      />
    );

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(
      screen.getByText('This page couldn’t be displayed. Try again, or go back to Search.')
    ).toBeInTheDocument();
    expect(screen.getByText('If it keeps happening, contact an SSHF administrator.')).toBeInTheDocument();
    expect(document.querySelector('img[src="/assets/error.svg"]')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /.+/ })).not.toBeInTheDocument();
  });

  test('runs the primary action and links the secondary action', async () => {
    const user = userEvent.setup();
    const onPrimary = jest.fn();

    render(
      <ErrorFallback
        title="Something went wrong"
        message="This page couldn’t be displayed. Try again, or go back to Search."
        illustration="/assets/error.svg"
        primaryAction={{ label: 'Try again', onClick: onPrimary }}
        secondaryAction={{ label: 'Back to Search', href: '/search' }}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
  });

  test('does not render raw error text or a stack trace', () => {
    render(
      <ErrorFallback
        title="Something went wrong"
        message="This page couldn’t be displayed. Try again, or go back to Search."
        illustration="/assets/error.svg"
      />
    );

    expect(screen.queryByText(/TypeError/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/at FlightDetails/i)).not.toBeInTheDocument();
  });

  test('lets a sibling AccessDenied reuse the base layout with custom actions', () => {
    render(
      <ErrorFallbackLayout
        title="Access required"
        message="This page requires an authorized SSHF account."
        illustration="/assets/error.svg"
        illustrationAlt=""
        actions={<button type="button">Sign out</button>}
      />
    );

    expect(screen.getByRole('heading', { name: 'Access required' })).toBeInTheDocument();
    expect(screen.getByText('This page requires an authorized SSHF account.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(document.querySelector('img[src="/assets/error.svg"]')).toBeInTheDocument();
  });
});
