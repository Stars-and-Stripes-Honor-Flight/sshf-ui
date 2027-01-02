import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { findViewAll } from '@/test/find-view-all';
import { findVisibleText } from '@/test/find-visible-text';
import { DESKTOP_VIEWPORT_WIDTH, MOBILE_VIEWPORT_WIDTH, mockViewport } from '@/test/mock-viewport';
import { expectNoBannedWingmanCopy, follows } from '@/test/wingman-visible-copy';
import {
  conditionLeakValues,
  deferred,
  interpretHttpError,
  PRIVATE_FIXTURE_TEXT,
  WINGMAN_BANNED_COPY,
  WINGMAN_CHIP_SECTION,
  WINGMAN_CLEAR_CONVERSATION,
  WINGMAN_DISCLAIMER,
  WINGMAN_EMPTY_VISIBLE,
  WINGMAN_EXAMPLES,
  WINGMAN_FOLLOW_UP_QUESTION,
  WINGMAN_PLACEHOLDER,
  WINGMAN_INTRO_TITLE,
  WINGMAN_QUESTION,
  WINGMAN_UNSAFE_EXPLANATION,
  WINGMAN_WELCOME_EXAMPLES,
  wingmanChipsAfterQuestion,
  wingmanCatalog,
  wingmanGuardianRow,
  wingmanInterpretResult,
  wingmanManyVeteranRows,
  wingmanMixedRows,
  wingmanStructuredResults,
  wingmanVeteranRow,
} from '@/test/wingman-fixtures';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { ASK_AI_MAX_QUESTION_LENGTH, buildInterpretRequest, formatInterpretError } from '@/lib/home-search-interpret';
import { readLastHomeSearch, writeLastHomeSearch } from '@/lib/home-search-last-search';
import { WingmanButton } from '@/components/main/wingman/wingman-button';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';
import { WingmanDrawer } from '@/components/main/wingman/wingman-drawer';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockCan = jest.fn();
let mockPathname = '/flights/details';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => mockPathname,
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

jest.mock('@/lib/home-search-last-search', () => {
  const actual = jest.requireActual('@/lib/home-search-last-search');
  return {
    ...actual,
    writeLastHomeSearch: jest.fn(actual.writeLastHomeSearch),
  };
});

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
  return (
    screen.queryByRole('complementary', { name: 'Wingman assistant' }) ||
    screen.findByRole('dialog', { name: 'Wingman assistant' })
  );
}

function questionInput() {
  return screen.getByRole('textbox', { name: 'Ask Wingman a question' });
}

function sendButton() {
  return screen.getByRole('button', { name: 'Send' });
}

function clearConversationButton() {
  return screen.getByRole('button', { name: WINGMAN_CLEAR_CONVERSATION });
}

function closeButton() {
  return screen.getByRole('button', { name: /^close( wingman)?$/i });
}

async function askQuestion(user, question = WINGMAN_QUESTION) {
  fireEvent.change(questionInput(), { target: { value: question } });
  await user.click(sendButton());
}

function exampleChip(label = WINGMAN_EXAMPLES[0]) {
  return screen.getByRole('button', { name: label });
}

function decodedNavigationTargets() {
  const routerTargets = [...mockPush.mock.calls, ...mockReplace.mock.calls].map((call) =>
    decodeURIComponent(String(call[0] ?? ''))
  );
  return [...routerTargets, decodeURIComponent(window.location.href)];
}

function expectNoSearchLeak(secrets) {
  for (const target of decodedNavigationTargets()) {
    for (const secret of secrets) {
      expect(target).not.toContain(secret);
    }
  }
}

function recordCardHrefs() {
  return screen
    .queryAllByRole('link')
    .map((link) => link.getAttribute('href') ?? '')
    .filter((href) => /\/(veterans|guardians)\/details/.test(href));
}

function endSession() {
  tokenManager.removeLocalCredentials();
  window.dispatchEvent(new CustomEvent('auth:tokenRefreshFailed'));
}

function routerWentHome() {
  return [...mockPush.mock.calls, ...mockReplace.mock.calls].some((call) => {
    const target = String(call[0] ?? '');
    return target === '/' || target === paths.main.overview;
  });
}

