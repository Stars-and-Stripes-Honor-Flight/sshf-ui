/**
 * Issue #323 — /guardians should send staff to the Veterans & Guardians search.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import GuardiansIndexPage from '../page';

const replace = jest.fn();
const push = jest.fn();
const redirect = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  redirect: (...args) => redirect(...args),
  usePathname: () => '/guardians',
}));

function navigationTargets() {
  return [...replace.mock.calls, ...push.mock.calls, ...redirect.mock.calls].map((call) => call[0]);
}

describe('guardians index redirect (#323)', () => {
  beforeEach(() => {
    replace.mockClear();
    push.mockClear();
    redirect.mockClear();
  });

  test('sends /guardians to /search and does not show the dead-end Guardian Details card', () => {
    render(<GuardiansIndexPage />);

    expect(navigationTargets()).toContain('/search');
    expect(screen.queryByRole('heading', { name: 'Guardian Details' })).not.toBeInTheDocument();
  });
});
