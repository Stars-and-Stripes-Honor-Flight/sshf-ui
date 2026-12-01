import fs from 'node:fs';
import path from 'node:path';

import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { paths } from '@/paths';

import { layoutConfig } from '../config';
import { MobileNav } from '../mobile-nav';
import { getVisibleNavItems } from '../nav-access';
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

function allowAll() {
  return true;
}

function visibleItems() {
  return getVisibleNavItems(layoutConfig.navItems, allowAll);
}

function waitlistGroup({ href } = {}) {
  return [
    {
      key: 'waitlist',
      title: 'Waitlist',
      icon: 'users',
      items: [
        {
          key: 'waitlist:list',
          title: 'Waitlist',
          ...(href ? { href } : {}),
        },
      ],
    },
  ];
}

function layoutSources() {
  const root = path.resolve(__dirname, '..');
  const files = [];
  const visit = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === '__tests__') continue;
        visit(full);
      } else if (entry.name.endsWith('.js')) {
        files.push(full);
      }
    }
  };
  visit(root);
  return files.map((file) => ({ file, source: fs.readFileSync(file, 'utf8') }));
}

describe('single-leaf nav hoisting', () => {
  test('shows the real Waitlist group as one link in the side nav and the phone menu', () => {
    const items = visibleItems();

    const { unmount } = render(<SideNav items={items} />);
    const sideLinks = screen.getAllByRole('link', { name: 'Waitlist' });
    expect(sideLinks).toHaveLength(1);
    expect(sideLinks[0]).toHaveAttribute('href', paths.main.waitlist.list);
    expect(screen.getAllByText('Waitlist')).toHaveLength(1);
    unmount();

    render(<MobileNav items={items} open onClose={() => {}} />);
    const mobileLinks = screen.getAllByRole('link', { name: 'Waitlist' });
    expect(mobileLinks).toHaveLength(1);
    expect(mobileLinks[0]).toHaveAttribute('href', paths.main.waitlist.list);
    expect(screen.getAllByText('Waitlist')).toHaveLength(1);
  });

  test.each([
    ['SideNav', SideNav],
    ['MobileNav', MobileNav],
  ])('%s keeps a same-title group heading when the only child has no href', (_name, Nav) => {
    const props = Nav === MobileNav ? { open: true, onClose: () => {} } : {};
    render(<Nav items={waitlistGroup()} {...props} />);

    expect(screen.queryByRole('link', { name: 'Waitlist' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Waitlist')).toHaveLength(2);
  });

  test('side nav and mobile nav share one hoistSingleLeafGroup helper', () => {
    const sources = layoutSources();
    const owners = sources.filter(({ source }) => source.includes('function hoistSingleLeafGroup'));

    expect(owners.map(({ file }) => path.basename(file))).toEqual(['hoist-single-leaf.js']);

    const side = fs.readFileSync(path.join(__dirname, '../vertical/side-nav.js'), 'utf8');
    const mobile = fs.readFileSync(path.join(__dirname, '../mobile-nav.js'), 'utf8');
    const importedBy = (source) =>
      source.match(/import\s*\{[^}]*\bhoistSingleLeafGroup\b[^}]*\}\s*from\s*['"]([^'"]+)['"]/);

    expect(importedBy(side)?.[1]).toBe(importedBy(mobile)?.[1]);
    expect(importedBy(side)?.[1]).toMatch(/hoist-single-leaf/);
  });
});
