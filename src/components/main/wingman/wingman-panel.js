'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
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

const WINGMAN_EAGLE_64 = '/assets/wingman-eagle-64.png';
const WINGMAN_EAGLE_128 = '/assets/wingman-eagle-128.png';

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

function copyHandoff(snapshot) {
  if (!snapshot?.request) {
    return null;
  }
  return {
    text: snapshot.text ?? '',
    types: snapshot.types,
    conditions: snapshot.conditions ?? [],
    request: snapshot.request,
  };
}

function UserQuestionBubble({ children }) {
  const theme = useTheme();
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Box
        sx={{
          maxWidth: '92%',
          px: 1.75,
          py: 1.25,
          borderRadius: 2,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          ...theme.applyStyles('dark', {
            bgcolor: 'primary.dark',
            color: 'common.white',
          }),
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {children}
        </Typography>
      </Box>
    </Box>
  );
}

function AssistantAnswerCard({ children, compact = false }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ width: '100%' }}>
      <Box
        component="img"
        src={WINGMAN_EAGLE_64}
        srcSet={`${WINGMAN_EAGLE_128} 2x`}
        alt=""
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        sx={{ flexShrink: 0, mt: 0.25, borderRadius: '50%' }}
      />
      <Card
        variant="outlined"
        sx={(theme) => ({
          flex: 1,
          minWidth: 0,
          borderColor: 'divider',
          ...theme.applyStyles('dark', {
            borderColor: 'rgba(255, 255, 255, 0.12)',
            bgcolor: 'rgba(255, 255, 255, 0.04)',
          }),
        })}
      >
        <CardContent sx={{ py: 1.5, px: 1.75, '&:last-child': { pb: 1.5 } }}>{children}</CardContent>
      </Card>
    </Stack>
  );
}

function WingmanPanelHeader({ controlHeight, onNewChat, onClose }) {
  return (
  <>
      <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between" sx={{ flexShrink: 0 }}>
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
          <Box
            component="img"
            src={WINGMAN_EAGLE_64}
            srcSet={`${WINGMAN_EAGLE_128} 2x`}
            alt=""
            width={40}
            height={40}
            sx={{ flexShrink: 0 }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              Wingman
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
              SSHF AI Assistant
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <IconButton
            aria-label="New chat Wingman"
            onClick={onNewChat}
            sx={{ minHeight: controlHeight, minWidth: controlHeight }}
          >
            <PlusIcon size={20} />
          </IconButton>
          <IconButton aria-label="Close Wingman" onClick={onClose} sx={{ minHeight: controlHeight, minWidth: controlHeight }}>
            <XIcon size={20} />
          </IconButton>
        </Stack>
      </Stack>
      <Divider sx={{ mx: -0.5 }} />
    </>
  );
}

function ExampleChips({ onSelect, busy, canArchive, onArchive }) {
  const theme = useTheme();

  return (
    <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 0.5 }}>
      {ASK_AI_EXAMPLES.map((example) => (
        <Chip
          key={example}
          label={example}
          variant="outlined"
          component="button"
          disabled={busy}
          onClick={() => {
            if (canArchive) {
              onArchive();
            }
            onSelect(example);
          }}
          sx={{
            height: 'auto',
            py: 0.75,
            '& .MuiChip-label': { whiteSpace: 'normal' },
            ...theme.applyStyles('dark', {
              color: 'rgba(255, 255, 255, 0.87)',
              borderColor: 'rgba(255, 255, 255, 0.38)',
            }),
          }}
        />
      ))}
    </Stack>
  );
}

