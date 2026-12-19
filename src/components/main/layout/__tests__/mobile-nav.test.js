import { readFileSync } from 'node:fs';
import path from 'node:path';

import * as React from 'react';
import { render, screen, within } from '@testing-library/react';

import '@testing-library/jest-dom';

import { resetApiVersionCache } from '@/lib/api-version';

import { MobileNav } from '../mobile-nav';

const packageVersion = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')).version;

const mockGetPublicApiVersion = jest.fn();

jest.mock('next/navigation', () => ({
  usePathname: () => '/search',
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getPublicApiVersion: (...args) => mockGetPublicApiVersion(...args),
  },
}));

describe('MobileNav list structure', () => {
  beforeEach(() => {
    resetApiVersionCache();
    mockGetPublicApiVersion.mockResolvedValue('2.1.0');
  });

  test('keeps the flat menu as one list of links', () => {
    render(
      <MobileNav
        open
        onClose={() => {}}
        items={[
          { key: 'search', title: 'Search Records', href: '/search', icon: 'address-book' },
          { key: 'flights', title: 'Flights', href: '/flights', icon: 'airplane' },
        ]}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('list')).toHaveLength(1);
    expect(within(nav).getAllByRole('listitem')).toHaveLength(2);
    expect(within(nav).getByRole('link', { name: 'Search Records' })).toHaveAttribute('href', '/search');
    expect(within(nav).getByRole('link', { name: 'Flights' })).toHaveAttribute('href', '/flights');
  });

  test('keeps drawer paper styles on the mobile nav surface', () => {
    render(<MobileNav items={[]} open onClose={() => {}} />);

    const paper = document.querySelector('.MuiDrawer-paper');
    expect(paper).toBeTruthy();
    expect(paper).toHaveStyle({
      backgroundColor: 'var(--MobileNav-background)',
      width: 'var(--MobileNav-width)',
    });
  });
});

describe('MobileNav version line', () => {
  beforeEach(() => {
    resetApiVersionCache();
    mockGetPublicApiVersion.mockReset();
  });

  test('shows the package.json UI version and the fetched API version in the drawer', async () => {
    mockGetPublicApiVersion.mockResolvedValue('2.4.6');

    render(<MobileNav items={[]} open onClose={() => {}} />);

    expect(packageVersion).not.toBe('0.0.0');
    expect(await screen.findByText(`UI ${packageVersion} · API 2.4.6`)).toBeInTheDocument();
    expect(screen.queryByText(/0\.0\.0/)).not.toBeInTheDocument();
    expect(mockGetPublicApiVersion).toHaveBeenCalledTimes(1);
  });

  test('keeps the UI version and marks the API unknown when the lookup fails', async () => {
    mockGetPublicApiVersion.mockResolvedValue(null);

    render(<MobileNav items={[]} open onClose={() => {}} />);

    expect(await screen.findByText(`UI ${packageVersion} · API unknown`)).toBeInTheDocument();
  });
});
