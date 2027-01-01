import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { logger } from '@/lib/default-logger';

import RouteError from '../error';

jest.mock('@/lib/default-logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

describe('route error boundary (#469)', () => {
  const thrown = new Error('roster exploded with Casey Quinn details');

  test('shows the shared fallback instead of a blank page', () => {
    render(<RouteError error={thrown} retry={jest.fn()} />);

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText('This page couldn’t be displayed. Try again, or go back to Search.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
    expect(screen.getByText('If it keeps happening, contact an SSHF administrator.')).toBeInTheDocument();
  });

  test('retries the route and does not show the thrown message', async () => {
    const user = userEvent.setup();
    const retry = jest.fn();

    render(<RouteError error={thrown} retry={retry} />);

    expect(screen.queryByText(/Casey Quinn/)).not.toBeInTheDocument();
    expect(screen.queryByText(/roster exploded/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  test('reports the error through the existing logger without the message or name', () => {
    const error = new Error('roster exploded with Casey Quinn details');
    error.digest = 'routeDigest1';
    render(<RouteError error={error} retry={jest.fn()} />);

    expect(logger.error).toHaveBeenCalled();
    expect(screen.queryByText(/Casey Quinn/)).not.toBeInTheDocument();
    expect(screen.queryByText(/roster exploded/)).not.toBeInTheDocument();
    const logged = JSON.stringify(logger.error.mock.calls, (_key, value) => {
      if (value instanceof Error) {
        return { name: value.name, message: value.message, stack: value.stack, digest: value.digest };
      }
      return value;
    });
    expect(logged).not.toContain('roster exploded with Casey Quinn details');
    expect(logged).not.toContain('Casey Quinn');
    expect(logged).not.toContain(error.stack);
    expect(logger.error.mock.calls[0][0]).toBe('Route render error');
    expect(logger.error.mock.calls[0][1]).toEqual({ type: 'Error', digest: 'routeDigest1' });
  });

  test('announces the runtime error and focuses the heading', () => {
    render(<RouteError error={thrown} retry={jest.fn()} />);

    const heading = screen.getByRole('heading', { name: 'Something went wrong' });
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
