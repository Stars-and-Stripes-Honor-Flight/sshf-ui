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

    const bodyValues = [];
    const visit = (rules) => {
      for (const rule of rules) {
        if ((rule.type === 4 || rule.type === 12 || rule.type === 99) && rule.cssRules) {
          visit(rule.cssRules);
          continue;
        }
        if (!rule.style || !rule.selectorText) {
          continue;
        }
        const selectsBody = rule.selectorText.split(',').some((part) => part.trim() === 'body');
        if (!selectsBody) {
          continue;
        }
        const value = rule.style.getPropertyValue('--MainNav-height').trim();
        if (value) {
          bodyValues.push(value);
        }
      }
    };

    for (const sheet of document.styleSheets) {
      try {
        visit(sheet.cssRules);
      } catch {
        // Ignore sheets we cannot read.
      }
    }

    if (bodyValues.length === 0) {
      throw new Error('Missing --MainNav-height on a body style rule');
    }
    expect(bodyValues).toContain('61px');
  });
});
