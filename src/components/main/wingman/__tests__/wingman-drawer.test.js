import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import {
  installMatchMedia,
  interpretHttpError,
  WINGMAN_QUESTION,
  wingmanCatalog,
  wingmanInterpretResult,
  wingmanMixedRows,
  wingmanStructuredResults,
} from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { formatInterpretError } from '@/lib/home-search-interpret';
import { WingmanButton } from '@/components/main/wingman/wingman-button';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';
import { WingmanDrawer } from '@/components/main/wingman/wingman-drawer';

const mockPush = jest.fn();
const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  usePathname: () => '/flights/details',
  useSearchParams: () => ({ get: () => null }),
}));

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

function renderAssistant() {
  return render(
    <WingmanProvider>
      <button type="button">Outside control</button>
      <WingmanButton />
      <WingmanDrawer />
    </WingmanProvider>
  );
}

function politeLiveRegions() {
  return screen.queryAllByRole('status').filter((node) => node.getAttribute('aria-live') === 'polite');
}

describe('Wingman drawer accessibility', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    mockPush.mockClear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    api.getSearchCatalog.mockReset();
    api.postInterpretSearch.mockReset();
    api.postStructuredSearch.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    api.postInterpretSearch.mockResolvedValue(wingmanInterpretResult());
    api.postStructuredSearch.mockResolvedValue(wingmanStructuredResults({ rows: wingmanMixedRows() }));
  });

  describe('desktop', () => {
    beforeEach(() => {
      installMatchMedia({ mobile: false });
    });

    test('opens a non-modal complementary panel, focuses the input, and is not a dialog', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));

      const panel = await screen.findByRole('complementary', { name: 'Wingman assistant' });
      expect(panel).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Ask Wingman a question' })).toHaveFocus();
    });

    test('does not trap focus inside the desktop panel', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      await screen.findByRole('complementary', { name: 'Wingman assistant' });

      const outside = screen.getByRole('button', { name: 'Outside control' });
      outside.focus();
      expect(outside).toHaveFocus();
    });

    test('Escape closes the panel when focus is inside and returns focus to the header button', async () => {
      renderAssistant();
      const button = await screen.findByRole('button', { name: 'Wingman' });
      await user.click(button);
      const input = await screen.findByRole('textbox', { name: 'Ask Wingman a question' });
      expect(input).toHaveFocus();

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('complementary', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      });
      expect(button).toHaveFocus();
      expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    test('announces a finished answer once in a single polite live region and does not announce the user question', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
        target: { value: WINGMAN_QUESTION },
      });
      await user.click(screen.getByRole('button', { name: 'Send' }));

      expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();
      const liveDuringAsk = politeLiveRegions();
      expect(liveDuringAsk).toHaveLength(1);
      expect(liveDuringAsk[0]).not.toHaveTextContent(WINGMAN_QUESTION);

      expect(await screen.findByText(wingmanInterpretResult().explanation)).toBeInTheDocument();
      const liveAfter = politeLiveRegions();
      expect(liveAfter).toHaveLength(1);
      expect(liveAfter[0]).toHaveTextContent(wingmanInterpretResult().explanation);
      expect(liveAfter[0]).toHaveTextContent(/2/);
    });

    test('announces interpret errors in the polite live region', async () => {
      const error = interpretHttpError(503, 'Backend 503 details');
      api.postInterpretSearch.mockRejectedValueOnce(error);

      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
        target: { value: WINGMAN_QUESTION },
      });
      await user.click(screen.getByRole('button', { name: 'Send' }));

      const live = await waitFor(() => {
        const regions = politeLiveRegions();
        expect(regions).toHaveLength(1);
        expect(regions[0]).toHaveTextContent(formatInterpretError(error).message);
        return regions[0];
      });
      expect(live).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('mobile', () => {
    beforeEach(() => {
      installMatchMedia({ mobile: true });
    });

    test('opens a modal dialog named Wingman assistant', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));

      const dialog = await screen.findByRole('dialog', { name: 'Wingman assistant' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(screen.queryByRole('complementary', { name: 'Wingman assistant' })).not.toBeInTheDocument();
    });

    test('Escape closes the sheet and returns focus to the header button', async () => {
      renderAssistant();
      const button = await screen.findByRole('button', { name: 'Wingman' });
      await user.click(button);
      await screen.findByRole('dialog', { name: 'Wingman assistant' });

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      });
      expect(button).toHaveFocus();
    });

    test('closes the sheet after View all in Search', async () => {
      api.postStructuredSearch.mockResolvedValueOnce(
        wingmanStructuredResults({ rows: wingmanMixedRows(), bookmark: 'bookmark-page-2' })
      );

      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
        target: { value: WINGMAN_QUESTION },
      });
      await user.click(screen.getByRole('button', { name: 'Send' }));

      await user.click(await screen.findByRole('link', { name: 'View all in Search' }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      });
    });

    test('closes the sheet when a result card is opened', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
        target: { value: WINGMAN_QUESTION },
      });
      await user.click(screen.getByRole('button', { name: 'Send' }));

      const card = await screen.findByRole('link', { name: /Casey Quinn/ });
      await user.click(card);

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      });
    });
  });
});
