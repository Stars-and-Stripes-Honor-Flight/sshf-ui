/**
 * Issue #323 — /veterans is a dead-end bounce page today. It should send
 * staff to the Veterans & Guardians search instead of rendering that page.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import VeteransIndexPage from '../page';

const replace = jest.fn();
const push = jest.fn();
const redirect = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  redirect: (...args) => redirect(...args),
  usePathname: () => '/veterans',
}));

function navigationTargets() {
  return [...replace.mock.calls, ...push.mock.calls, ...redirect.mock.calls].map((call) => call[0]);
}

describe('veterans index redirect (#323)', () => {
  beforeEach(() => {
    replace.mockClear();
    push.mockClear();
    redirect.mockClear();
  });

  test('sends /veterans to /search and does not show the dead-end Veteran Details card', () => {
    render(<VeteransIndexPage />);

    expect(navigationTargets()).toContain('/search');
    expect(screen.queryByRole('heading', { name: 'Veteran Details' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Go to Search/ })).not.toBeInTheDocument();
  });
});
