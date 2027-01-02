'use client';

import * as React from 'react';

import { api } from '@/lib/api';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { buildInterpretRequest, formatInterpretError } from '@/lib/home-search-interpret';
import { structuredSearchPayload } from '@/lib/home-search-parse';

/**
 * Shared Ask AI / Wingman interpret → structured search flow with seq guards.
 *
 * @param {{
 *   onInterpreted?: (result: object, question: string) => void,
 *   onSearchResult?: (data: object, body: object) => void,
 *   executeStructuredSearch?: (body: object, seq: number) => Promise<void>,
 * }} [options]
 */
export function useInterpretedSearch(options = {}) {
  const onInterpretedRef = React.useRef(options.onInterpreted);
  const onSearchResultRef = React.useRef(options.onSearchResult);
  const executeStructuredSearchRef = React.useRef(options.executeStructuredSearch);
  onInterpretedRef.current = options.onInterpreted;
  onSearchResultRef.current = options.onSearchResult;
  executeStructuredSearchRef.current = options.executeStructuredSearch;

  const seqRef = React.useRef(0);
  const pendingBodyRef = React.useRef(null);

  const [interpreting, setInterpreting] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [explanation, setExplanation] = React.useState(null);
  const [askedQuestion, setAskedQuestion] = React.useState(null);
  const [pendingConfirm, setPendingConfirm] = React.useState(false);
  const [dropped, setDropped] = React.useState([]);
  const [rows, setRows] = React.useState([]);
  const [interpretError, setInterpretError] = React.useState(null);
  const [searchError, setSearchError] = React.useState(null);

  const reset = React.useCallback(() => {
    seqRef.current += 1;
    pendingBodyRef.current = null;
    setInterpreting(false);
    setSearching(false);
    setExplanation(null);
    setAskedQuestion(null);
    setPendingConfirm(false);
    setDropped([]);
    setRows([]);
    setInterpretError(null);
    setSearchError(null);
  }, []);

  const runStructuredSearch = React.useCallback(async (body, seq) => {
    const sessionEndAtStart = tokenManager.getSessionEndCount();
    setSearching(true);
    setSearchError(null);
    try {
      const execute = executeStructuredSearchRef.current;
      if (execute) {
        await execute(body, seq);
      } else {
        const data = await api.postStructuredSearch(body);
        if (seq !== seqRef.current) {
          return;
        }
        if (sessionEndAtStart !== tokenManager.getSessionEndCount()) {
          return;
        }
        onSearchResultRef.current?.(data, body);
        setRows(data.rows ?? []);
      }
    } catch {
      if (seq !== seqRef.current) {
        return;
      }
      setSearchError('Search failed');
    } finally {
      if (seq === seqRef.current) {
        setSearching(false);
      }
    }
  }, []);

  const runInterpret = React.useCallback(
    async (rawQuestion) => {
      const trimmed = String(rawQuestion ?? '').trim();
      if (!trimmed) {
        return;
      }

      const seq = ++seqRef.current;
      setAskedQuestion(trimmed);
      setInterpreting(true);
      setInterpretError(null);
      setSearchError(null);
      setExplanation(null);
      setDropped([]);
      setRows([]);

      try {
        const data = await api.postInterpretSearch(buildInterpretRequest(trimmed));
        if (seq !== seqRef.current) {
          return;
        }

        const structured = data?.structured ?? {};
        const nextTypes = structured.types?.length ? structured.types : undefined;
        const nextConditions = Array.isArray(structured.conditions) ? structured.conditions : [];
        const nextText = typeof structured.text === 'string' ? structured.text : '';
        const nextDropped = Array.isArray(data?.dropped) ? data.dropped : [];

        const normalized = structuredSearchPayload({
          types: nextTypes,
          text: nextText,
          conditions: nextConditions,
        });

        setExplanation(data?.explanation || null);
        setDropped(nextDropped);

        try {
          onInterpretedRef.current?.(data, trimmed);
        } catch {
          // Snapshot handlers must not interrupt the shared interpret flow.
        }

        if (nextDropped.length === 0) {
          setPendingConfirm(false);
          pendingBodyRef.current = null;
          if (normalized.ok) {
            await runStructuredSearch(normalized.body, seq);
          }
        } else {
          setPendingConfirm(true);
          pendingBodyRef.current = normalized.ok ? normalized.body : null;
          setRows([]);
        }
      } catch (error) {
        if (seq !== seqRef.current) {
          return;
        }
        setInterpretError(formatInterpretError(error));
      } finally {
        if (seq === seqRef.current) {
          setInterpreting(false);
        }
      }
    },
    [runStructuredSearch]
  );

  const dismissInterpretError = React.useCallback(() => {
    setInterpretError(null);
  }, []);

  const confirmDroppedSearch = React.useCallback(
    async (bodyOverride) => {
      const body = bodyOverride ?? pendingBodyRef.current;
      if (!body) {
        return;
      }
      setPendingConfirm(false);
      pendingBodyRef.current = null;
      const seq = seqRef.current;
      await runStructuredSearch(body, seq);
    },
    [runStructuredSearch]
  );

  return {
    runInterpret,
    confirmDroppedSearch,
    reset,
    dismissInterpretError,
    interpreting,
    searching,
    explanation,
    askedQuestion,
    pendingConfirm,
    dropped,
    rows,
    interpretError,
    searchError,
  };
}