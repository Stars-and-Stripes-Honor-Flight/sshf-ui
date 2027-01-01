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
    expect(screen.getByText('This page couldn’t be displayed. Try again, or go back to Search.')).toBeInTheDocument();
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

  test('renders as a main landmark by default and as a div or section when asked', () => {
    const { rerender } = render(
      <ErrorFallback title="Something went wrong" message="This page couldn’t be displayed." />
    );

    expect(screen.getByRole('main')).toBeInTheDocument();

    rerender(<ErrorFallback title="Something went wrong" message="This page couldn’t be displayed." component="div" />);
    expect(screen.queryByRole('main')).not.toBeInTheDocument();

    rerender(
      <ErrorFallbackLayout
        title="This section couldn’t be displayed"
        message="The rest of the page still works."
        component="section"
      />
    );
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    expect(document.querySelector('section')).toBeInTheDocument();
  });

  test('shows a retry icon from an explicit icon prop rather than the label text', () => {
    render(
      <ErrorFallback
        title="Something went wrong"
        message="This page couldn’t be displayed."
        primaryAction={{ label: 'Reload roster', onClick: jest.fn(), icon: 'retry' }}
      />
    );

    expect(screen.getByRole('button', { name: 'Reload roster' }).querySelector('svg')).toBeInTheDocument();
  });

  test('announces runtime errors and focuses the heading when asked', () => {
    render(
      <ErrorFallback
        announce
        title="Something went wrong"
        message="This page couldn’t be displayed. Try again, or go back to Search."
      />
    );

    const heading = screen.getByRole('heading', { name: 'Something went wrong' });
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
  });

  test('does not announce or steal focus for a static fallback', () => {
    render(
      <ErrorFallback
        title="404: Page not found"
        message="This page could not be found. Check the address or return to Search."
      />
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '404: Page not found' })).not.toHaveFocus();
  });
});
