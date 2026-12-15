'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import FormHelperText from '@mui/material/FormHelperText';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';

import { ErrorState } from '@/components/core/error-state';
import { api } from '@/lib/api';
import { apiErrorMessage } from '@/lib/api-error';
import { isAdhocQueryEnabled } from '@/lib/adhoc-query';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import {
  clearLastHomeSearch,
  readLastHomeSearch,
  serializeHomeSearch,
  writeLastHomeSearch,
} from '@/lib/home-search-last-search';
import {
  clearHomeSearchResults,
  readHomeSearchResults,
  writeHomeSearchResults,
} from '@/lib/home-search-results-cache';
import {
  buildStructuredRequest,
  formatConditionChipLabel,
  formatTypeChipLabel,
  partitionSearchDraft,
  structuredSearchPayload,
  validateSavedSearch,
} from '@/lib/home-search-parse';
import {
  deleteSearch,
  getSavedSearches,
  initializeSearchesIfEmpty,
  saveSearch,
} from '@/lib/home-search-storage';
import { saveLastQuery } from '@/lib/query-storage';
import { paths } from '@/paths';

import { HomeSearchFilterDialog } from '@/components/main/overview/home-search-filter-dialog';
import { HomeSearchResults } from '@/components/main/overview/home-search-results';
import {
  HomeLoadSearchDialog,
  HomeSaveSearchDialog,
} from '@/components/main/overview/home-saved-searches-dialog';

function mergeConditions(existing, added) {
  const next = [...existing];
  for (const condition of added) {
    const duplicate = next.some(
      (item) =>
        item.field === condition.field
        && item.op === condition.op
        && JSON.stringify(item.value) === JSON.stringify(condition.value)
    );
    if (!duplicate) {
      next.push(condition);
    }
  }
  return next;
}

