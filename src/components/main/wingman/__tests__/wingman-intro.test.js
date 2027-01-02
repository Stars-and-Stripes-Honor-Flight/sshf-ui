import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { findVisibleText } from '@/test/find-visible-text';
import { DESKTOP_VIEWPORT_WIDTH, MOBILE_VIEWPORT_WIDTH, mockViewport } from '@/test/mock-viewport';
import { expectGreetingIsNotLive, follows, observeAnnouncerMutations } from '@/test/wingman-visible-copy';
import {
  WINGMAN_CHIP_SECTION,
  WINGMAN_CLEAR_CONVERSATION,
  WINGMAN_EXAMPLES,
  WINGMAN_INTRO_BODY,
  WINGMAN_INTRO_DISMISS,
  WINGMAN_INTRO_STORAGE_KEY,
  WINGMAN_INTRO_TITLE,
  WINGMAN_QUESTION,
  WINGMAN_WELCOME,
  WINGMAN_WELCOME_EXAMPLES,
  wingmanChipsAfterQuestion,
  wingmanCatalog,
  wingmanInterpretResult,
  wingmanMixedRows,
  wingmanStructuredResults,
} from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { WingmanButton } from '@/components/main/wingman/wingman-button';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';
import { WingmanDrawer } from '@/components/main/wingman/wingman-drawer';

const mockCan = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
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
      <WingmanButton />
      <WingmanDrawer />
    </WingmanProvider>
  );
}

async function openAssistant(user) {
  await user.click(await screen.findByRole('button', { name: 'Wingman' }));
  return screen.findByRole('complementary', { name: 'Wingman assistant' });
}

function greeting() {
  return screen.getByTestId('wingman-greeting');
}

function conversationList() {
  const item = greeting();
  expect(item.tagName).toBe('LI');
  expect(['UL', 'OL']).toContain(item.parentElement?.tagName);
  return item.parentElement;
}

function turnItems() {
  return [...conversationList().children].filter((node) => node !== greeting());
}

function expectAnnouncerIdle() {
  expect(screen.getByTestId('wingman-announcer').textContent.trim()).toBe('');
}

function expectWelcomeChipsUnderGreeting() {
  const bubble = greeting();
  expect(screen.queryByText(WINGMAN_CHIP_SECTION)).not.toBeInTheDocument();
  const chips = screen
    .getAllByRole('button')
    .filter((button) => WINGMAN_EXAMPLES.some((example) => button.textContent.includes(example)));
  expect(chips).toHaveLength(2);
  for (const example of WINGMAN_WELCOME_EXAMPLES) {
    const chip = screen.getByRole('button', { name: example });
    expect(bubble.contains(chip)).toBe(false);
    expect(conversationList().contains(chip)).toBe(false);
    expect(follows(bubble, chip)).toBe(true);
    expect(follows(chip, screen.getByRole('textbox', { name: 'Ask Wingman a question' }))).toBe(true);
  }
  for (const example of WINGMAN_EXAMPLES.filter((label) => !WINGMAN_WELCOME_EXAMPLES.includes(label))) {
    expect(screen.queryByRole('button', { name: example })).not.toBeInTheDocument();
  }
}

