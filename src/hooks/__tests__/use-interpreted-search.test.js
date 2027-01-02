import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import {
  deferred,
  interpretHttpError,
  WINGMAN_FOLLOW_UP_QUESTION,
  WINGMAN_QUESTION,
  wingmanInterpretResult,
  wingmanStructuredResults,
} from '@/test/wingman-fixtures';

import { api } from '@/lib/api';
import { buildInterpretRequest, formatInterpretError } from '@/lib/home-search-interpret';
import { structuredSearchPayload } from '@/lib/home-search-parse';
import { useInterpretedSearch } from '@/hooks/use-interpreted-search';

jest.mock('@/lib/api', () => ({
  api: {
    getSearchCatalog: jest.fn(),
    postStructuredSearch: jest.fn(),
    postInterpretSearch: jest.fn(),
  },
}));

function expectedStructuredBody(interpret = wingmanInterpretResult()) {
  const structured = interpret.structured ?? {};
  const normalized = structuredSearchPayload({
    types: structured.types?.length ? structured.types : undefined,
    text: typeof structured.text === 'string' ? structured.text : '',
    conditions: Array.isArray(structured.conditions) ? structured.conditions : [],
  });
  if (!normalized.ok) {
    throw new Error('Fixture structured payload should be valid');
  }
  return normalized.body;
}

function Probe({ question = WINGMAN_QUESTION, followUp = WINGMAN_FOLLOW_UP_QUESTION }) {
  const search = useInterpretedSearch();

  return (
    <div>
      <button type="button" onClick={() => void search.runInterpret(question)}>
        Run interpret
      </button>
      <button type="button" onClick={() => void search.runInterpret(followUp)}>
        Run follow-up
      </button>
      <button type="button" onClick={() => void search.confirmDroppedSearch()}>
        Confirm dropped
      </button>
      <button type="button" onClick={() => search.reset()}>
        Reset
      </button>
      <div>{search.interpreting || search.searching ? 'busy' : 'idle'}</div>
      <div>{search.explanation ?? ''}</div>
      <div>{search.askedQuestion ?? ''}</div>
      <div>{search.pendingConfirm ? 'pending-confirm' : 'no-confirm'}</div>
      <div>{search.searchError ?? ''}</div>
      <div>{search.interpretError?.message ?? ''}</div>
      <ul>
        {(search.dropped ?? []).map((item) => (
          <li key={`${item.clause}-${item.reason}`}>
            {item.clause}: {item.reason}
          </li>
        ))}
      </ul>
      <ul>
        {(search.rows ?? []).map((row) => (
          <li key={row.id}>{row.name}</li>
        ))}
      </ul>
    </div>
  );
}

describe('useInterpretedSearch', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    api.postInterpretSearch.mockReset();
    api.postStructuredSearch.mockReset();
    api.postInterpretSearch.mockResolvedValue(wingmanInterpretResult());
    api.postStructuredSearch.mockResolvedValue(wingmanStructuredResults());
  });

  test('posts buildInterpretRequest and auto-runs structured search when dropped is empty', async () => {
    render(<Probe />);

    await user.click(screen.getByRole('button', { name: 'Run interpret' }));

    await waitFor(() => {
      expect(api.postInterpretSearch).toHaveBeenCalledWith(buildInterpretRequest(WINGMAN_QUESTION));
    });
    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith(expectedStructuredBody());
    });
    expect(await screen.findByText('Alex Example')).toBeInTheDocument();
    expect(screen.getByText(wingmanInterpretResult().explanation)).toBeInTheDocument();
  });

  test('does not auto-run structured search when dropped is non-empty until confirm', async () => {
    api.postInterpretSearch.mockResolvedValueOnce(
      wingmanInterpretResult({
        dropped: [
          { clause: 'tall', reason: 'No height field exists in catalog' },
          { clause: 'favorite color', reason: 'Unsupported attribute' },
        ],
      })
    );

    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Run interpret' }));

    expect(await screen.findByText('tall: No height field exists in catalog')).toBeInTheDocument();
    expect(screen.getByText('favorite color: Unsupported attribute')).toBeInTheDocument();
    expect(screen.getByText('pending-confirm')).toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirm dropped' }));

    await waitFor(() => {
      expect(api.postStructuredSearch).toHaveBeenCalledWith(expectedStructuredBody());
    });
  });

  test('ignores a late interpret response after reset (seq-ref guard)', async () => {
    const pending = deferred();
    api.postInterpretSearch.mockReturnValueOnce(pending.promise);

    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Run interpret' }));
    await user.click(screen.getByRole('button', { name: 'Reset' }));

    await act(async () => {
      pending.resolve(
        wingmanInterpretResult({
          explanation: 'Stale explanation that must be ignored.',
        })
      );
      await pending.promise;
    });

    expect(screen.getByText('idle')).toBeInTheDocument();
    expect(screen.queryByText('Stale explanation that must be ignored.')).not.toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('maps interpret failures through formatInterpretError', async () => {
    const error = interpretHttpError(429, 'Backend 429 details');
    api.postInterpretSearch.mockRejectedValueOnce(error);

    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Run interpret' }));

    expect(await screen.findByText(formatInterpretError(error).message)).toBeInTheDocument();
    expect(screen.queryByText('Backend 429 details')).not.toBeInTheDocument();
    expect(api.postStructuredSearch).not.toHaveBeenCalled();
  });

  test('records Search failed when postStructuredSearch rejects and keeps the asked question', async () => {
    api.postStructuredSearch.mockRejectedValueOnce(new Error('structured boom'));

    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Run interpret' }));

    expect(await screen.findByText('Search failed')).toBeInTheDocument();
    expect(screen.getByText(WINGMAN_QUESTION)).toBeInTheDocument();
  });

  test('treats each question as independent and does not send prior conversation', async () => {
    render(<Probe />);

    await user.click(screen.getByRole('button', { name: 'Run interpret' }));
    await waitFor(() => expect(api.postInterpretSearch).toHaveBeenCalledTimes(1));

    await user.click(screen.getByRole('button', { name: 'Run follow-up' }));
    await waitFor(() => expect(api.postInterpretSearch).toHaveBeenCalledTimes(2));

    const secondPayload = api.postInterpretSearch.mock.calls[1][0];
    expect(secondPayload).toEqual(buildInterpretRequest(WINGMAN_FOLLOW_UP_QUESTION));
    expect(secondPayload).not.toHaveProperty('history');
    expect(secondPayload).not.toHaveProperty('messages');
    expect(secondPayload).not.toHaveProperty('conversation');
    expect(JSON.stringify(secondPayload)).not.toContain(WINGMAN_QUESTION);
  });
});
