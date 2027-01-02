import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { findViewAll } from '@/test/find-view-all';
import { DESKTOP_VIEWPORT_WIDTH, MOBILE_VIEWPORT_WIDTH, mockViewport } from '@/test/mock-viewport';
import {
  interpretHttpError,
  WINGMAN_EMPTY_ANNOUNCER,
  WINGMAN_EMPTY_VISIBLE,
  WINGMAN_QUESTION,
  WINGMAN_WELCOME_EXAMPLES,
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
const mockOutsideClick = jest.fn();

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
      <button type="button" onClick={mockOutsideClick}>
        Outside control
      </button>
      <WingmanButton />
      <WingmanDrawer />
    </WingmanProvider>
  );
}

function expectBetaInDrawerHeader(container) {
  const beta = within(container).getByText('Beta');
  const clear = within(container).getByRole('button', { name: 'Clear conversation' });
  const input = within(container).getByRole('textbox', { name: 'Ask Wingman a question' });
  let header = beta.parentElement;
  while (header && !header.contains(clear)) {
    header = header.parentElement;
  }
  expect(header).toBeInTheDocument();
  expect(header).toContainElement(beta);
  expect(header).toContainElement(clear);
  expect(header).not.toContainElement(input);
}

function liveRegions() {
  const statuses = screen.queryAllByRole('status');
  const polite = screen.queryAllByRole((_, element) => element.getAttribute('aria-live') === 'polite');
  return [...new Set([...statuses, ...polite])];
}

function interactiveControls(container) {
  return [
    ...within(container).queryAllByRole('button'),
    ...within(container).queryAllByRole('link'),
    ...within(container).queryAllByRole('textbox'),
  ];
}

function expectFocusInside(container) {
  expect(interactiveControls(container).some((control) => control.matches(':focus'))).toBe(true);
}

async function openWithKeyboard(user) {
  const button = await screen.findByRole('button', { name: 'Wingman' });
  for (let step = 0; step < 20; step += 1) {
    if (button.matches(':focus')) {
      break;
    }
    await user.tab();
  }
  expect(button).toHaveFocus();
  await user.keyboard('{Enter}');
  return button;
}