export function WingmanPanel({ inputRef, onResultNavigate, compact = false }) {
  const theme = useTheme();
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

  const publishHandoff = React.useCallback((handoff) => {
    const snapshot = copyHandoff(handoff);
    if (!snapshot) {
      return;
    }
    writeLastHomeSearch({
      ...snapshot,
      trail: [undefined],
      index: 0,
    });
    notifyHomeSearchHandoff();
  }, []);

  const handleViewAll = React.useCallback(
    (event, handoff, turnBookmark, turnResultCount) => {
      event?.preventDefault();
      const snapshot = handoff ?? handoffSnapshotRef.current;
      if (!snapshot?.request) {
        return;
      }
    publishHandoff(snapshot);
    navigateToHome();
    onResultNavigate?.();
    search.reset();
    setCompletedTurns([]);
    setDraft('');
    setBookmark(null);
    setResultCount(0);
    handoffSnapshotRef.current = null;
  },
    [navigateToHome, onResultNavigate, publishHandoff, search]
  );

  const archiveActiveTurn = React.useCallback(() => {
    if (!search.askedQuestion) {
      return;
    }
    const handoff = handoffSnapshotRef.current ? { ...handoffSnapshotRef.current } : null;
    setCompletedTurns((prev) => [
      ...prev,
      {
        type: 'assistant',
        ...assistantFromSearch(search),
        pendingConfirm: false,
        handoff,
        bookmark,
        resultCount,
        id: `${search.askedQuestion}-${prev.length}`,
      },
    ]);
    search.reset();
    setBookmark(null);
    setResultCount(0);
    handoffSnapshotRef.current = null;
  }, [search, bookmark, resultCount]);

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

  const viewAllLabel = (turnBookmark, turnResultCount) =>
    turnBookmark ? 'View all in Search' : `View all${turnResultCount ? ` ${turnResultCount}` : ''} in Search`;

  const controlHeight = compact ? 44 : 40;

  const renderAssistantBlock = (
    block,
    {
      isActiveTurn = false,
      turnHandoff = null,
      turnBookmark = null,
      turnResultCount = 0,
      suppressEmptyWhileBusy = false,
      announceFinishedAnswer = false,
    } = {}
  ) => (
    <Stack spacing={1.5}>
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
        <Alert severity="warning">
          <Box component="ul" sx={{ m: 0, pl: 2.5, mb: block.pendingConfirm && isActiveTurn ? 1.5 : 0 }}>
            {block.dropped.map((item) => (
              <Typography key={`${item.clause}-${item.reason}`} component="li" variant="body2">
                {item.clause}: {item.reason}
              </Typography>
            ))}
          </Box>
          {block.pendingConfirm && isActiveTurn ? (
            <Button variant="contained" size="small" onClick={() => void search.confirmDroppedSearch()}>
              Run with these filters
            </Button>
          ) : null}
        </Alert>
      ) : null}
      {block.searchError ? (
        <Alert severity="error" role="alert">
          {block.searchError}
        </Alert>
      ) : null}
      {!block.searchError &&
      !block.interpretError &&
      block.rows &&
      block.rows.length === 0 &&
      !block.pendingConfirm &&
      !suppressEmptyWhileBusy ? (
        <Box
          sx={{
            width: '100%',
            textAlign: 'center',
            ...theme.applyStyles('dark', {
              '& .MuiButton-root': {
                color: 'rgba(255, 255, 255, 0.87)',
              },
            }),
          }}
        >
          {!block.explanation ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 1 }}
              {...(announceFinishedAnswer
                ? { role: 'status', 'aria-live': 'polite' }
                : {})}
            >
              No matching records
            </Typography>
          ) : (
            <EmptyState message="No matching records" />
          )}
          <Button
            size="small"
            variant="text"
            onClick={() => {
              setDraft(block.question ?? '');
              inputRef?.current?.focus();
            }}
            sx={{ minHeight: { xs: '44px', md: '40px' }, minWidth: { xs: '44px', md: '40px' } }}
          >
            Edit question
          </Button>
        </Box>
      ) : null}
      {block.rows?.length > 0 ? (
        <>
          <WingmanGroupedResults rows={block.rows} onRowActivate={onResultNavigate} />
          {isActiveTurn ? (
            <Button
              component="a"
              href={paths.main.overview}
              variant="text"
              size="small"
              onClick={(event) => handleViewAll(event, turnHandoff, turnBookmark, turnResultCount)}
              sx={{
                alignSelf: 'flex-start',
                ...theme.applyStyles('dark', {
                  color: 'rgba(255, 255, 255, 0.92)',
                }),
              }}
            >
              {viewAllLabel(turnBookmark, turnResultCount)}
              <Box component="span" aria-hidden sx={{ ml: 0.25 }}>
                →
              </Box>
            </Button>
          ) : null}
        </>
      ) : null}
    </Stack>
  );

  const showWelcome = completedTurns.length === 0 && !search.askedQuestion;
  const activeTurn = search.askedQuestion ? assistantFromSearch(search) : null;
  const showExampleChips =
    showWelcome || completedTurns.length > 0 || (search.askedQuestion && !busy);

  const runExample = (example) => {
    if (search.askedQuestion && !busy) {
      archiveActiveTurn();
    }
    void search.runInterpret(example);
  };

  return (
    <Stack spacing={2} sx={{ height: '100%', minHeight: 0 }}>
      <WingmanPanelHeader controlHeight={controlHeight} onNewChat={handleNewChat} onClose={onResultNavigate ?? handleClose} />

      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', px: 0.5 }}>
        {showWelcome ? (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Welcome — how can Wingman help you find records today?
          </Typography>
        ) : null}

        <Stack spacing={2.5} component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {completedTurns.map((entry, index) => (
            <Box component="li" key={entry.id ?? `done-${index}`}>
              <UserQuestionBubble>{entry.question}</UserQuestionBubble>
              <Box sx={{ mt: 1.5 }}>
                <AssistantAnswerCard compact={compact}>
                  {renderAssistantBlock(entry, {
                    isActiveTurn: false,
                    turnHandoff: entry.handoff,
                    turnBookmark: entry.bookmark,
                    turnResultCount: entry.resultCount,
                    announceFinishedAnswer: false,
                  })}
                </AssistantAnswerCard>
              </Box>
            </Box>
          ))}
          {search.askedQuestion ? (
            <Box component="li">
              <UserQuestionBubble>{search.askedQuestion}</UserQuestionBubble>
              <Box sx={{ mt: 1.5 }}>
                <AssistantAnswerCard compact={compact}>
                  {busy ? (
                    <Typography variant="body2" color="text.secondary">
                      Wingman is searching…
                    </Typography>
                  ) : null}
                  {renderAssistantBlock(activeTurn, {
                    isActiveTurn: true,
                    turnHandoff: handoffSnapshotRef.current,
                    turnBookmark: bookmark,
                    turnResultCount: resultCount,
                    suppressEmptyWhileBusy: busy,
                    announceFinishedAnswer: Boolean(
                      !busy &&
                        (activeTurn.explanation ||
                          (!activeTurn.pendingConfirm &&
                            Array.isArray(activeTurn.rows) &&
                            activeTurn.rows.length === 0 &&
                            !activeTurn.interpretError &&
                            !activeTurn.searchError))
                    ),
                  })}
                </AssistantAnswerCard>
              </Box>
            </Box>
          ) : null}
        </Stack>

        {showExampleChips ? (
          <Box sx={{ mt: 2 }}>
            {completedTurns.length > 0 || search.askedQuestion ? (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                Ask next
              </Typography>
            ) : null}
            <ExampleChips
              busy={busy}
              canArchive={Boolean(search.askedQuestion && !busy)}
              onArchive={archiveActiveTurn}
              onSelect={runExample}
            />
          </Box>
        ) : null}
      </Box>

      <Stack
        direction="row"
        spacing={1}
        sx={{
          flexShrink: 0,
          alignItems: 'flex-end',
          ...(compact
            ? { pb: 'calc(16px + env(safe-area-inset-bottom, 0px))' }
            : {}),
        }}
      >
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

      <Typography variant="caption" color="text.secondary">
        {WINGMAN_DISCLAIMER}
      </Typography>
    </Stack>
  );
}