/**
 * Issue #323 — /flights should send staff to the flights search.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import FlightsIndexPage from '../page';

const replace = jest.fn();
const push = jest.fn();
const redirect = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  redirect: (...args) => redirect(...args),
  usePathname: () => '/flights',
}));

function navigationTargets() {
  return [...replace.mock.calls, ...push.mock.calls, ...redirect.mock.calls].map((call) => call[0]);
}

describe('flights index redirect (#323)', () => {
  beforeEach(() => {
    replace.mockClear();
    push.mockClear();
    redirect.mockClear();
  });

  test('sends /flights to /search-flights and does not show the dead-end Flight Details card', () => {
    render(<FlightsIndexPage />);

    expect(navigationTargets()).toContain('/search-flights');
    expect(screen.queryByRole('heading', { name: 'Flight Details' })).not.toBeInTheDocument();
  });
});