export function HomeSearch() {
  const router = useRouter();
  const adhocEnabled = isAdhocQueryEnabled();
  const resultsRef = React.useRef(null);

  const [catalog, setCatalog] = React.useState(null);
  const catalogRef = React.useRef(null);
  const catalogPromise = React.useRef(null);

  const [text, setText] = React.useState('');
  const [types, setTypes] = React.useState(undefined);
  const [conditions, setConditions] = React.useState([]);
  const typesRef = React.useRef(types);
  const textRef = React.useRef(text);
  const conditionsRef = React.useRef(conditions);
  typesRef.current = types;
  textRef.current = text;
  conditionsRef.current = conditions;

  const [filterOpen, setFilterOpen] = React.useState(false);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [loadOpen, setLoadOpen] = React.useState(false);
  const [savedList, setSavedList] = React.useState([]);

  const [loading, setLoading] = React.useState(false);
  const [rows, setRows] = React.useState([]);
  const [resultError, setResultError] = React.useState(null);
  const [catalogError, setCatalogError] = React.useState(null);
  const [needsUpdate, setNeedsUpdate] = React.useState(null);
  const [lastSelector, setLastSelector] = React.useState(null);
  const [lastCatalogVersion, setLastCatalogVersion] = React.useState(null);
  const [lastLimit, setLastLimit] = React.useState(25);

  const [pinnedQuery, setPinnedQuery] = React.useState(null);
  const [activeSaved, setActiveSaved] = React.useState(null);

  const [bookmarkTrail, setBookmarkTrail] = React.useState([undefined]);
  const [bookmarkIndex, setBookmarkIndex] = React.useState(0);
  const [lastBody, setLastBody] = React.useState(null);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [responseBookmark, setResponseBookmark] = React.useState(null);
  const requestSeqRef = React.useRef(0);
  const lastQuerySnapshotRef = React.useRef({ text: '', types: undefined, conditions: [] });
  const restoredOnLoad = React.useRef(undefined);
  const cachedOnLoad = React.useRef(null);
  if (restoredOnLoad.current === undefined) {
    const saved = readLastHomeSearch();
    restoredOnLoad.current = saved;
    const key = serializeHomeSearch(saved);
    cachedOnLoad.current = key ? readHomeSearchResults(key) : null;
  }

  const applyParseSource = React.useCallback((rawInput, cat, { flush = false } = {}) => {
    const draft = partitionSearchDraft(rawInput, cat, { flush, types: typesRef.current });
    if (draft.types) {
      typesRef.current = draft.types;
      setTypes(draft.types);
    }
    if (draft.conditions.length > 0) {
      const nextConditions = mergeConditions(conditionsRef.current, draft.conditions);
      conditionsRef.current = nextConditions;
      setConditions(nextConditions);
    }
    textRef.current = draft.remainder;
    setText(draft.remainder);
    return draft;
  }, []);

  const ensureCatalog = React.useCallback(async () => {
    if (catalogRef.current) {
      return catalogRef.current;
    }
    if (!catalogPromise.current) {
      catalogPromise.current = api
        .getSearchCatalog()
        .then((data) => {
          catalogRef.current = data;
          setCatalog(data);
          setCatalogError(null);
          return data;
        })
        .catch((error) => {
          catalogPromise.current = null;
          throw error;
        });
    }
    return catalogPromise.current;
  }, []);

  const handleFocus = () => {
    void ensureCatalog()
      .then((data) => {
        const pending = textRef.current;
        if (pending && !pinnedQuery) {
          applyParseSource(pending, data);
        }
      })
      .catch(() => {});
  };

  const rememberResults = (request, trail, index, resultRows, nextBookmark, snapshot, sessionEndCount) => {
    // A search that resolves after the session ended must not re-create the cache.
    if (sessionEndCount !== tokenManager.getSessionEndCount()) {
      return;
    }
    const source = snapshot ?? lastQuerySnapshotRef.current;
    const state = {
      text: source.text,
      types: source.types,
      conditions: source.conditions,
      request,
      trail,
      index,
    };
    writeLastHomeSearch(state);
    const key = serializeHomeSearch(state);
    writeHomeSearchResults(key, { rows: resultRows, trail, index, responseBookmark: nextBookmark });
  };

  React.useEffect(() => {
    const saved = restoredOnLoad.current;
    if (!saved) {
      return undefined;
    }
    let cancelled = false;
    const restoreSeq = requestSeqRef.current;

    const restoredText = saved.text ?? '';
    const restoredTypes = saved.types?.length ? saved.types : undefined;
    const restoredConditions = saved.conditions ?? [];
    textRef.current = restoredText;
    setText(restoredText);
    if (restoredTypes) {
      typesRef.current = restoredTypes;
      setTypes(restoredTypes);
    }
    conditionsRef.current = restoredConditions;
    setConditions(restoredConditions);
    lastQuerySnapshotRef.current = {
      text: restoredText,
      types: restoredTypes,
      conditions: restoredConditions,
    };

    (async () => {
      try {
        await ensureCatalog();
      } catch {
        // Chip labels fall back to the field name. The search is not run.
      }
      if (cancelled || requestSeqRef.current !== restoreSeq) {
        return;
      }
      const cached = cachedOnLoad.current;
      if (!cached) {
        return;
      }
      const trail = cached.trail?.length ? cached.trail : [undefined];
      const index = cached.index ?? 0;
      setBookmarkTrail(trail);
      setBookmarkIndex(index);
      if (saved.request) {
        setLastBody(saved.request);
        setLastLimit(saved.request.limit ?? 25);
        setHasSearched(true);
      }
      setRows(cached.rows);
      setResponseBookmark(cached.responseBookmark ?? null);
    })();

    return () => {
      cancelled = true;
    };
  }, [ensureCatalog]);

  const handleTextChange = (event) => {
    const value = event.target.value;
    requestSeqRef.current += 1;
    setPinnedQuery(null);
    setActiveSaved(null);
    setNeedsUpdate(null);
    textRef.current = value;
    const cat = catalogRef.current;
    if (cat) {
      applyParseSource(value, cat);
    } else {
      setText(value);
    }
  };

  const built = React.useMemo(
    () => buildStructuredRequest({ types, text, conditions }, catalog),
    [catalog, types, text, conditions]
  );

  const searchDisabled = !built.ok || loading;

  const runSearch = async (bodyOverride) => {
    const seq = ++requestSeqRef.current;
    setResultError(null);
    setNeedsUpdate(null);

    let cat;
    try {
      cat = await ensureCatalog();
    } catch {
      if (seq !== requestSeqRef.current) {
        return;
      }
      setHasSearched(true);
      setResultError('Search failed. Try adjusting your filters or try again later.');
      setRows([]);
      return;
    }

    if (seq !== requestSeqRef.current) {
      return;
    }

    if (activeSaved) {
      const validation = validateSavedSearch(activeSaved, cat);
      if (!validation.valid) {
        setNeedsUpdate(validation);
        setHasSearched(true);
        setRows([]);
        return;
      }
    }

    let body = bodyOverride;
    if (!body) {
      if (pinnedQuery) {
        const validation = validateSavedSearch(
          { name: 'active', text, query: pinnedQuery, catalogVersion: lastCatalogVersion },
          cat
        );
        if (!validation.valid) {
          setNeedsUpdate(validation);
          setHasSearched(true);
          setRows([]);
          return;
        }
        const normalized = structuredSearchPayload(pinnedQuery);
        if (!normalized.ok) {
          setNeedsUpdate({
            valid: false,
            needsUpdate: true,
            reason: normalized.reasons[0] ?? 'This saved search needs update.',
          });
          setHasSearched(true);
          setRows([]);
          return;
        }
        body = normalized.body;
      } else {
        applyParseSource(textRef.current, cat, { flush: true });
        const request = buildStructuredRequest(
          {
            types: typesRef.current,
            text: textRef.current,
            conditions: conditionsRef.current,
          },
          cat
        );
        if (!request.ok) {
          return;
        }
        body = request.body;
      }
    }

    const snapshot = {
      text: textRef.current,
      types: typesRef.current,
      conditions: conditionsRef.current,
    };
    lastQuerySnapshotRef.current = snapshot;

    setLoading(true);
    setLastBody(body);
    setHasSearched(true);
    setBookmarkTrail([undefined]);
    setBookmarkIndex(0);
    writeLastHomeSearch({
      ...snapshot,
      request: body,
      trail: [undefined],
      index: 0,
    });

    const sessionEndCount = tokenManager.getSessionEndCount();
    try {
      const data = await api.postStructuredSearch(body);
      if (seq !== requestSeqRef.current) {
        return;
      }
      const nextRows = data.rows ?? [];
      const nextBookmark = data.bookmark ?? null;
      setRows(nextRows);
      setLastSelector(data.selector ?? null);
      setLastCatalogVersion(data.catalogVersion ?? null);
      setLastLimit(body.limit ?? 25);
      setResponseBookmark(nextBookmark);
      rememberResults(body, [undefined], 0, nextRows, nextBookmark, snapshot, sessionEndCount);
    } catch (error) {
      if (seq !== requestSeqRef.current) {
        return;
      }
      if (error?.status === 400 && activeSaved) {
        setNeedsUpdate({
          valid: false,
          needsUpdate: true,
          reason: 'This saved search needs update.',
        });
        setHasSearched(true);
        setRows([]);
      } else {
        setResultError('Search failed. Try adjusting your filters or try again later.');
        setRows([]);
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const runSearchWithBookmark = async (bookmark, trail, index) => {
    if (!lastBody) {
      return;
    }
    const normalized = structuredSearchPayload(lastBody, bookmark);
    if (!normalized.ok) {
      setResultError(normalized.reasons[0] ?? 'Search failed. Try adjusting your filters or try again later.');
      return;
    }
    const seq = ++requestSeqRef.current;
    const snapshot = lastQuerySnapshotRef.current;
    setLoading(true);
    setResultError(null);
    const sessionEndCount = tokenManager.getSessionEndCount();
    try {
      const body = normalized.body;
      const data = await api.postStructuredSearch(body);
      if (seq !== requestSeqRef.current) {
        return;
      }
      const nextRows = data.rows ?? [];
      const nextBookmark = data.bookmark ?? null;
      setBookmarkTrail(trail);
      setBookmarkIndex(index);
      setRows(nextRows);
      setResponseBookmark(nextBookmark);
      setLastSelector(data.selector ?? lastSelector);
      rememberResults(lastBody, trail, index, nextRows, nextBookmark, snapshot, sessionEndCount);
    } catch {
      if (seq !== requestSeqRef.current) {
        return;
      }
      setResultError('Search failed. Try adjusting your filters or try again later.');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const handleSearch = () => {
    void runSearch();
  };

  const handleNext = () => {
    if (loading || !responseBookmark) {
      return;
    }
    const nextTrail = bookmarkTrail.slice(0, bookmarkIndex + 1);
    nextTrail.push(responseBookmark);
    const nextIndex = bookmarkIndex + 1;
    void runSearchWithBookmark(responseBookmark, nextTrail, nextIndex);
  };

  const handlePrevious = () => {
    if (loading || bookmarkIndex <= 0) {
      return;
    }
    const prevIndex = bookmarkIndex - 1;
    void runSearchWithBookmark(bookmarkTrail[prevIndex], bookmarkTrail, prevIndex);
  };

  const openLoadDialog = async () => {
    try {
      await ensureCatalog();
    } catch (error) {
      setCatalogError(apiErrorMessage(error, "Couldn't load search fields. Try again."));
      return;
    }
    initializeSearchesIfEmpty();
    setSavedList(getSavedSearches());
    setLoadOpen(true);
  };

  const handleLoad = async (saved) => {
    try {
      await ensureCatalog();
    } catch (error) {
      setCatalogError(apiErrorMessage(error, "Couldn't load search fields. Try again."));
      return;
    }
    requestSeqRef.current += 1;
    setLoadOpen(false);
    setActiveSaved(saved);
    setPinnedQuery(saved.query);
    setTypes(saved.query.types);
    typesRef.current = saved.query.types;
    const loadedConditions = saved.query.conditions ?? [];
    setConditions(loadedConditions);
    conditionsRef.current = loadedConditions;
    const loadedText = saved.text ?? '';
    setText(loadedText);
    textRef.current = loadedText;
    setNeedsUpdate(null);
    setResultError(null);
    setRows([]);
    setLoading(false);
  };

  const handleDeleteSaved = (name) => {
    if (!window.confirm(`Delete saved search "${name}"?`)) {
      return;
    }
    const next = deleteSearch(name);
    setSavedList(next);
  };

  const handleSave = (name) => {
    const request = pinnedQuery ?? lastBody ?? built.body ?? { types: ['Veteran', 'Guardian'], text, limit: 25 };
    const savedText = pinnedQuery ? text : lastBody ? lastQuerySnapshotRef.current.text : text;
    saveSearch(name, {
      text: savedText,
      query: request,
      selector: lastSelector,
      catalogVersion: lastCatalogVersion,
    });
    setSaveOpen(false);
  };

  const handleClear = () => {
    requestSeqRef.current += 1;
    lastQuerySnapshotRef.current = { text: '', types: undefined, conditions: [] };
    setLoading(false);
    setText('');
    textRef.current = '';
    setTypes(undefined);
    typesRef.current = undefined;
    setConditions([]);
    conditionsRef.current = [];
    setPinnedQuery(null);
    setActiveSaved(null);
    setRows([]);
    setResultError(null);
    setNeedsUpdate(null);
    setLastBody(null);
    setLastSelector(null);
    setLastCatalogVersion(null);
    setHasSearched(false);
    setBookmarkTrail([undefined]);
    setBookmarkIndex(0);
    setResponseBookmark(null);
    clearLastHomeSearch();
    clearHomeSearchResults();
  };

  const handleEditNeedsUpdate = () => {
    if (!activeSaved) {
      return;
    }
    requestSeqRef.current += 1;
    const editTypes = activeSaved.query.types;
    const editConditions = activeSaved.query.conditions ?? [];
    const editText = activeSaved.text ?? '';
    typesRef.current = editTypes;
    setTypes(editTypes);
    conditionsRef.current = editConditions;
    setConditions(editConditions);
    textRef.current = editText;
    setText(editText);
    setPinnedQuery(null);
    setActiveSaved(null);
    setNeedsUpdate(null);
    setHasSearched(false);
  };

  const handleShowQuery = () => {
    if (!lastSelector) {
      return;
    }
    saveLastQuery({ selector: lastSelector, limit: lastLimit });
    router.push(paths.main.tools.query);
  };

  const handleResultsKeyDown = (event) => {
    const container = resultsRef.current;
    if (!container) {
      return;
    }
    const links = [...container.querySelectorAll('a[href]')];
    const current = document.activeElement;
    const index = links.indexOf(current);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = links[Math.min(index + 1, links.length - 1)];
      next?.focus();
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = links[Math.max(index - 1, 0)];
      prev?.focus();
    }
    if (
      event.key === 'Enter'
      && !event.metaKey
      && !event.ctrlKey
      && !event.shiftKey
      && !event.altKey
      && current?.getAttribute('href')
    ) {
      event.preventDefault();
      router.push(current.getAttribute('href'));
    }
  };

  const openAddFilter = async () => {
    try {
      await ensureCatalog();
      setFilterOpen(true);
    } catch (error) {
      setCatalogError(apiErrorMessage(error, "Couldn't load search fields. Try again."));
    }
  };

  const handleAddFilter = (condition) => {
    requestSeqRef.current += 1;
    setConditions((prev) => {
      const next = [...prev, condition];
      conditionsRef.current = next;
      return next;
    });
    setPinnedQuery(null);
    setActiveSaved(null);
  };

  const deleteType = (typeToRemove) => {
    requestSeqRef.current += 1;
    setTypes((prev) => {
      const remaining = (prev ?? []).filter((entry) => entry !== typeToRemove);
      const next = remaining.length > 0 ? remaining : undefined;
      typesRef.current = next;
      return next;
    });
    setPinnedQuery(null);
    setActiveSaved(null);
  };

  const deleteConditionAt = (index) => {
    requestSeqRef.current += 1;
    setConditions((prev) => {
      const next = prev.filter((_, i) => i !== index);
      conditionsRef.current = next;
      return next;
    });
    setPinnedQuery(null);
    setActiveSaved(null);
  };

  const helperText =
    built.ok || !built.reasons
      ? ''
      : built.reasons.find((reason) => /word/i.test(reason)) ?? built.reasons[0];

  const catalogForUi = catalogRef.current ?? catalog;

  return (
    <Card component="section" aria-label="Record search">
      <CardContent>
        <Stack spacing={2}>
          <Typography component="h2" variant="h6" sx={{ fontWeight: 600 }}>
            Search
          </Typography>

          <Box component="form" role="search" onSubmit={(event) => event.preventDefault()}>
            <Stack spacing={1.5}>
              <Stack direction="row" flexWrap="wrap" gap={1} sx={{ alignItems: 'center' }}>
                {types?.map((type) => (
                  <Chip
                    key={type}
                    label={formatTypeChipLabel(type)}
                    onDelete={() => deleteType(type)}
                  />
                ))}
                {conditions
                  .map((condition, index) => ({ condition, index }))
                  .filter(
                    ({ condition }) =>
                      !catalogForUi
                      || (!pinnedQuery && !needsUpdate)
                      || catalogForUi.fields.some((field) => field.field === condition.field)
                  )
                  .map(({ condition, index }) => (
                    <Chip
                      key={`${condition.field}-${index}`}
                      label={
                        catalogForUi
                          ? formatConditionChipLabel(condition, catalogForUi)
                          : condition.field
                      }
                      onDelete={() => deleteConditionAt(index)}
                    />
                  ))}
              </Stack>

              <OutlinedInput
                fullWidth
                placeholder="Search veterans and guardians…"
                inputProps={{ 'aria-label': 'Search veterans and guardians' }}
                value={text}
                onChange={handleTextChange}
                onFocus={handleFocus}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !searchDisabled) {
                    event.preventDefault();
                    handleSearch();
                  }
                }}
                startAdornment={
                  <InputAdornment position="start">
                    <MagnifyingGlassIcon />
                  </InputAdornment>
                }
              />

              {helperText ? <FormHelperText error>{helperText}</FormHelperText> : null}
              {catalogError ? <ErrorState message={catalogError} /> : null}

              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Button variant="contained" disabled={searchDisabled} onClick={handleSearch}>
                  Search
                </Button>
                <Button variant="outlined" onClick={handleClear}>
                  Clear search
                </Button>
                <Button variant="outlined" onClick={() => void openAddFilter()}>
                  Add filter
                </Button>
                <Button variant="outlined" onClick={() => void openLoadDialog()}>
                  Load Search
                </Button>
                {rows.length > 0 && !loading ? (
                  <Button variant="outlined" onClick={() => setSaveOpen(true)}>
                    Save Search
                  </Button>
                ) : null}
              </Stack>
            </Stack>
          </Box>

          {hasSearched && (
            <Box ref={resultsRef} onKeyDown={handleResultsKeyDown} tabIndex={-1}>
              <HomeSearchResults
                loading={loading}
                error={resultError}
                needsUpdate={needsUpdate}
                onEditNeedsUpdate={handleEditNeedsUpdate}
                rows={rows}
                onClear={handleClear}
                onNext={handleNext}
                onPrevious={handlePrevious}
                hasNext={Boolean(responseBookmark)}
                hasPrevious={bookmarkIndex > 0}
                adhocEnabled={adhocEnabled && Boolean(lastSelector)}
                onShowQuery={handleShowQuery}
              />
            </Box>
          )}
        </Stack>
      </CardContent>

      <HomeSearchFilterDialog
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        catalog={catalogForUi}
        types={types}
        onAdd={handleAddFilter}
      />

      <HomeSaveSearchDialog open={saveOpen} onClose={() => setSaveOpen(false)} onSave={handleSave} />

      <HomeLoadSearchDialog
        open={loadOpen}
        onClose={() => setLoadOpen(false)}
        searches={savedList}
        onLoad={handleLoad}
        onDelete={handleDeleteSaved}
      />
    </Card>
  );
}