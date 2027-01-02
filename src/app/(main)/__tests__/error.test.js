import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { logger } from '@/lib/default-logger';

import MainRouteError from '../error';

jest.mock('@/lib/default-logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

describe('(main) route error boundary (#469)', () => {
  test('keeps the same shared fallback copy used by the app shell', async () => {
    const user = userEvent.setup();
    const retry = jest.fn();

    render(<MainRouteError error={new Error('search crashed')} retry={retry} />);

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalled();
    expect(screen.queryByText(/search crashed/)).not.toBeInTheDocument();
    const logged = JSON.stringify(logger.error.mock.calls, (_key, value) => {
      if (value instanceof Error) {
        return { name: value.name, message: value.message, stack: value.stack };
      }
      return value;
    });
    expect(logged).not.toContain('search crashed');
  });
});