describe('Wingman greeting bubble', () => {
  let user;
  let restoreViewport;

  beforeEach(() => {
    user = userEvent.setup();
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    localStorage.clear();
    api.getSearchCatalog.mockReset();
    api.postInterpretSearch.mockReset();
    api.postStructuredSearch.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    api.postInterpretSearch.mockResolvedValue(wingmanInterpretResult());
    api.postStructuredSearch.mockResolvedValue(wingmanStructuredResults({ rows: wingmanMixedRows() }));
    restoreViewport = mockViewport(DESKTOP_VIEWPORT_WIDTH);
  });

  afterEach(() => {
    restoreViewport?.();
    jest.restoreAllMocks();
  });

  test('renders the greeting as the first conversation item with the intro and eagle avatar', async () => {
    renderAssistant();
    const panel = await openAssistant(user);

    const bubble = greeting();
    expect(conversationList().firstElementChild).toBe(bubble);
    const avatar = bubble.querySelector('img');
    if (avatar) {
      expect(avatar).toHaveAttribute('alt', '');
    }

    const title = within(bubble).getByText(WINGMAN_INTRO_TITLE);
    const body = within(bubble).getByText(WINGMAN_INTRO_BODY);
    const gotIt = within(bubble).getByRole('button', { name: WINGMAN_INTRO_DISMISS });

    expect(follows(title, body)).toBe(true);
    expect(follows(body, gotIt)).toBe(true);
    expect(gotIt).toHaveClass('MuiButton-outlined');
    expect(within(bubble).queryByRole('separator')).not.toBeInTheDocument();
    expect(within(bubble).queryByText(WINGMAN_WELCOME)).not.toBeInTheDocument();
    expect(screen.queryByText('Wingman is new')).not.toBeInTheDocument();
    expect(screen.queryByText("I'm Wingman.")).not.toBeInTheDocument();
    expect(screen.queryByText(/I help find veterans/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tell Wingman who you're looking for/)).not.toBeInTheDocument();
    const describedBy = (gotIt.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    expect(describedBy.length).toBeGreaterThan(0);
    expect(
      describedBy.every((id) => {
        const target = document.getElementById(id);
        return Boolean(target && (target === title || title.contains(target) || target === body || body.contains(target)));
      })
    ).toBe(true);
    expect(screen.queryByRole('button', { name: 'Dismiss Wingman intro' })).not.toBeInTheDocument();

    expectWelcomeChipsUnderGreeting();
    expect(screen.getByRole('textbox', { name: 'Ask Wingman a question' })).toHaveFocus();
    expect(bubble).not.toHaveFocus();
    expectGreetingIsNotLive(bubble, panel);
    expect(screen.getAllByTestId('wingman-announcer')).toHaveLength(1);
    expectAnnouncerIdle();
  });

  test('keeps the greeting first after questions and does not count it as a turn', async () => {
    renderAssistant();
    await openAssistant(user);

    fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
      target: { value: WINGMAN_QUESTION },
    });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText(WINGMAN_QUESTION);

    expect(conversationList().firstElementChild).toBe(greeting());
    expect(turnItems()).toHaveLength(1);

    fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
      target: { value: 'guardians from Sample City on F23' },
    });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText('guardians from Sample City on F23');

    expect(conversationList().firstElementChild).toBe(greeting());
    expect(turnItems()).toHaveLength(2);
    expect(within(greeting()).getByText(WINGMAN_INTRO_TITLE)).toBeVisible();
  });

  test('shows chips only under the latest turn after a question', async () => {
    renderAssistant();
    await openAssistant(user);

    api.postInterpretSearch
      .mockResolvedValueOnce(wingmanInterpretResult({ explanation: 'First sample search explanation.' }))
      .mockResolvedValueOnce(wingmanInterpretResult({ explanation: 'Second sample search explanation.' }));

    fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
      target: { value: WINGMAN_EXAMPLES[1] },
    });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await findVisibleText('First sample search explanation.');

    fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
      target: { value: WINGMAN_QUESTION },
    });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await findVisibleText('Second sample search explanation.');

    const bubble = greeting();
    const list = conversationList();
    const turns = turnItems();
    const firstTurn = turns[0];
    const latestTurn = turns.at(-1);
    expect(turns).toHaveLength(2);
    expect(screen.getByText(WINGMAN_CHIP_SECTION)).toBeVisible();
    expect(screen.queryByRole('button', { name: WINGMAN_QUESTION })).not.toBeInTheDocument();
    const expectedChips = wingmanChipsAfterQuestion(WINGMAN_QUESTION);
    const chips = screen
      .getAllByRole('button')
      .filter((button) => WINGMAN_EXAMPLES.some((example) => button.textContent.includes(example)));
    expect(chips).toHaveLength(2);
    for (const example of expectedChips) {
      const chip = screen.getByRole('button', { name: example });
      expect(bubble.contains(chip)).toBe(false);
      expect(firstTurn.contains(chip)).toBe(false);
      expect(latestTurn.contains(chip) || follows(latestTurn, chip) || follows(list, chip)).toBe(true);
      expect(conversationList().contains(chip)).toBe(false);
      expect(follows(chip, screen.getByRole('textbox', { name: 'Ask Wingman a question' }))).toBe(true);
    }
    for (const example of WINGMAN_EXAMPLES.filter((label) => !expectedChips.includes(label))) {
      expect(screen.queryByRole('button', { name: example })).not.toBeInTheDocument();
    }
  });

  test('clicking a second example chip keeps two turns and shows the first question once', async () => {
    renderAssistant();
    await openAssistant(user);

    api.postInterpretSearch
      .mockResolvedValueOnce(wingmanInterpretResult({ explanation: 'First chip search explanation.' }))
      .mockResolvedValueOnce(wingmanInterpretResult({ explanation: 'Second chip search explanation.' }));

    await user.click(screen.getByRole('button', { name: WINGMAN_EXAMPLES[0] }));
    await findVisibleText('First chip search explanation.');

    expect(screen.getByText(WINGMAN_CHIP_SECTION)).toBeVisible();
    await user.click(screen.getByRole('button', { name: WINGMAN_EXAMPLES[1] }));
    await findVisibleText('Second chip search explanation.');

    expect(turnItems()).toHaveLength(2);
    expect(within(conversationList()).getAllByText(WINGMAN_EXAMPLES[0])).toHaveLength(1);
    expect(within(turnItems()[0]).getByText(WINGMAN_EXAMPLES[0])).toBeVisible();
    expect(within(turnItems()[1]).getByText(WINGMAN_EXAMPLES[1])).toBeVisible();
    expect(api.postInterpretSearch).toHaveBeenCalledTimes(2);
  });

  test('Got it removes only the intro, stores the flag, focuses the input, and stays dismissed after remount', async () => {
    const view = renderAssistant();
    await openAssistant(user);

    await user.click(screen.getByRole('button', { name: WINGMAN_INTRO_DISMISS }));

    expect(screen.queryByText(WINGMAN_INTRO_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByText(WINGMAN_INTRO_BODY)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: WINGMAN_INTRO_DISMISS })).not.toBeInTheDocument();
    expect(within(greeting()).getByText(WINGMAN_WELCOME)).toBeVisible();
    expectWelcomeChipsUnderGreeting();
    expect(localStorage.getItem(WINGMAN_INTRO_STORAGE_KEY)).toBe('1');
    expect(screen.getByRole('textbox', { name: 'Ask Wingman a question' })).toHaveFocus();

    view.unmount();
    renderAssistant();
    await openAssistant(user);

    expect(screen.queryByText(WINGMAN_INTRO_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: WINGMAN_INTRO_DISMISS })).not.toBeInTheDocument();
    expect(within(greeting()).getByText(WINGMAN_WELCOME)).toBeVisible();
  });

  test('Got it on mobile keeps focus inside the sheet and leaves the welcome chips visible', async () => {
    restoreViewport?.();
    restoreViewport = mockViewport(MOBILE_VIEWPORT_WIDTH);

    renderAssistant();
    await user.click(await screen.findByRole('button', { name: 'Wingman' }));
    const dialog = await screen.findByRole('dialog', { name: 'Wingman assistant' });

    await user.click(screen.getByRole('button', { name: WINGMAN_INTRO_DISMISS }));

    expect(screen.queryByRole('button', { name: WINGMAN_INTRO_DISMISS })).not.toBeInTheDocument();
    expect(within(greeting()).getByText(WINGMAN_WELCOME)).toBeVisible();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Ask Wingman a question' })).not.toHaveFocus();
    for (const example of WINGMAN_WELCOME_EXAMPLES) {
      expect(within(dialog).getByRole('button', { name: example })).toBeVisible();
    }
  });

  test('sending a question does not dismiss the intro, and Clear conversation restores the greeting chips', async () => {
    renderAssistant();
    await openAssistant(user);

    fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
      target: { value: WINGMAN_QUESTION },
    });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await findVisibleText(wingmanInterpretResult().explanation);

    expect(within(greeting()).getByText(WINGMAN_INTRO_TITLE)).toBeVisible();
    expect(localStorage.getItem(WINGMAN_INTRO_STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: WINGMAN_CLEAR_CONVERSATION }));

    expect(screen.queryByText(WINGMAN_QUESTION)).not.toBeInTheDocument();
    expect(conversationList().firstElementChild).toBe(greeting());
    expect(turnItems()).toHaveLength(0);
    expect(within(greeting()).getByText(WINGMAN_INTRO_TITLE)).toBeVisible();
    expectWelcomeChipsUnderGreeting();
    expectAnnouncerIdle();
  });

  test('Clear conversation keeps a dismissed intro hidden and leaves the announcer idle', async () => {
    renderAssistant();
    await openAssistant(user);
    await user.click(screen.getByRole('button', { name: WINGMAN_INTRO_DISMISS }));

    fireEvent.change(screen.getByRole('textbox', { name: 'Ask Wingman a question' }), {
      target: { value: WINGMAN_QUESTION },
    });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText(WINGMAN_QUESTION);

    await user.click(screen.getByRole('button', { name: WINGMAN_CLEAR_CONVERSATION }));

    expect(screen.queryByText(WINGMAN_INTRO_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: WINGMAN_INTRO_DISMISS })).not.toBeInTheDocument();
    expect(within(greeting()).getByText(WINGMAN_WELCOME)).toBeVisible();
    expectWelcomeChipsUnderGreeting();
    expectAnnouncerIdle();
  });

  test('still shows the intro when localStorage getItem throws', async () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    renderAssistant();
    await openAssistant(user);

    expect(within(greeting()).getByText(WINGMAN_INTRO_TITLE)).toBeVisible();
    expect(within(greeting()).getByText(WINGMAN_INTRO_BODY)).toBeVisible();
  });

  test('Got it hides the intro for the current session when localStorage setItem throws', async () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    renderAssistant();
    await openAssistant(user);
    await user.click(screen.getByRole('button', { name: WINGMAN_INTRO_DISMISS }));

    expect(screen.queryByText(WINGMAN_INTRO_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByText(WINGMAN_INTRO_BODY)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: WINGMAN_INTRO_DISMISS })).not.toBeInTheDocument();
    expect(within(greeting()).getByText(WINGMAN_WELCOME)).toBeVisible();
    expectWelcomeChipsUnderGreeting();
  });

  test('leaves the announcer unchanged through open, Got it, and Clear conversation', async () => {
    const observed = observeAnnouncerMutations();
    try {
      renderAssistant();
      await openAssistant(user);
      await user.click(screen.getByRole('button', { name: WINGMAN_INTRO_DISMISS }));
      await user.click(screen.getByRole('button', { name: WINGMAN_CLEAR_CONVERSATION }));
      await Promise.resolve();
      expectAnnouncerIdle();
      expect(observed.mutations).toHaveLength(0);
    } finally {
      observed.disconnect();
    }
  });
});
