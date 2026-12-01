import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { paths } from '@/paths';

import { MobileNav } from '../mobile-nav';
import { SideNav } from '../vertical/side-nav';

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: jest.fn().mockResolvedValue('2.1.0'),
  },
}));

function singleLeafGroup() {
  return [
    {
      key: 'general',
      title: 'General',
      items: [
        {
          key: 'reports',
          title: 'Reports',
          icon: 'file',
          items: [
            {
              key: 'reports',
              title: 'Reports',
              href: paths.main.reports,
            },
          ],
        },
      ],
    },
  ];
}

function reactKeyWarnings(spy) {
  return spy.mock.calls
    .map((args) => args.map((arg) => (typeof arg === 'string' ? arg : '')).join(' '))
    .filter((message) => /key" prop is being spread|unique "key" prop|same key/i.test(message));
}

describe('hoisted single-leaf nav item', () => {
  let consoleError;

  beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  test('SideNav renders the hoisted link without spreading its key', () => {
    render(<SideNav items={singleLeafGroup()} />);

    expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', paths.main.reports);
    expect(reactKeyWarnings(consoleError)).toEqual([]);
  });

  test('MobileNav renders the hoisted link without spreading its key', () => {
    render(<MobileNav items={singleLeafGroup()} open onClose={() => {}} />);

    expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', paths.main.reports);
    expect(reactKeyWarnings(consoleError)).toEqual([]);
  });
});
