import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { catalogFixture } from '@/test/home-search-fixtures';
import { installMatchMedia, wingmanCatalog } from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { WingmanButton } from '@/components/main/wingman/wingman-button';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';
import { WingmanDrawer } from '@/components/main/wingman/wingman-drawer';

const mockCan = jest.fn();

jest.mock('@/lib/api', () => ({
  api: {
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: mockCan,
    permissions: [],
    hasAccess: true,
  }),
}));

function renderButton({ withDrawer = false } = {}) {
  return render(
    <WingmanProvider>
      <WingmanButton />
      {withDrawer ? <WingmanDrawer /> : null}
    </WingmanProvider>
  );
}

describe('WingmanButton', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    installMatchMedia({ mobile: false });
  });

  test('renders only when catalog interpret is true and the user has records read', async () => {
    renderButton();

    expect(await screen.findByRole('button', { name: 'Wingman' })).toBeInTheDocument();
  });

  test('hides the button when features.interpret is false', async () => {
    api.getSearchCatalog.mockResolvedValue(catalogFixture({ features: { interpret: false } }));
    renderButton();

    await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
  });

  test('hides the button when the catalog request fails', async () => {
    api.getSearchCatalog.mockRejectedValueOnce(new Error('Catalog unavailable'));
    renderButton();

    await waitFor(() => expect(api.getSearchCatalog).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
  });

  test('hides the button when records read permission is missing', async () => {
    mockCan.mockReturnValue(false);
    renderButton();

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
    });
  });

  test('exposes dialog popup semantics and a decorative eagle image', async () => {
    renderButton({ withDrawer: true });

    const button = await screen.findByRole('button', { name: 'Wingman' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveTextContent('Wingman');

    const image = screen.getByRole('presentation');
    expect(image).toHaveAttribute('alt', '');

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  test('keeps the accessible name on mobile while hiding the visible Wingman label', async () => {
    installMatchMedia({ mobile: true });
    renderButton();

    const button = await screen.findByRole('button', { name: 'Wingman' });
    expect(button).not.toHaveTextContent('Wingman');
  });
});
