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
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalled();
    expect(screen.queryByText(/search crashed/)).not.toBeInTheDocument();
  });
});
