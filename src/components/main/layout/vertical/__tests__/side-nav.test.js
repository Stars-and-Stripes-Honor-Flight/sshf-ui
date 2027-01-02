import { readFileSync } from 'node:fs';
import path from 'node:path';

import * as React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { resetApiVersionCache } from '@/lib/api-version';

import { SideNav } from '../side-nav';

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

describe('SideNav version line', () => {
  beforeEach(() => {
    resetApiVersionCache();
    mockGetPublicApiVersion.mockReset();
  });

  test('shows the package.json UI version and the fetched API version', async () => {
    mockGetPublicApiVersion.mockResolvedValue('2.4.6');

    render(<SideNav items={[]} />);

    expect(packageVersion).not.toBe('0.0.0');
    expect(await screen.findByText(`UI ${packageVersion} · API 2.4.6`)).toBeInTheDocument();
    expect(screen.queryByText(/0\.0\.0/)).not.toBeInTheDocument();
    expect(mockGetPublicApiVersion).toHaveBeenCalledTimes(1);
  });

  test('keeps the UI version and marks the API unknown when the lookup fails', async () => {
    mockGetPublicApiVersion.mockRejectedValue(new Error('network down'));

    render(<SideNav items={[]} />);

    expect(await screen.findByText(`UI ${packageVersion} · API unknown`)).toBeInTheDocument();
    expect(screen.queryByText(/0\.0\.0/)).not.toBeInTheDocument();
  });
});

describe('SideNav list structure', () => {
  beforeEach(() => {
    resetApiVersionCache();
    mockGetPublicApiVersion.mockResolvedValue('2.1.0');
  });

  test('keeps the flat sidebar as one list of links', () => {
    render(
      <SideNav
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
});

describe('SideNav collapsed icon rail', () => {
  const onCollapsedChange = jest.fn();

  beforeEach(() => {
    onCollapsedChange.mockReset();
    resetApiVersionCache();
    mockGetPublicApiVersion.mockResolvedValue('2.1.0');
  });

  test('hides group titles, labels, and version line while keeping accessible icon links', async () => {
    render(
      <SideNav
        collapsed
        items={[
          {
            key: 'general',
            title: 'General',
            items: [{ key: 'search', title: 'Search Records', href: '/search', icon: 'address-book' }],
          },
        ]}
        onCollapsedChange={onCollapsedChange}
      />
    );

    expect(screen.queryByText('General')).not.toBeInTheDocument();
    expect(screen.queryByText('Search Records')).not.toBeInTheDocument();
    expect(screen.queryByText(new RegExp(`UI ${packageVersion}`))).not.toBeInTheDocument();

    const link = screen.getByRole('link', { name: 'Search Records' });
    expect(link).toHaveAttribute('href', '/search');
  });

  test('opens a flyout menu for parent items with nested child links', async () => {
    const user = userEvent.setup();

    render(
      <SideNav
        collapsed
        items={[
          {
            key: 'workbench',
            title: 'Workbench',
            items: [
              {
                key: 'reports-group',
                title: 'Reports Group',
                icon: 'file',
                items: [
                  { key: 'reports-summary', title: 'Summary Report', href: '/reports/summary' },
                  { key: 'reports-detail', title: 'Detail Report', href: '/reports/detail' },
                ],
              },
            ],
          },
        ]}
        onCollapsedChange={onCollapsedChange}
      />
    );

    const parent = screen.getByRole('button', { name: 'Reports Group' });
    await user.click(parent);

    const menu = await screen.findByRole('menu');
    const summary = within(menu).getByRole('menuitem', { name: 'Summary Report' });
    expect(summary).toHaveAttribute('href', '/reports/summary');

    await user.click(summary);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('calls onCollapsedChange when the header toggle is clicked', async () => {
    const user = userEvent.setup();

    render(<SideNav collapsed={false} items={[]} onCollapsedChange={onCollapsedChange} />);

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
  });
});

describe('SideNav section toggle (#324)', () => {
  beforeEach(() => {
    resetApiVersionCache();
    mockGetPublicApiVersion.mockResolvedValue('2.1.0');
    window.localStorage.removeItem('nav-items-state');
  });

  test('exposes aria-expanded on a collapsible section and updates it when toggled', async () => {
    const user = userEvent.setup();

    render(
      <SideNav
        items={[
          {
            key: 'workbench',
            title: 'Workbench',
            items: [
              {
                key: 'tools',
                title: 'Tools',
                icon: 'database',
                items: [
                  { key: 'query', title: 'Ad-hoc Query', href: '/tools/query' },
                  { key: 'other', title: 'Other Tool', href: '/tools/other' },
                ],
              },
            ],
          },
        ]}
      />
    );

    const toggle = screen.getByRole('button', { name: 'Tools' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Ad-hoc Query' })).toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Ad-hoc Query' })).not.toBeInTheDocument();
  });
});
