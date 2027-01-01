import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import {
  deferred,
  installMatchMedia,
  interpretHttpError,
  WINGMAN_DISCLAIMER,
  WINGMAN_FOLLOW_UP_QUESTION,
  WINGMAN_QUESTION,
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
import {
  ASK_AI_EXAMPLES,
  ASK_AI_MAX_QUESTION_LENGTH,
  buildInterpretRequest,
  formatInterpretError,
} from '@/lib/home-search-interpret';
import { readLastHomeSearch } from '@/lib/home-search-last-search';
import { WingmanButton } from '@/components/main/wingman/wingman-button';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';
import { WingmanDrawer } from '@/components/main/wingman/wingman-drawer';

const mockPush = jest.fn();
const mockCan = jest.fn();
let mockPathname = '/flights/details';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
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

function questionInput() {
  return screen.getByRole('textbox', { name: 'Ask Wingman a question' });
}

function sendButton() {
  return screen.getByRole('button', { name: 'Send' });
}

async function askQuestion(user, question = WINGMAN_QUESTION) {
  fireEvent.change(questionInput(), { target: { value: question } });
  await user.click(sendButton());
}

function followUpChip() {
  const example = ASK_AI_EXAMPLES.map((label) => screen.queryByRole('button', { name: label })).find(Boolean);
  if (example) {
    return example;
  }
  const panel = screen.getByRole('complementary', { name: 'Wingman assistant' });
  const reserved = new Set(['New chat', 'Close', 'Send', 'Wingman']);
  return within(panel)
    .getAllByRole('button')
    .find((button) => !reserved.has(button.getAttribute('aria-label') || button.textContent.trim()));
}

describe('Wingman panel', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    mockPush.mockClear();
    mockPathname = '/flights/details';
    mockCan.mockReset();
    mockCan.mockImplementation((permission) => permission === PERMISSIONS.RECORDS_READ);
    localStorage.clear();
    sessionStorage.clear();
    api.getSearchCatalog.mockReset();
    api.postInterpretSearch.mockReset();
    api.postStructuredSearch.mockReset();
    api.getSearchCatalog.mockResolvedValue(wingmanCatalog());
    api.postInterpretSearch.mockResolvedValue(wingmanInterpretResult());
    api.postStructuredSearch.mockResolvedValue(wingmanStructuredResults({ rows: wingmanMixedRows() }));
    installMatchMedia({ mobile: false });
  });

  test('shows New chat, Close, labeled input, Send, and the disclaimer, and omits Expand to full page', async () => {
    renderAssistant();
    const panel = await openAssistant(user);

    expect(within(panel).getByRole('button', { name: 'New chat' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(questionInput()).toBeInTheDocument();
    expect(sendButton()).toBeInTheDocument();
    expect(screen.getByText(WINGMAN_DISCLAIMER)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /expand to full page/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /expand to full page/i })).not.toBeInTheDocument();
  });

  test('shows a welcome line and a follow-up chip on first open, and clicking the chip sends it', async () => {
    renderAssistant();
    await openAssistant(user);

    expect(screen.getByText(/welcome|how can i help|ask wingman/i)).toBeInTheDocument();
    const chip = followUpChip();
    expect(chip).toBeTruthy();

    await user.click(chip);

    await waitFor(() => {
      expect(api.postInterpretSearch).toHaveBeenCalledWith(buildInterpretRequest(chip.textContent.trim()));
    });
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

    pending.resolve(wingmanInterpretResult());

    expect(await screen.findByText(wingmanInterpretResult().explanation)).toBeInTheDocument();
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

  test('builds result cards only from returned rows, grouped, linked, and capped at 5', async () => {
    api.postInterpretSearch.mockResolvedValueOnce(
      wingmanInterpretResult({
        explanation:
          'See invented record vet-hallucinated-999 at /veterans/details?id=vet-hallucinated-999 for details.',
      })
    );
    api.postStructuredSearch.mockResolvedValueOnce(
      wingmanStructuredResults({
        rows: [...wingmanManyVeteranRows(6), wingmanGuardianRow()],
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

    const recordLinks = screen
      .getAllByRole('link')
      .filter((link) => /\/(veterans|guardians)\/details/.test(link.getAttribute('href') ?? ''));
    expect(recordLinks).toHaveLength(5);
    expect(screen.queryByRole('link', { name: /vet-hallucinated-999/ })).not.toBeInTheDocument();
    expect(
      screen.queryAllByRole('link').some((link) => (link.getAttribute('href') ?? '').includes('vet-hallucinated-999'))
    ).toBe(false);
  });

  test('View all in Search omits the count when a bookmark is present and keeps conditions out of the URL', async () => {
    api.postStructuredSearch.mockResolvedValueOnce(
      wingmanStructuredResults({
        rows: wingmanMixedRows(),
        bookmark: 'bookmark-page-2',
      })
    );

    renderAssistant();
    const panel = await openAssistant(user);
    await askQuestion(user);

    const viewAll = await screen.findByRole('link', { name: 'View all in Search' });
    expect(viewAll).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /View all \d+ in Search/ })).not.toBeInTheDocument();

    await user.click(viewAll);

    const saved = readLastHomeSearch();
    expect(saved).toMatchObject({
      types: ['Veteran'],
      conditions: wingmanInterpretResult().structured.conditions,
    });
    expect(mockPush).toHaveBeenCalled();
    const pushed = String(mockPush.mock.calls[0][0]);
    expect(pushed).toBe(paths.main.overview);
    expect(pushed).not.toContain('Sample City');
    expect(pushed).not.toContain('F23');
    expect(pushed).not.toContain('jacket');
    expect(panel).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Wingman assistant' })).toBeInTheDocument();
  });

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

    expect(await screen.findByRole('link', { name: /View all( 2)? in Search/ })).toBeInTheDocument();
  });

  test('New chat clears the conversation and ignores a late response from the previous request', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);
    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New chat' }));
    expect(screen.queryByText(WINGMAN_QUESTION)).not.toBeInTheDocument();

    pending.resolve(
      wingmanInterpretResult({
        explanation: 'Late answer that should never appear.',
      })
    );

    await waitFor(() => {
      expect(screen.queryByText('Late answer that should never appear.')).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('link', { name: /Casey Quinn/ })).not.toBeInTheDocument();
  });

  test('sends a second independent interpret request without prior conversation', async () => {
    renderAssistant();
    await openAssistant(user);
    await askQuestion(user, WINGMAN_QUESTION);
    expect(await screen.findByText(wingmanInterpretResult().explanation)).toBeInTheDocument();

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
    expect(await screen.findByText(wingmanInterpretResult().explanation)).toBeInTheDocument();

    mockPathname = '/waitlist';
    view.rerender(
      <WingmanProvider>
        <WingmanButton />
        <WingmanDrawer />
      </WingmanProvider>
    );

    expect(screen.getByRole('complementary', { name: 'Wingman assistant' })).toBeInTheDocument();
    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();
    expect(screen.getByText(wingmanInterpretResult().explanation)).toBeInTheDocument();
  });

  test('clears the conversation when tokenManager session end count changes', async () => {
    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);
    expect(await screen.findByText(wingmanInterpretResult().explanation)).toBeInTheDocument();

    tokenManager.removeLocalCredentials();

    await waitFor(() => {
      expect(screen.queryByText(WINGMAN_QUESTION)).not.toBeInTheDocument();
    });
    expect(screen.queryByText(wingmanInterpretResult().explanation)).not.toBeInTheDocument();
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

    pending.resolve(wingmanInterpretResult());
    await screen.findByText(wingmanInterpretResult().explanation);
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

  test('shows the searching state with aria-busy and a disabled Send button', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(screen.getByText('Wingman is searching…')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: /conversation|messages|wingman/i })).toHaveAttribute('aria-busy', 'true');
    expect(sendButton()).toBeDisabled();

    pending.resolve(wingmanInterpretResult());
    await screen.findByText(wingmanInterpretResult().explanation);
  });

  test('shows No matching records and Edit question restores the last question', async () => {
    api.postStructuredSearch.mockResolvedValueOnce(wingmanStructuredResults({ rows: [] }));

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(await screen.findByText('No matching records')).toBeInTheDocument();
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

  test('shows Search failed when structured search rejects and keeps the question in history', async () => {
    api.postStructuredSearch.mockRejectedValueOnce(new Error('structured boom'));

    renderAssistant();
    await openAssistant(user);
    await askQuestion(user);

    expect(await screen.findByText('Search failed')).toBeInTheDocument();
    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();
  });
});
