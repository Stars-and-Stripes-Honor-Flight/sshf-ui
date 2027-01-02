import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { catalogFixture } from '@/test/home-search-fixtures';
import { DESKTOP_VIEWPORT_WIDTH, MOBILE_VIEWPORT_WIDTH, mockViewport } from '@/test/mock-viewport';
import { deferred, interpretHttpError, wingmanCatalog } from '@/test/wingman-fixtures';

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

async function flushCatalog() {
  await act(async () => {
    await Promise.resolve();
  });
}

describe('WingmanButton', () => {
  let user;
  let restoreViewport;

  beforeEach(() => {
    user = userEvent.setup();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
  });

  afterEach(() => {
    restoreViewport?.();
  });

  test('renders only when catalog interpret is true and the user has records read', async () => {
    const pending = deferred();
    api.getSearchCatalog.mockReturnValueOnce(pending.promise);
    renderButton();

    pending.resolve(wingmanCatalog());
    await flushCatalog();

    expect(await screen.findByRole('button', { name: 'Wingman' })).toBeInTheDocument();
    expect(mockCan).toHaveBeenCalledWith(PERMISSIONS.RECORDS_READ);
  });

  test('hides the button when features.interpret is false', async () => {
    const pending = deferred();
    api.getSearchCatalog.mockReturnValueOnce(pending.promise);
    renderButton();

    pending.resolve(catalogFixture({ features: { interpret: false } }));
    await flushCatalog();

    expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
  });

  test('hides the button when the catalog request fails', async () => {
    api.getSearchCatalog.mockRejectedValueOnce(new Error('Catalog unavailable'));
    renderButton();
    await flushCatalog();

    expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
  });

  test('hides the button when the catalog returns 403', async () => {
    api.getSearchCatalog.mockRejectedValueOnce(interpretHttpError(403, 'Forbidden'));
    renderButton();
    await flushCatalog();

    expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
  });

  test('hides the button when records read permission is missing', async () => {
    mockCan.mockReturnValue(false);
    renderButton();
    await flushCatalog();

    expect(mockCan).toHaveBeenCalledWith(PERMISSIONS.RECORDS_READ);
    expect(screen.queryByRole('button', { name: 'Wingman' })).not.toBeInTheDocument();
  });

  test('exposes expanded state, aria-controls, and a decorative icon on desktop', async () => {
    renderButton({ withDrawer: true });

    const button = await screen.findByRole('button', { name: 'Wingman' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls');
    expect(button).toHaveTextContent('Wingman');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(button.innerHTML).toMatch(/<(img|svg)\b/i);

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  test('keeps the accessible name on mobile and uses dialog popup semantics', async () => {
    restoreViewport();
    restoreViewport = mockViewport(MOBILE_VIEWPORT_WIDTH);
    renderButton();

    const button = await screen.findByRole('button', { name: 'Wingman' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  });
});
