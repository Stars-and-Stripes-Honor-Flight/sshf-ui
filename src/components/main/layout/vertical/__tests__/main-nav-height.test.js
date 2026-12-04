import React from 'react';
import { render } from '@testing-library/react';

import { VerticalLayout } from '../vertical-layout';

jest.mock('next/navigation', () => ({
  usePathname: () => '/flights',
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/hooks/use-settings', () => ({
  useSettings: () => ({ settings: { navColor: 'blend_in' } }),
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({ can: () => true, hasAccess: true, permissions: [] }),
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ user: null }),
}));

jest.mock('@/components/main/layout/mobile-nav', () => ({
  MobileNav: () => null,
}));

jest.mock('@/components/main/layout/user-popover/user-popover', () => ({
  UserPopover: () => null,
}));

describe('Main nav height variable', () => {
  test('sets --MainNav-height to the real 61px header on body', () => {
    render(
      <VerticalLayout>
        <div>Page</div>
      </VerticalLayout>
    );

    let css = '';
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules) {
          css += `${rule.cssText}\n`;
        }
      } catch {
        // Ignore sheets we cannot read.
      }
    }
    const index = css.indexOf('--MainNav-height');
    expect(css.slice(index, index + 32).replace(/\s/g, '')).toContain('--MainNav-height:61px');
  });
});
