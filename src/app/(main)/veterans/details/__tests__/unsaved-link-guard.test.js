/**
 * Veteran details already mounts useUnsavedChanges. The same document
 * click guard must cover a side-nav link while that form is dirty.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { SideNav } from '@/components/main/layout/vertical/side-nav';
import { SettingsContext } from '@/contexts/settings';
import { api } from '@/lib/api';
import { applyDefaultSettings } from '@/lib/settings/apply-default-settings';
import { resetApiVersionCache } from '@/lib/api-version';

import Page from '../page';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'vet-1' : null),
  }),
  usePathname: () => '/veterans/details',
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

jest.mock('@/components/core/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getVeteran: jest.fn(),
    getPublicApiVersion: jest.fn(),
  },
}));

jest.mock('@/components/main/veteran/veteran-edit-form', () => ({
  VeteranEditForm: ({ onNavigationReady }) => {
    React.useEffect(() => {
      onNavigationReady({ isDirty: true });
    }, [onNavigationReady]);
    return <div>Veteran form</div>;
  },
}));

jest.setTimeout(15000);

describe('Veteran details link guard (issue #306)', () => {
  beforeEach(() => {
    resetApiVersionCache();
    mockPush.mockReset();
    api.getPublicApiVersion.mockResolvedValue('2.1.0');
    api.getVeteran.mockResolvedValue({ _id: 'vet-1', _rev: '1-rev', type: 'Veteran' });
  });

  test('opens the unsaved changes dialog when a side nav link is clicked while the veteran form is dirty', async () => {
    const user = userEvent.setup();
    render(
      <SettingsContext.Provider
        value={{ settings: applyDefaultSettings({}), setSettings: () => {} }}
      >
        <SideNav
          items={[
            {
              key: 'general',
              items: [{ key: 'search', title: 'Search', href: '/search' }],
            },
          ]}
        />
        <Page />
      </SettingsContext.Provider>
    );

    expect(await screen.findByText('Veteran form')).toBeInTheDocument();

    const search = screen.getByRole('link', { name: 'Search', hidden: true });
    search.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));

    expect(await screen.findByRole('dialog', { name: /unsaved changes/i })).toBeInTheDocument();
    expect(screen.getByText(/unsaved changes to this veteran/i)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Discard Changes' }));
    expect(mockPush).toHaveBeenCalledWith('/search');
  });
});
