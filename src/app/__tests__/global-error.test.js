import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { logger } from '@/lib/default-logger';

import GlobalError from '../global-error';

jest.mock('@/lib/default-logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

describe('global error boundary (#469)', () => {
  const thrown = new Error('root layout failed');

  test('defines html and body and shows the shared fallback', () => {
    const { container } = render(<GlobalError error={thrown} retry={jest.fn()} />);

    expect(container.querySelector('html')).toBeInTheDocument();
    expect(container.querySelector('body')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
  });

  test('retries and reports through the existing logger', async () => {
    const user = userEvent.setup();
    const retry = jest.fn();

    render(<GlobalError error={thrown} retry={retry} />);

    expect(screen.queryByText(/root layout failed/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalled();
    const logged = JSON.stringify(logger.error.mock.calls, (_key, value) => {
      if (value instanceof Error) {
        return { name: value.name, message: value.message, stack: value.stack };
      }
      return value;
    });
    expect(logged).not.toContain('root layout failed');
  });
});