describe('Wingman panel', () => {
  let user;
  let restoreViewport;

  beforeEach(() => {
    user = userEvent.setup();
    mockPush.mockClear();
    mockReplace.mockClear();
    mockPathname = '/flights/details';
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    localStorage.clear();
    sessionStorage.clear();
    writeLastHomeSearch.mockClear();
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
  });

  test('shows Clear conversation, Close, labeled input, Send, and the disclaimer, and omits Expand to full page', async () => {
    renderAssistant();
    const panel = await openAssistant(user);

    expect(within(panel).getByRole('button', { name: WINGMAN_CLEAR_CONVERSATION })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /^close( wingman)?$/i })).toBeInTheDocument();
    expect(questionInput()).toBeInTheDocument();
    expect(questionInput()).toHaveAttribute('placeholder', WINGMAN_PLACEHOLDER);
    expect(sendButton()).toBeInTheDocument();
    expect(screen.getByText(WINGMAN_DISCLAIMER)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /expand to full page/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /expand to full page/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /all records/i })).not.toBeInTheDocument();
  });

  test('shows the welcome greeting and the fixed example chips on first open, and clicking a chip sends it', async () => {
    renderAssistant();
    await openAssistant(user);

    expect(screen.getByText(WINGMAN_INTRO_TITLE)).toBeVisible();
    const bubble = screen.getByTestId('wingman-greeting');
    const chips = WINGMAN_WELCOME_EXAMPLES.map((example) => screen.getByRole('button', { name: example }));
    expect(
      screen.getAllByRole('button').filter((button) =>
        WINGMAN_EXAMPLES.some((example) => button.textContent.includes(example))
      )
    ).toHaveLength(2);
    for (const chip of chips) {
      expect(bubble.contains(chip)).toBe(false);
      expect(follows(chip, questionInput())).toBe(true);
    }
    for (const example of WINGMAN_EXAMPLES.filter((label) => !WINGMAN_WELCOME_EXAMPLES.includes(label))) {
      expect(screen.queryByRole('button', { name: example })).not.toBeInTheDocument();
    }
    expect(screen.queryByText('Ask next')).not.toBeInTheDocument();
    expect(screen.queryByText(WINGMAN_CHIP_SECTION)).not.toBeInTheDocument();

    await user.click(exampleChip());

    await waitFor(() => {
      expect(api.postInterpretSearch).toHaveBeenCalledWith(buildInterpretRequest(WINGMAN_EXAMPLES[0]));
    });
    await findVisibleText(wingmanInterpretResult().explanation);
    expect(screen.queryByRole('button', { name: WINGMAN_EXAMPLES[0] })).not.toBeInTheDocument();
    const afterChip = wingmanChipsAfterQuestion(WINGMAN_EXAMPLES[0]);
    expect(
      screen.getAllByRole('button').filter((button) =>
        WINGMAN_EXAMPLES.some((example) => button.textContent.includes(example))
      )
    ).toHaveLength(2);
    for (const example of afterChip) {
      const chip = screen.getByRole('button', { name: example });
      expect(chip).toBeInTheDocument();
      expect(follows(chip, questionInput())).toBe(true);
    }
  });

  test('shows Try another search after an answer and hides the chip that matches the question just asked', async () => {
    renderAssistant();
    await openAssistant(user);
    await askQuestion(user, WINGMAN_EXAMPLES[1]);
    await findVisibleText(wingmanInterpretResult().explanation);

    expect(screen.getByText(WINGMAN_CHIP_SECTION)).toBeVisible();
    expect(screen.queryByText('Ask next')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: WINGMAN_EXAMPLES[1] })).not.toBeInTheDocument();
    const bubble = screen.getByTestId('wingman-greeting');
    const expectedChips = wingmanChipsAfterQuestion(WINGMAN_EXAMPLES[1]);
    expect(
      screen.getAllByRole('button').filter((button) =>
        WINGMAN_EXAMPLES.some((example) => button.textContent.includes(example))
      )
    ).toHaveLength(2);
    for (const example of expectedChips) {
      const chip = screen.getByRole('button', { name: example });
      expect(chip).toBeInTheDocument();
      expect(bubble.contains(chip)).toBe(false);
      expect(follows(chip, questionInput())).toBe(true);
    }
    for (const example of WINGMAN_EXAMPLES.filter((label) => !expectedChips.includes(label))) {
      expect(screen.queryByRole('button', { name: example })).not.toBeInTheDocument();
    }
  });

  test('keeps banned follow-up wording out of visible Wingman copy on welcome, answer, and zero results', async () => {
    renderAssistant();
    const panel = await openAssistant(user);
    expectNoBannedWingmanCopy(panel);
    for (const example of WINGMAN_EXAMPLES) {
      expect(example).not.toMatch(WINGMAN_BANNED_COPY);
    }

    await askQuestion(user);
    await findVisibleText(wingmanInterpretResult().explanation);
    expectNoBannedWingmanCopy(screen.getByRole('complementary', { name: 'Wingman assistant' }));

    await user.click(clearConversationButton());
    api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows: [] }));
    await askQuestion(user);
    await findVisibleText(WINGMAN_EMPTY_VISIBLE);
    expectNoBannedWingmanCopy(screen.getByRole('complementary', { name: 'Wingman assistant' }));
  });

  test('shows the question immediately, clears the input, and auto-runs search when dropped is empty', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    renderAssistant();
    await openAssistant(user);
    fireEvent.change(questionInput(), { target: { value: WINGMAN_QUESTION } });
    await user.click(sendButton());

    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();
    expect(questionInput()).toHaveValue('');
    expect(api.postInterpretSearch).toHaveBeenCalledWith(buildInterpretRequest(WINGMAN_QUESTION));

    await act(async () => {
      pending.resolve(wingmanInterpretResult());
      await pending.promise;
    });

    await findVisibleText(wingmanInterpretResult().explanation);
    await waitFor(() => expect(api.postStructuredSearch).toHaveBeenCalled());
    expect(await screen.findByRole('link', { name: /Casey Quinn/ })).toBeInTheDocument();
  });

  test('pauses on dropped clauses and runs search only after Run with these filters', async () => {
    api.postInterpretSearch.mockResolvedValueOnce(
      wingmanInterpretResult({
        dropped: [
          { clause: 'tall', reason: 'No height field exists in catalog' },
          { clause: 'favorite color', reason: 'Unsupported attribute' },
        ],
      })
    );

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user, 'tall veterans from Sample City');

    expect(await screen.findByText(/tall: No height field exists in catalog/)).toBeInTheDocument();
    expect(screen.getByText(/favorite color: Unsupported attribute/)).toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Run with these filters' }));

    await waitFor(() => expect(api.postStructuredSearch).toHaveBeenCalled());
    expect(await screen.findByRole('link', { name: /Casey Quinn/ })).toBeInTheDocument();
  });

  test('groups the first mixed rows into Veterans and Guardians with detail links', async () => {
    api.postStructuredSearch.mockResolvedValueOnce(
      wingmanStructuredResults({
        rows: [...wingmanManyVeteranRows(2), wingmanGuardianRow()],
      })
    );

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(await screen.findByRole('heading', { name: 'Veterans' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Guardians' })).toBeInTheDocument();

    const veteranLink = screen.getByRole('link', { name: /Pat Example 1/ });
    expect(veteranLink).toHaveAttribute('href', paths.main.veterans.details('vet-fixture-1'));
    expect(veteranLink).toHaveTextContent('F23');
    expect(veteranLink).toHaveTextContent('Active');
    expect(veteranLink).toHaveTextContent('Alpha Green');

    const guardianLink = screen.getByRole('link', { name: /Riley Morgan/ });
    expect(guardianLink).toHaveAttribute('href', paths.main.guardians.details('gdn-fixture-202'));
  });

  test.each([2, 5, 7])('shows the first %s veteran rows in API order, capped at 5 cards', async (count) => {
    const rows = wingmanManyVeteranRows(count);
    api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows }));

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    const expected = rows.slice(0, Math.min(count, 5)).map((row) => paths.main.veterans.details(row.id));
    await screen.findByRole('link', { name: /Pat Example 1/ });
    expect(recordCardHrefs()).toEqual(expected);
    if (count > 5) {
      expect(screen.queryByRole('link', { name: /Pat Example 6/ })).not.toBeInTheDocument();
    }
  });

  test('keeps a leading guardian and the next veterans from the first 5 API rows', async () => {
    const rows = [wingmanGuardianRow(), ...wingmanManyVeteranRows(6)];
    api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows }));

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(await screen.findByRole('heading', { name: 'Guardians' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Veterans' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Riley Morgan/ })).toHaveAttribute(
      'href',
      paths.main.guardians.details('gdn-fixture-202')
    );
    expect(recordCardHrefs()).toEqual(
      expect.arrayContaining([
        paths.main.guardians.details('gdn-fixture-202'),
        paths.main.veterans.details('vet-fixture-1'),
        paths.main.veterans.details('vet-fixture-2'),
        paths.main.veterans.details('vet-fixture-3'),
        paths.main.veterans.details('vet-fixture-4'),
      ])
    );
    expect(recordCardHrefs()).toHaveLength(5);
    expect(screen.queryByRole('link', { name: /Pat Example 5/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Pat Example 6/ })).not.toBeInTheDocument();
  });

  test('omits the Guardians section when the guardian is the sixth API row', async () => {
    const rows = [...wingmanManyVeteranRows(5), wingmanGuardianRow()];
    api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows }));

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(await screen.findByRole('heading', { name: 'Veterans' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Guardians' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Riley Morgan/ })).not.toBeInTheDocument();
    expect(recordCardHrefs()).toEqual(rows.slice(0, 5).map((row) => paths.main.veterans.details(row.id)));
  });

  test('never turns explanation text into links and only links row hrefs plus View all', async () => {
    api.postInterpretSearch.mockResolvedValueOnce(
      wingmanInterpretResult({
        explanation: WINGMAN_UNSAFE_EXPLANATION,
      })
    );
    api.postStructuredSearch.mockResolvedValueOnce(
      wingmanStructuredResults({
        rows: wingmanMixedRows(),
        bookmark: null,
      })
    );

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    await findVisibleText(/Pat Invented/);
    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
      .sort();
    const expected = [
      paths.main.veterans.details('vet-fixture-101'),
      paths.main.guardians.details('gdn-fixture-202'),
      paths.main.overview,
    ].sort();
    expect(hrefs).toEqual(expected);
    expect(screen.queryByRole('link', { name: /Fake Person|Pat Invented|click/i })).not.toBeInTheDocument();
  });

  test('shows no cards or invented-name links when the explanation is unsafe and rows are empty', async () => {
    api.postInterpretSearch.mockResolvedValueOnce(
      wingmanInterpretResult({
        explanation: WINGMAN_UNSAFE_EXPLANATION,
      })
    );
    api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows: [] }));

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    await findVisibleText(WINGMAN_EMPTY_VISIBLE);
    expect(recordCardHrefs()).toEqual([]);
    expect(screen.queryByRole('link', { name: /Fake Person|Pat Invented/i })).not.toBeInTheDocument();
    expect(
      screen
        .queryAllByRole('link')
        .map((anchor) => anchor.getAttribute('href'))
        .filter((href) => href !== paths.main.overview)
    ).toEqual([]);
  });

  test.each([
    { mobile: false, text: '' },
    { mobile: true, text: '' },
    { mobile: false, text: PRIVATE_FIXTURE_TEXT },
    { mobile: true, text: PRIVATE_FIXTURE_TEXT },
  ])(
    'View all in Search goes to Home without leaking conditions (mobile=$mobile, text=$text)',
    async ({ mobile, text }) => {
      restoreViewport();
      restoreViewport = mockViewport(mobile ? MOBILE_VIEWPORT_WIDTH : DESKTOP_VIEWPORT_WIDTH);
      const interpret = wingmanInterpretResult({
        structured: {
          ...wingmanInterpretResult().structured,
          text,
        },
      });
      api.postInterpretSearch.mockResolvedValueOnce(interpret);
      api.postStructuredSearch.mockResolvedValueOnce(
        wingmanStructuredResults({
          rows: wingmanMixedRows(),
          bookmark: 'bookmark-page-2',
        })
      );

      renderAssistant();
      await openAssistant(user);
      await askQuestion(user);

      const viewAll = await findViewAll('View all in Search');
      expect(screen.queryByRole('link', { name: /View all \d+ in Search/ })).not.toBeInTheDocument();

      await user.click(viewAll);

      expect(viewAll.getAttribute('href') === '/' || routerWentHome()).toBe(true);
      expect(writeLastHomeSearch).toHaveBeenCalled();
      expect(readLastHomeSearch()).toMatchObject({
        types: ['Veteran'],
        conditions: interpret.structured.conditions,
      });
      if (text) {
        expect(readLastHomeSearch()?.text).toBe(text);
      }
      expectNoSearchLeak([...conditionLeakValues(interpret), WINGMAN_QUESTION, 'jacket']);
      if (!mobile) {
        expect(screen.getByRole('complementary', { name: 'Wingman assistant' })).toBeInTheDocument();
      }
    }
  );

  test('View all in Search may include the count when there is no bookmark', async () => {
    api.postStructuredSearch.mockResolvedValueOnce(
      wingmanStructuredResults({
        rows: [wingmanVeteranRow(), wingmanGuardianRow()],
        bookmark: null,
      })
    );

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(await findViewAll(/View all( 2)? in Search/)).toBeInTheDocument();
  });

  test('Clear conversation clears the conversation and ignores a late interpret response', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);
    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();

    await user.click(clearConversationButton());
    expect(screen.queryByText(WINGMAN_QUESTION)).not.toBeInTheDocument();

    await act(async () => {
      pending.resolve(
        wingmanInterpretResult({
          explanation: 'Late answer that should never appear.',
        })
      );
      await pending.promise;
    });

    expect(screen.queryByText('Late answer that should never appear.')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Casey Quinn/ })).not.toBeInTheDocument();
  });

  test('Clear conversation ignores a late structured-search response', async () => {
    const pendingSearch = deferred();
    api.postStructuredSearch.mockReturnValueOnce(pendingSearch.promise);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);
    await findVisibleText(wingmanInterpretResult().explanation);

    await user.click(clearConversationButton());

    await act(async () => {
      pendingSearch.resolve(wingmanStructuredResults({ rows: wingmanMixedRows() }));
      await pendingSearch.promise;
    });

    expect(screen.queryByRole('link', { name: /Casey Quinn/ })).not.toBeInTheDocument();
  });

  test('sends a second independent interpret request without prior conversation', async () => {
    renderAssistant();
    await openAssistant(user);
    await askQuestion(user, WINGMAN_QUESTION);
    expect((await screen.findAllByText(wingmanInterpretResult().explanation)).length).toBeGreaterThan(0);

    await askQuestion(user, WINGMAN_FOLLOW_UP_QUESTION);
    await waitFor(() => expect(api.postInterpretSearch).toHaveBeenCalledTimes(2));

    const secondPayload = api.postInterpretSearch.mock.calls[1][0];
    expect(secondPayload).toEqual(buildInterpretRequest(WINGMAN_FOLLOW_UP_QUESTION));
    expect(JSON.stringify(secondPayload)).not.toContain(WINGMAN_QUESTION);
  });

  test('keeps the desktop conversation after a pathname change while the drawer stays open', async () => {
    const view = renderAssistant();
    await openAssistant(user);
    await askQuestion(user);
    await findVisibleText(wingmanInterpretResult().explanation);

    mockPathname = '/waitlist';
    view.rerender(
      <WingmanProvider>
        <WingmanButton />
        <WingmanDrawer />
      </WingmanProvider>
    );

    expect(screen.getByRole('complementary', { name: 'Wingman assistant' })).toBeInTheDocument();
    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();
    await findVisibleText(wingmanInterpretResult().explanation);
  });

  test('clears records and cards when removeLocalCredentials ends the session', async () => {
    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);
    expect(await screen.findByRole('link', { name: /Casey Quinn/ })).toBeInTheDocument();

    tokenManager.removeLocalCredentials();

    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /Casey Quinn/ })).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('link', { name: /Riley Morgan/ })).not.toBeInTheDocument();
  });

  test('clears the conversation when a session-end signal fires', async () => {
    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);
    await findVisibleText(wingmanInterpretResult().explanation);

    endSession();

    await waitFor(() => {
      expect(screen.queryByText(WINGMAN_QUESTION)).not.toBeInTheDocument();
    });
    expect(screen.queryAllByText(wingmanInterpretResult().explanation)).toHaveLength(0);
  });

  test('clears cards when the session ends while a search is in flight', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    endSession();

    await act(async () => {
      pending.resolve(wingmanInterpretResult());
      await pending.promise;
    });

    expect(screen.queryByRole('link', { name: /Casey Quinn/ })).not.toBeInTheDocument();
    expect(screen.queryAllByText(wingmanInterpretResult().explanation)).toHaveLength(0);
  });

  test('disables Send for empty or whitespace input, while a request runs, and respects the max length', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    renderAssistant();
    await openAssistant(user);

    expect(sendButton()).toBeDisabled();
    fireEvent.change(questionInput(), { target: { value: '   ' } });
    expect(sendButton()).toBeDisabled();

    expect(questionInput()).toHaveAttribute('maxLength', String(ASK_AI_MAX_QUESTION_LENGTH));

    fireEvent.change(questionInput(), { target: { value: WINGMAN_QUESTION } });
    expect(sendButton()).toBeEnabled();
    await user.click(sendButton());
    expect(sendButton()).toBeDisabled();

    fireEvent.change(questionInput(), { target: { value: 'another question' } });
    expect(sendButton()).toBeDisabled();

    await act(async () => {
      pending.resolve(wingmanInterpretResult());
      await pending.promise;
    });
    await screen.findAllByText(wingmanInterpretResult().explanation);
  });

  test('keeps Send disabled while structured search is pending', async () => {
    const pendingSearch = deferred();
    api.postStructuredSearch.mockReturnValueOnce(pendingSearch.promise);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    await screen.findAllByText(wingmanInterpretResult().explanation);
    fireEvent.change(questionInput(), { target: { value: 'another question' } });
    expect(sendButton()).toBeDisabled();

    await act(async () => {
      pendingSearch.resolve(wingmanStructuredResults({ rows: wingmanMixedRows() }));
      await pendingSearch.promise;
    });
    expect(await screen.findByRole('link', { name: /Casey Quinn/ })).toBeInTheDocument();
  });

  test('Enter sends the question and Shift+Enter inserts a newline', async () => {
    renderAssistant();
    await openAssistant(user);

    fireEvent.change(questionInput(), { target: { value: 'first line' } });
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    expect(questionInput().value).toContain('\n');
    expect(api.postInterpretSearch).not.toHaveBeenCalled();

    fireEvent.change(questionInput(), { target: { value: WINGMAN_QUESTION } });
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(api.postInterpretSearch).toHaveBeenCalledWith(buildInterpretRequest(WINGMAN_QUESTION));
    });
  });

  test('shows a busy conversation and a searching status while a request runs', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(screen.getByText(/searching/i)).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Wingman assistant' })).toHaveAttribute('aria-busy', 'true');
    expect(sendButton()).toBeDisabled();

    await act(async () => {
      pending.resolve(wingmanInterpretResult());
      await pending.promise;
    });
    await screen.findAllByText(wingmanInterpretResult().explanation);
  });

  test('shows the zero-results hint and Edit question restores the last question', async () => {
    api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows: [] }));

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    await findVisibleText(WINGMAN_EMPTY_VISIBLE);
    expect(screen.getByText(WINGMAN_CHIP_SECTION)).toBeVisible();
    const expectedChips = wingmanChipsAfterQuestion(WINGMAN_QUESTION);
    expect(
      screen.getAllByRole('button').filter((button) =>
        WINGMAN_EXAMPLES.some((example) => button.textContent.includes(example))
      )
    ).toHaveLength(2);
    for (const example of expectedChips) {
      const chip = screen.getByRole('button', { name: example });
      expect(chip).toBeInTheDocument();
      expect(follows(chip, questionInput())).toBe(true);
    }
    await user.click(screen.getByRole('button', { name: 'Edit question' }));
    expect(questionInput()).toHaveValue(WINGMAN_QUESTION);
  });

  test.each([
    { status: 400, message: 'Social Security numbers are not allowed in search questions.', openSearch: false },
    { status: 400, message: 'Internal schema parser detail 991', openSearch: false },
    {
      status: 422,
      message: 'Could not map question',
      extra: { dropped: [{ clause: 'shoe size', reason: 'No matching field in catalog' }] },
      openSearch: true,
    },
    { status: 403, message: 'Backend 403 details', openSearch: true },
    { status: 429, message: 'Backend 429 details', openSearch: true },
    { status: 502, message: 'Backend 502 details', openSearch: true },
    { status: 503, message: 'Backend 503 details', openSearch: true },
  ])(
    'renders a $status interpret error as an alert using formatInterpretError',
    async ({ status, message, extra, openSearch }) => {
      const error = interpretHttpError(status, message, extra);
      api.postInterpretSearch.mockRejectedValueOnce(error);

      renderAssistant();
      await openAssistant(user);
      await askQuestion(
        user,
        status === 400 && /social security/i.test(message) ? 'find 123-45-6789' : WINGMAN_QUESTION
      );

      const alert = await screen.findByRole('alert');
      const formatted = formatInterpretError(error);
      expect(alert).toHaveTextContent(formatted.message);
      expect(alert).not.toHaveTextContent('991');
      expect(within(alert).queryByRole('button', { name: /switch to filter/i })).not.toBeInTheDocument();
      if (openSearch) {
        expect(within(alert).getByRole('button', { name: 'Open Search' })).toBeInTheDocument();
      }
    }
  );

  test('renders a network interpret error as an alert using formatInterpretError', async () => {
    const error = new Error('Network unavailable');
    api.postInterpretSearch.mockRejectedValueOnce(error);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(formatInterpretError(error).message);
  });

  test.each([
    { label: 'network', error: new Error('structured boom') },
    { label: '403', error: interpretHttpError(403, 'Forbidden') },
  ])('shows Search failed when structured search fails with $label and keeps the question', async ({ error }) => {
    api.postStructuredSearch.mockRejectedValueOnce(error);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(await screen.findByText('Search failed')).toBeInTheDocument();
    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();
  });

  test('Close dismisses the panel', async () => {
    renderAssistant();
    await openAssistant(user);
    await user.click(closeButton());
    expect(screen.queryByRole('complementary', { name: 'Wingman assistant' })).not.toBeInTheDocument();
  });

  describe('mobile sheet chips and input focus', () => {
    beforeEach(() => {
      restoreViewport?.();
      restoreViewport = mockViewport(MOBILE_VIEWPORT_WIDTH);
    });

    function expectChipsHidden(examples, { sectionLabel = false } = {}) {
      if (sectionLabel) {
        const label = screen.queryByText(WINGMAN_CHIP_SECTION);
        if (label) {
          expect(label).not.toBeVisible();
        } else {
          expect(label).not.toBeInTheDocument();
        }
      }
      for (const example of examples) {
        const chip = screen.queryByRole('button', { name: example });
        if (chip) {
          expect(chip).not.toBeVisible();
        } else {
          expect(chip).not.toBeInTheDocument();
        }
      }
    }

    test('hides the welcome chips while the mobile input is focused', async () => {
      renderAssistant();
      await openAssistant(user);
      for (const example of WINGMAN_WELCOME_EXAMPLES) {
        expect(screen.getByRole('button', { name: example })).toBeVisible();
      }

      await user.click(questionInput());

      expect(questionInput()).toHaveFocus();
      expectChipsHidden(WINGMAN_WELCOME_EXAMPLES);
    });

    test('hides Try another search and its chips while the mobile input is focused', async () => {
      renderAssistant();
      await openAssistant(user);
      await askQuestion(user);
      await findVisibleText(wingmanInterpretResult().explanation);

      expect(screen.getByText(WINGMAN_CHIP_SECTION)).toBeVisible();
      for (const example of wingmanChipsAfterQuestion(WINGMAN_QUESTION)) {
        expect(screen.getByRole('button', { name: example })).toBeVisible();
      }

      await user.click(questionInput());
      expect(questionInput()).toHaveFocus();
      expectChipsHidden(wingmanChipsAfterQuestion(WINGMAN_QUESTION), { sectionLabel: true });
    });

    test('blurs the mobile input after Send and shows the answer chips', async () => {
      renderAssistant();
      const dialog = await openAssistant(user);
      await user.click(questionInput());
      await user.type(questionInput(), WINGMAN_QUESTION);
      expect(questionInput()).toHaveFocus();
      await user.click(sendButton());
      await findVisibleText(wingmanInterpretResult().explanation);

      expect(questionInput()).not.toHaveFocus();
      expect(dialog.contains(document.activeElement)).toBe(true);
      expect(screen.getByText(WINGMAN_CHIP_SECTION)).toBeVisible();
      for (const example of wingmanChipsAfterQuestion(WINGMAN_QUESTION)) {
        expect(screen.getByRole('button', { name: example })).toBeVisible();
      }
    });

    test('blurs the mobile input after Enter and shows the answer chips', async () => {
      renderAssistant();
      const dialog = await openAssistant(user);
      await user.click(questionInput());
      await user.type(questionInput(), `${WINGMAN_QUESTION}{Enter}`);
      await findVisibleText(wingmanInterpretResult().explanation);

      expect(questionInput()).not.toHaveFocus();
      expect(dialog.contains(document.activeElement)).toBe(true);
      expect(screen.getByText(WINGMAN_CHIP_SECTION)).toBeVisible();
      for (const example of wingmanChipsAfterQuestion(WINGMAN_QUESTION)) {
        expect(screen.getByRole('button', { name: example })).toBeVisible();
      }
    });
  });
});
