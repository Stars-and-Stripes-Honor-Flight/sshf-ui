'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Plus as PlusIcon } from '@phosphor-icons/react/dist/ssr/Plus';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { EmptyState } from '@/components/core/empty-state';
import { WingmanGroupedResults } from '@/components/main/wingman/wingman-grouped-results';
import { useInterpretedSearch } from '@/hooks/use-interpreted-search';
import { ASK_AI_EXAMPLES, ASK_AI_MAX_QUESTION_LENGTH } from '@/lib/home-search-interpret';
import { structuredSearchPayload } from '@/lib/home-search-parse';
import { notifyHomeSearchHandoff, writeLastHomeSearch } from '@/lib/home-search-last-search';
import { subscribeSessionEnd } from '@/lib/session-end';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { paths } from '@/paths';
import { useWingman } from '@/components/main/wingman/wingman-context';

export const WINGMAN_DISCLAIMER =
  "Wingman searches records but can't change them. Check details before acting.";

function assistantFromSearch(search) {
  return {
    question: search.askedQuestion,
    explanation: search.explanation,
    dropped: search.dropped,
    rows: search.rows,
    searchError: search.searchError,
    interpretError: search.interpretError,
    pendingConfirm: search.pendingConfirm,
  };
}

function focusWingmanTrigger(buttonRef) {
  const trigger = buttonRef?.current;
  if (trigger instanceof HTMLElement) {
    trigger.focus();
  }
}

