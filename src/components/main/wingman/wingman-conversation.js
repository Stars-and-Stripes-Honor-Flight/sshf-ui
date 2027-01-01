'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import visuallyHidden from '@mui/utils/visuallyHidden';

import { useInterpretedSearch } from '@/hooks/use-interpreted-search';
import { structuredSearchPayload } from '@/lib/home-search-parse';
import { notifyHomeSearchHandoff, writeLastHomeSearch } from '@/lib/home-search-last-search';
import { subscribeSessionEnd } from '@/lib/session-end';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { WINGMAN_EMPTY_ANNOUNCER } from '@/lib/wingman-copy';

const WingmanConversationContext = React.createContext(null);

export function assistantFromSearch(search) {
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

export function WingmanConversationProvider({ children }) {
  const handoffSnapshotRef = React.useRef(null);
  const [bookmark, setBookmark] = React.useState(null);
  const [resultCount, setResultCount] = React.useState(0);
  const [draft, setDraft] = React.useState('');
  const [completedTurns, setCompletedTurns] = React.useState([]);
  const [announcerMessage, setAnnouncerMessage] = React.useState('');
  const sessionEpochRef = React.useRef(tokenManager.getSessionEndCount());
  const lastAnnouncedKeyRef = React.useRef('');

  const search = useInterpretedSearch({
    onInterpreted: (data) => {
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

  const resetAnnouncer = React.useCallback(() => {
    lastAnnouncedKeyRef.current = '';
    setAnnouncerMessage('');
  }, []);

  const wipeConversation = React.useCallback(() => {
    sessionEpochRef.current = tokenManager.getSessionEndCount();
    search.reset();
    setDraft('');
    setCompletedTurns([]);
    setBookmark(null);
    setResultCount(0);
    handoffSnapshotRef.current = null;
    resetAnnouncer();
  }, [resetAnnouncer, search]);

  React.useEffect(() => subscribeSessionEnd(wipeConversation), [wipeConversation]);

  React.useEffect(() => {
    if (busy || !search.askedQuestion) {
      return;
    }
    if (search.interpretError || search.searchError) {
      resetAnnouncer();
      return;
    }

    const turnKey = `${search.askedQuestion}:${search.explanation ?? ''}:${search.rows?.length ?? 0}`;
    if (lastAnnouncedKeyRef.current === turnKey) {
      return;
    }

    let message = '';
    if (
      !search.pendingConfirm &&
      Array.isArray(search.rows) &&
      search.rows.length === 0
    ) {
      message = WINGMAN_EMPTY_ANNOUNCER;
    } else if (search.explanation) {
      message = search.explanation;
    }

    if (message) {
      setAnnouncerMessage(message);
      lastAnnouncedKeyRef.current = turnKey;
    }
  }, [
    busy,
    resetAnnouncer,
    search.askedQuestion,
    search.explanation,
    search.interpretError,
    search.pendingConfirm,
    search.rows,
    search.searchError,
  ]);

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

  const runInterpret = React.useCallback(
    (question) => {
      resetAnnouncer();
      void search.runInterpret(question);
    },
    [resetAnnouncer, search]
  );

  const handleSend = React.useCallback(() => {
    const question = draft.trim();
    if (!question || busy) {
      return;
    }
    if (search.askedQuestion && !busy) {
      archiveActiveTurn();
    }
    setDraft('');
    runInterpret(question);
  }, [archiveActiveTurn, busy, draft, runInterpret, search.askedQuestion]);

  const handleNewChat = React.useCallback(() => {
    wipeConversation();
  }, [wipeConversation]);

  const handleViewAllHandoff = React.useCallback(
    (handoff) => {
      const snapshot = handoff ?? handoffSnapshotRef.current;
      if (!snapshot?.request) {
        return false;
      }
      publishHandoff(snapshot);
      return true;
    },
    [publishHandoff]
  );

  const value = React.useMemo(
    () => ({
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
      wipeConversation,
    }),
    [
      archiveActiveTurn,
      bookmark,
      busy,
      completedTurns,
      draft,
      handleNewChat,
      handleSend,
      handleViewAllHandoff,
      resultCount,
      runInterpret,
      search,
      wipeConversation,
    ]
  );

  const contextWithAnnouncer = React.useMemo(
    () => ({ ...value, announcerMessage }),
    [announcerMessage, value]
  );

  return (
    <WingmanConversationContext.Provider value={contextWithAnnouncer}>
      {children}
    </WingmanConversationContext.Provider>
  );
}

export function useWingmanConversation() {
  const value = React.useContext(WingmanConversationContext);
  if (!value) {
    throw new Error('useWingmanConversation must be used within WingmanConversationProvider');
  }
  return value;
}

export function WingmanAnnouncer() {
  const { announcerMessage } = useWingmanConversation();
  return (
    <Box data-testid="wingman-announcer" role="status" aria-live="polite" sx={visuallyHidden}>
      {announcerMessage}
    </Box>
  );
}