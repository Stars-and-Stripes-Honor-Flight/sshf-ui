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

import { WingmanGreeting } from '@/components/main/wingman/wingman-greeting';
import { WingmanGroupedResults } from '@/components/main/wingman/wingman-grouped-results';
import {
  assistantFromSearch,
  useWingmanConversation,
} from '@/components/main/wingman/wingman-conversation';
import {
  wingmanAssistantCardSx,
  wingmanExampleChipsStackSx,
  wingmanMobileFooterChipsSx,
  wingmanOutlinedChipSx,
  wingmanViewAllButtonSx,
  wingmanZeroResultsActionsSx,
} from '@/components/main/wingman/wingman-panel-styles';
import { ASK_AI_MAX_QUESTION_LENGTH } from '@/lib/home-search-interpret';
import {
  WINGMAN_CHIP_SECTION,
  WINGMAN_CLEAR_CONVERSATION,
  WINGMAN_DISCLAIMER,
  WINGMAN_EMPTY_VISIBLE,
  WINGMAN_WELCOME_EXAMPLES,
  WINGMAN_PLACEHOLDER,
  wingmanChipsAfterQuestion,
} from '@/lib/wingman-copy';
import { paths } from '@/paths';
import { useWingman } from '@/components/main/wingman/wingman-context';

const WINGMAN_EAGLE_64 = '/assets/wingman-eagle-64.png';
const WINGMAN_EAGLE_128 = '/assets/wingman-eagle-128.png';

function focusWingmanTrigger(buttonRef) {
  const trigger = buttonRef?.current;
  if (trigger instanceof HTMLElement) {
    trigger.focus();
  }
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
      <Card variant="outlined" sx={(theme) => wingmanAssistantCardSx(theme)}>
        <CardContent sx={{ py: 1.5, px: 1.75, '&:last-child': { pb: 1.5 } }}>{children}</CardContent>
      </Card>
    </Stack>
  );
}