export function WingmanPanel({ inputRef, onResultNavigate, compact = false }) {
  const { buttonRef, close, setPanelBusy, navigateToHome } = useWingman();
  const handoffSnapshotRef = React.useRef(null);
  const [bookmark, setBookmark] = React.useState(null);
  const [resultCount, setResultCount] = React.useState(0);
  const [draft, setDraft] = React.useState('');
  const [completedTurns, setCompletedTurns] = React.useState([]);
  const sessionEpochRef = React.useRef(tokenManager.getSessionEndCount());

  const search = useInterpretedSearch({
    onInterpreted: (data, question) => {
      const structured = data?.structured ?? {};
      const normalized = structuredSearchPayload({
        types: structured.types?.length ? structured.types : undefined,
        text: typeof structured.text === 'string' ? structured.text : '',
        conditions: Array.isArray(structured.conditions) ? structured.conditions : [],
      });
      handoffSnapshotRef.current = {
        text: structured.text ?? '',
        types: structured.types,
        conditions: structured.conditions ?? [],
        request: normalized.ok ? normalized.body : null,
      };
    },
    onSearchResult: (data) => {
      if (sessionEpochRef.current !== tokenManager.getSessionEndCount()) {
        return;
      }
      setBookmark(data?.bookmark ?? null);
      setResultCount(Array.isArray(data?.rows) ? data.rows.length : 0);
    },
  });

  const busy = search.interpreting || search.searching;

  React.useEffect(() => {
    setPanelBusy(busy);
    return () => setPanelBusy(false);
  }, [busy, setPanelBusy]);

  const wipeConversation = React.useCallback(() => {
    sessionEpochRef.current = tokenManager.getSessionEndCount();
    search.reset();
    setDraft('');
    setCompletedTurns([]);
    setBookmark(null);
    setResultCount(0);
    handoffSnapshotRef.current = null;
  }, [search]);

  React.useEffect(() => subscribeSessionEnd(wipeConversation), [wipeConversation]);

  const archiveActiveTurn = React.useCallback(() => {
    if (!search.askedQuestion) {
      return;
    }
    setCompletedTurns((prev) => [
      ...prev,
      { type: 'assistant', ...assistantFromSearch(search), id: `${search.askedQuestion}-${prev.length}` },
    ]);
    search.reset();
  }, [search]);

  const handleSend = () => {
    const question = draft.trim();
    if (!question || busy) {
      return;
    }
    if (search.askedQuestion && !busy) {
      archiveActiveTurn();
    }
    setDraft('');
    void search.runInterpret(question);
  };

  const handleNewChat = () => {
    search.reset();
    setDraft('');
    setCompletedTurns([]);
    setBookmark(null);
    setResultCount(0);
    handoffSnapshotRef.current = null;
  };

  const handleClose = () => {
    close();
    focusWingmanTrigger(buttonRef);
  };

  const handleViewAll = (event) => {
    event?.preventDefault();
    const snapshot = handoffSnapshotRef.current;
    if (!snapshot?.request) {
      return;
    }
    const state = {
      text: snapshot.text ?? '',
      types: snapshot.types,
      conditions: snapshot.conditions ?? [],
      request: snapshot.request,
      trail: [undefined],
      index: 0,
    };
    writeLastHomeSearch(state);
    notifyHomeSearchHandoff();
    search.reset();
    setCompletedTurns([]);
    setDraft('');
    setBookmark(null);
    setResultCount(0);
    handoffSnapshotRef.current = null;
    if (onResultNavigate) {
      onResultNavigate();
    } else {
      navigateToHome();
    }
    // Native navigation follows when the control is rendered as an anchor.
  };

  const viewAllLabel = bookmark ? 'View all in Search' : `View all${resultCount ? ` ${resultCount}` : ''} in Search`;

  const controlHeight = compact ? 44 : 40;

  const renderAssistantBlock = (block, key, { announceFinishedAnswer = false } = {}) => (
    <Stack key={key} spacing={1.5} sx={{ mt: 0.5 }}>
      {block.interpretError ? (
        <Alert severity="error" role="alert">
          <Stack spacing={1}>
            <Typography variant="body2">{block.interpretError.message}</Typography>
            {block.interpretError.dropped?.length > 0 ? (
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {block.interpretError.dropped.map((item, idx) => (
                  <Typography key={`${item.clause ?? idx}-${idx}`} component="li" variant="body2">
                    {item.clause ? `${item.clause}: ` : ''}
                    {item.reason}
                  </Typography>
                ))}
              </Box>
            ) : null}
            {block.interpretError.showSwitchToFilter ? (
              <Button size="small" variant="outlined" onClick={() => navigateToHome()}>
                Open Search
              </Button>
            ) : null}
          </Stack>
        </Alert>
      ) : null}
      {block.explanation ? (
        <Typography
          variant="body2"
          sx={{ whiteSpace: 'pre-wrap' }}
          {...(announceFinishedAnswer
            ? { role: 'status', 'aria-live': 'polite' }
            : {})}
        >
          {block.explanation}
        </Typography>
      ) : null}
      {block.dropped?.length > 0 ? (
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {block.dropped.map((item) => (
            <Typography key={`${item.clause}-${item.reason}`} component="li" variant="body2">
              {item.clause}: {item.reason}
            </Typography>
          ))}
        </Box>
      ) : null}
      {block.pendingConfirm ? (
        <Button variant="contained" size="small" onClick={() => void search.confirmDroppedSearch()}>
          Run with these filters
        </Button>
      ) : null}
      {block.searchError ? (
        <Alert severity="error" role="alert">
          {block.searchError}
        </Alert>
      ) : null}
      {!block.searchError && !block.interpretError && block.rows && block.rows.length === 0 && !block.pendingConfirm ? (
        <EmptyState
          message="No matching records"
          actionLabel="Edit question"
          onAction={() => {
            setDraft(block.question ?? '');
            inputRef?.current?.focus();
          }}
        />
      ) : null}
      {block.rows?.length > 0 ? (
        <>
          <WingmanGroupedResults rows={block.rows} onRowActivate={onResultNavigate} />
          <Button
            component="a"
            href={paths.main.overview}
            variant="text"
            size="small"
            onClick={handleViewAll}
            sx={{ alignSelf: 'flex-start' }}
          >
            {viewAllLabel}
          </Button>
        </>
      ) : null}
    </Stack>
  );

  const showWelcome = completedTurns.length === 0 && !search.askedQuestion;
  const activeTurn = search.askedQuestion ? assistantFromSearch(search) : null;

  return (
    <Stack spacing={2} sx={{ height: '100%', minHeight: 0 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <IconButton aria-label="New chat Wingman" onClick={handleNewChat} sx={{ minHeight: controlHeight, minWidth: controlHeight }}>
          <PlusIcon size={20} />
        </IconButton>
        <IconButton aria-label="Close Wingman" onClick={onResultNavigate ?? handleClose} sx={{ minHeight: controlHeight, minWidth: controlHeight }}>
          <XIcon size={20} />
        </IconButton>
      </Stack>

      <Box role="list" sx={{ flex: 1, minHeight: 0, overflow: 'auto', px: 0.5 }}>
        {showWelcome ? (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Welcome — how can Wingman help you find records today?
          </Typography>
        ) : null}
        {showWelcome
          ? ASK_AI_EXAMPLES.map((example) => (
              <Chip
                key={example}
                label={example}
                component="button"
                onClick={() => {
                  if (search.askedQuestion && !busy) {
                    archiveActiveTurn();
                  }
                  void search.runInterpret(example);
                }}
                sx={{ mb: 1, mr: 1, height: 'auto', py: 0.75, '& .MuiChip-label': { whiteSpace: 'normal' } }}
              />
            ))
          : null}

        <Stack spacing={2} role="presentation">
          {completedTurns.map((entry, index) => (
            <React.Fragment key={entry.id ?? `done-${index}`}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {entry.question}
              </Typography>
              {renderAssistantBlock(entry, `done-assistant-${index}`)}
            </React.Fragment>
          ))}
          {search.askedQuestion ? (
            <>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {search.askedQuestion}
              </Typography>
              {busy && !activeTurn.explanation && !activeTurn.interpretError ? (
                <Typography variant="body2" color="text.secondary">
                  Searching…
                </Typography>
              ) : null}
              {renderAssistantBlock(activeTurn, 'active-turn', {
                announceFinishedAnswer: Boolean(activeTurn.explanation && !busy),
              })}
            </>
          ) : null}
        </Stack>
      </Box>

      <Box
        role="status"
        aria-live="polite"
        sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}
      />

      <Typography variant="caption" color="text.secondary">
        {WINGMAN_DISCLAIMER}
      </Typography>

      <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: 'flex-end' }}>
        <OutlinedInput
          fullWidth
          multiline
          minRows={1}
          maxRows={4}
          inputRef={inputRef}
          inputProps={{
            'aria-label': 'Ask Wingman a question',
            maxLength: ASK_AI_MAX_QUESTION_LENGTH,
          }}
          placeholder="Ask a question about veterans and guardians"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          }}
          sx={{ minHeight: controlHeight }}
        />
        <Button
          variant="contained"
          aria-label="Send"
          disabled={!draft.trim() || busy}
          onClick={handleSend}
          sx={{ minHeight: controlHeight, minWidth: controlHeight, flexShrink: 0, px: 2 }}
        >
          Send
        </Button>
      </Stack>
    </Stack>
  );
}