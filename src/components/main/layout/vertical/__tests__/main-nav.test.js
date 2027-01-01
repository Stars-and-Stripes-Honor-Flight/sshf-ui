import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { MainNav } from '../main-nav';
import { EnvironmentWarningBanner } from '@/components/main/shared/environment-warning-banner';

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: { avatar: null } }),
}));

jest.mock('@/components/main/layout/mobile-nav', () => ({
  MobileNav: () => null,
}));

jest.mock('@/components/main/layout/user-popover/user-popover', () => ({
  UserPopover: () => null,
}));

describe('MainNav environment banner', () => {
  const originalEnvironment = process.env.NEXT_PUBLIC_ENVIRONMENT;

  afterEach(() => {
    if (originalEnvironment === undefined) {
      delete process.env.NEXT_PUBLIC_ENVIRONMENT;
    } else {
      process.env.NEXT_PUBLIC_ENVIRONMENT = originalEnvironment;
    }
  });

  test('shows the environment name in the banner for non-production environments', async () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'Development';

    render(<MainNav items={[]} />);

    expect(await screen.findByText(/DEVELOPMENT ENVIRONMENT/)).toBeInTheDocument();
  });

  test('hides the banner in the Production environment', async () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'Production';

    render(<MainNav items={[]} />);

    await waitFor(() => {
      expect(screen.queryByText(/ENVIRONMENT/)).not.toBeInTheDocument();
    });
  });

  test('exposes the main navigation header in every environment', async () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'Production';

    render(<MainNav items={[]} />);

    expect(await screen.findByTestId('main-nav-header')).toBeInTheDocument();
  });
});

describe('MainNav account avatar (#324)', () => {
  test('renders the account avatar without an online status badge', async () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'Production';

    render(<MainNav items={[]} />);

    const accountMenu = await screen.findByRole('button', { name: 'Account menu' });
    expect(accountMenu.querySelector('.MuiAvatar-root')).toBeInTheDocument();
    expect(accountMenu.querySelector('.MuiBadge-root')).not.toBeInTheDocument();
    expect(accountMenu.querySelector('.MuiBadge-dot')).not.toBeInTheDocument();
  });
});

describe('environment warning banner reduced motion (#324)', () => {
  test('honors prefers-reduced-motion with a global stylesheet rule', () => {
    const { readFileSync } = require('node:fs');
    const path = require('node:path');
    const css = readFileSync(path.join(process.cwd(), 'src/styles/global.css'), 'utf8');

    expect(css).toMatch(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
    expect(css).toMatch(/animation(?:-duration)?:\s*(?:none|0\.01ms)/);
  });

  test('still shows the environment banner label', () => {
    render(<EnvironmentWarningBanner label="DEVELOPMENT ENVIRONMENT" />);

    expect(screen.getByTestId('environment-warning-banner')).toHaveTextContent('DEVELOPMENT ENVIRONMENT');
  });
});