function WingmanPanelHeader({ controlHeight, onClearConversation, onClose }) {
  const theme = useTheme();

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
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexWrap: 'wrap' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                Wingman
              </Typography>
              <Chip
                label="Beta"
                size="small"
                variant="outlined"
                sx={wingmanOutlinedChipSx(theme)}
              />
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
              SSHF AI Assistant
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <IconButton
            aria-label={WINGMAN_CLEAR_CONVERSATION}
            title={WINGMAN_CLEAR_CONVERSATION}
            onClick={onClearConversation}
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

function ExampleChips({ examples, onSelect, busy }) {
  const theme = useTheme();

  return (
    <Stack direction="row" flexWrap="wrap" gap={1} sx={wingmanExampleChipsStackSx()}>
      {examples.map((example) => (
        <Chip
          key={example}
          label={example}
          variant="outlined"
          component="button"
          disabled={busy}
          onClick={() => onSelect(example)}
          sx={wingmanOutlinedChipSx(theme)}
        />
      ))}
    </Stack>
  );
}

export function WingmanPanel({ inputRef, onResultNavigate, compact = false }) {
  const theme = useTheme();
  const { buttonRef, close, setPanelBusy, navigateToHome } = useWingman();
  const {
    search,
    busy,
    draft,
    setDraft,
    completedTurns,
    bookmark,
    resultCount,
    handoffSnapshotRef,
    handleSend,
    handleNewChat,
    handleViewAllHandoff,
    archiveActiveTurn,
    runInterpret,
  } = useWingmanConversation();

  React.useEffect(() => {
    setPanelBusy(busy);
    return () => setPanelBusy(false);
  }, [busy, setPanelBusy]);

  const handleViewAll = React.useCallback(
    (event, handoff, turnBookmark, turnResultCount) => {
      event?.preventDefault();
      const snapshot = handoff ?? handoffSnapshotRef.current;
      if (!handleViewAllHandoff(snapshot)) {
        return;
      }
      navigateToHome();
      onResultNavigate?.();
    },
    [handleViewAllHandoff, handoffSnapshotRef, navigateToHome, onResultNavigate]
  );

  const handleClose = () => {
    close();
    focusWingmanTrigger(buttonRef);
  };

  const viewAllLabel = (turnBookmark, turnResultCount) =>
    turnBookmark ? 'View all in Search' : `View all${turnResultCount ? ` ${turnResultCount}` : ''} in Search`;

  const controlHeight = compact ? 44 : 40;
  const [inputFocused, setInputFocused] = React.useState(false);
  const conversationRegionRef = React.useRef(null);
  const showFooterChips = !compact || !inputFocused;
  const footerChipsSx = compact ? wingmanMobileFooterChipsSx(theme) : undefined;

  const renderAssistantBlock = (
    block,
    {
      isActiveTurn = false,
      turnHandoff = null,
      turnBookmark = null,
      turnResultCount = 0,
      suppressEmptyWhileBusy = false,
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
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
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
        <Box sx={wingmanZeroResultsActionsSx(theme)}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {WINGMAN_EMPTY_VISIBLE}
          </Typography>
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
              sx={wingmanViewAllButtonSx(theme)}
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

  const hasTurns = completedTurns.length > 0 || Boolean(search.askedQuestion);
  const showWelcomeChips = !hasTurns;
  const showAnswerChips =
    hasTurns && !busy && (completedTurns.length > 0 || Boolean(search.askedQuestion));
  const chipHideQuestion = search.askedQuestion || completedTurns.at(-1)?.question || '';
  const welcomeExamples = WINGMAN_WELCOME_EXAMPLES;
  const answerExamples = chipHideQuestion ? wingmanChipsAfterQuestion(chipHideQuestion) : [];

  const activeTurn = search.askedQuestion ? assistantFromSearch(search) : null;

  const runExample = (example) => {
    if (search.askedQuestion && !busy) {
      archiveActiveTurn();
    }
    runInterpret(example);
  };

  const submitQuestion = React.useCallback(() => {
    handleSend();
    if (!compact) {
      return;
    }
    const input = inputRef?.current;
    if (input instanceof HTMLElement) {
      input.blur();
    }
    setInputFocused(false);
    conversationRegionRef.current?.focus();
  }, [compact, handleSend, inputRef]);

  return (
    <Stack spacing={2} sx={{ height: '100%', minHeight: 0 }}>
      <WingmanPanelHeader
        controlHeight={controlHeight}
        onClearConversation={handleNewChat}
        onClose={onResultNavigate ?? handleClose}
      />

      <Box
        ref={conversationRegionRef}
        tabIndex={compact ? -1 : undefined}
        sx={{ flex: 1, minHeight: 0, overflow: 'auto', px: 0.5, outline: 'none' }}
      >
        <Stack spacing={2.5} component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          <WingmanGreeting compact={compact} inputRef={inputRef} />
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
                  })}
                </AssistantAnswerCard>
              </Box>
            </Box>
          ) : null}
        </Stack>
      </Box>

      <Stack spacing={1.5} sx={{ flexShrink: 0 }}>
        {showWelcomeChips && showFooterChips ? (
          <Box sx={footerChipsSx}>
            <ExampleChips examples={welcomeExamples} busy={busy} onSelect={runExample} />
          </Box>
        ) : null}

        {showAnswerChips && showFooterChips ? (
          <Box sx={footerChipsSx}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              {WINGMAN_CHIP_SECTION}
            </Typography>
            <ExampleChips examples={answerExamples} busy={busy} onSelect={runExample} />
          </Box>
        ) : null}

        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-end' }}>
        <OutlinedInput
          fullWidth
          multiline
          minRows={1}
          maxRows={4}
          inputRef={inputRef}
          placeholder={WINGMAN_PLACEHOLDER}
          inputProps={{
            'aria-label': 'Ask Wingman a question',
            maxLength: ASK_AI_MAX_QUESTION_LENGTH,
          }}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              submitQuestion();
            }
          }}
          sx={{ minHeight: controlHeight }}
        />
        <Button
          variant="contained"
          aria-label="Send"
          disabled={!draft.trim() || busy}
          onClick={submitQuestion}
          sx={{ minHeight: controlHeight, minWidth: controlHeight, flexShrink: 0, px: 2 }}
        >
          Send
        </Button>
        </Stack>

        <Typography
          variant="caption"
          color="text.secondary"
          sx={
            compact
              ? { pb: 'calc(16px + env(safe-area-inset-bottom, 0px))' }
              : undefined
          }
        >
          {WINGMAN_DISCLAIMER}
        </Typography>
      </Stack>
    </Stack>
  );
}