describe('Wingman drawer accessibility', () => {
  let user;
  let restoreViewport;

  beforeEach(() => {
    user = userEvent.setup();
    mockPush.mockClear();
    mockOutsideClick.mockClear();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    localStorage.clear();
    api.getSearchCatalog.mockReset();
    api.postInterpretSearch.mockReset();
    api.postStructuredSearch.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    api.postInterpretSearch.mockResolvedValue(wingmanInterpretResult());
    api.postStructuredSearch.mockResolvedValue(wingmanStructuredResults({ rows: wingmanMixedRows() }));
  });

  afterEach(() => {
    restoreViewport?.();
  });

  describe('desktop', () => {
    beforeEach(() => {
      restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
    });

    test('opens a non-modal complementary panel, focuses the input, and is not a dialog', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));

      const panel = await screen.findByRole('complementary', { name: 'Wingman assistant' });
      expect(panel).not.toHaveAttribute('aria-modal', 'true');
      expect(screen.queryByRole('dialog', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Ask Wingman a question' })).toHaveFocus();
      expectBetaInDrawerHeader(panel);
    });

    test('still focuses the question input when Wingman opens on desktop', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));

      await screen.findByRole('complementary', { name: 'Wingman assistant' });
      expect(screen.getByRole('textbox', { name: 'Ask Wingman a question' })).toHaveFocus();
    });

    test('does not trap focus and leaves the outside control clickable', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      const panel = await screen.findByRole('complementary', { name: 'Wingman assistant' });

      const outside = screen.getByRole('button', { name: 'Outside control' });
      expect(outside).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Outside control', hidden: true })).toBe(outside);
      await user.click(outside);
      expect(mockOutsideClick).toHaveBeenCalledTimes(1);

      const focusable = interactiveControls(panel);
      expect(focusable.length).toBeGreaterThan(0);
      focusable[focusable.length - 1].focus();
      await user.tab();
      expect(focusable.some((control) => control.matches(':focus'))).toBe(false);

      focusable[0].focus();
      await user.tab({ shift: true });
      expect(focusable.some((control) => control.matches(':focus'))).toBe(false);
    });

    test('opens from the keyboard, closes with Close, and returns focus to the header button', async () => {
      renderAssistant();
      const button = await openWithKeyboard(user);
      await screen.findByRole('complementary', { name: 'Wingman assistant' });

      await user.click(screen.getByRole('button', { name: /^close( wingman)?$/i }));

      await waitFor(() => {
        expect(screen.queryByRole('complementary', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      });
      expect(button).toHaveFocus();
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

    test('announces a finished answer once and does not announce the user question or errors', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
        target: { value: WINGMAN_QUESTION },
      });
      await user.click(screen.getByRole('button', { name: 'Send' }));

      const conversation = screen.getByRole('complementary', { name: 'Wingman assistant' });
      expect(within(conversation).getByText(WINGMAN_QUESTION)).toBeInTheDocument();
      const announcer = () => screen.getByTestId('wingman-announcer');
      expect(announcer()).toHaveAttribute('role', 'status');
      expect(announcer()).toHaveAttribute('aria-live', 'polite');
      expect(announcer()).not.toHaveTextContent(WINGMAN_QUESTION);

      const explanation = wingmanInterpretResult().explanation;
      await waitFor(() => {
        expect(announcer()).toHaveTextContent(explanation);
      });
      expect(screen.getAllByTestId('wingman-announcer')).toHaveLength(1);
      expect(within(conversation).getAllByText(explanation)).toHaveLength(2);

      const visibleExplanation = within(conversation)
        .getAllByText(explanation)
        .filter((node) => !announcer().contains(node));
      expect(visibleExplanation).toHaveLength(1);
      expect(visibleExplanation[0]).toBeVisible();
      expect(
        visibleExplanation[0].closest(
          '[aria-live]:not([aria-live="off"]), [role="alert"], [role="log"], [role="status"]'
        )
      ).toBeNull();
    });

    test('announces No matching records for an empty result and keeps the visible copy out of the live region', async () => {
      api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows: [] }));

      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
        target: { value: WINGMAN_QUESTION },
      });
      await user.click(screen.getByRole('button', { name: 'Send' }));

      const conversation = await screen.findByRole('complementary', { name: 'Wingman assistant' });
      const announcer = () => screen.getByTestId('wingman-announcer');
      await waitFor(() => expect(announcer()).toHaveTextContent(WINGMAN_EMPTY_ANNOUNCER));
      expect(announcer().textContent.trim()).toBe(WINGMAN_EMPTY_ANNOUNCER);
      expect(announcer()).not.toHaveTextContent('Try rewording');
      expect(screen.getAllByTestId('wingman-announcer')).toHaveLength(1);
      expect(announcer()).toHaveAttribute('role', 'status');
      expect(announcer()).toHaveAttribute('aria-live', 'polite');

      const visible = within(conversation)
        .getAllByText(WINGMAN_EMPTY_VISIBLE)
        .filter((node) => !announcer().contains(node));
      expect(visible).toHaveLength(1);
      expect(visible[0]).toBeVisible();
      expect(
        visible[0].closest('[aria-live]:not([aria-live="off"]), [role="alert"], [role="log"], [role="status"]')
      ).toBeNull();
    });

    test('renders interpret errors as an alert and does not put them in the polite live region', async () => {
      const error = interpretHttpError(503, 'Backend 503 details');
      api.postInterpretSearch.mockRejectedValueOnce(error);

      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
        target: { value: WINGMAN_QUESTION },
      });
      await user.click(screen.getByRole('button', { name: 'Send' }));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(formatInterpretError(error).message);
      expect(liveRegions().every((node) => !node.textContent.includes(formatInterpretError(error).message))).toBe(true);
    });
  });

  describe('mobile', () => {
    beforeEach(() => {
      restoreViewport = mockViewport(MOBILE_VIEWPORT_WIDTH);
    });

    test('opens a modal dialog named Wingman assistant and keeps Tab inside it', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));

      const dialog = await screen.findByRole('dialog', { name: 'Wingman assistant' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(screen.queryByRole('complementary', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      expectBetaInDrawerHeader(dialog);
      expect(dialog).toHaveAccessibleName('Wingman assistant');
      expect(dialog).toHaveFocus();
      expect(within(dialog).getByRole('textbox', { name: 'Ask Wingman a question' })).not.toHaveFocus();

      for (let step = 0; step < 8; step += 1) {
        await user.tab();
        expectFocusInside(dialog);
      }

      const controls = interactiveControls(dialog).filter((control) => !control.disabled);
      controls[0].focus();
      await user.tab({ shift: true });
      expect(controls[controls.length - 1]).toHaveFocus();
    });

    test('opens the mobile sheet without focusing the input and shows the welcome chips', async () => {
      renderAssistant();
      await user.click(await screen.findByRole('button', { name: 'Wingman' }));

      const dialog = await screen.findByRole('dialog', { name: 'Wingman assistant' });
      const input = within(dialog).getByRole('textbox', { name: 'Ask Wingman a question' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAccessibleName('Wingman assistant');
      expect(dialog).toHaveFocus();
      expect(input).not.toHaveFocus();
      for (const example of WINGMAN_WELCOME_EXAMPLES) {
        expect(within(dialog).getByRole('button', { name: example })).toBeVisible();
      }

      for (let step = 0; step < 8; step += 1) {
        await user.tab();
        expect(dialog.contains(document.activeElement)).toBe(true);
      }
    });

    test('opens from the keyboard, closes with Close, and returns focus to the header button', async () => {
      renderAssistant();
      const button = await openWithKeyboard(user);
      await screen.findByRole('dialog', { name: 'Wingman assistant' });

      await user.click(screen.getByRole('button', { name: /^close( wingman)?$/i }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Wingman assistant' })).not.toBeInTheDocument();
      });
      expect(button).toHaveFocus();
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

      const viewAll = await findViewAll('View all in Search');
      await user.click(viewAll);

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
