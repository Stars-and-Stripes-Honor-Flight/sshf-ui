'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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

import { api } from '@/lib/api';
import { isAdhocQueryEnabled } from '@/lib/adhoc-query';
import { decodeHomeSearchState, encodeHomeSearchState, homeSearchPath } from '@/lib/home-search-location';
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
  const searchParams = useSearchParams();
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
  const [needsUpdate, setNeedsUpdate] = React.useState(null);
  const [lastSelector, setLastSelector] = React.useState(null);
  const [lastCatalogVersion, setLastCatalogVersion] = React.useState(null);
  const [lastLimit, setLastLimit] = React.useState(25);

  const [pinnedQuery, setPinnedQuery] = React.useState(null);
  const [activeSaved, setActiveSaved] = React.useState(null);

  const [bookmarkTrail, setBookmarkTrail] = React.useState([undefined]);
  const [bookmarkIndex, setBookmarkIndex] = React.useState(0);
  const [lastBody, setLastBody] = React.useState(null);
  const [responseBookmark, setResponseBookmark] = React.useState(null);
  const [locationReady, setLocationReady] = React.useState(false);
  const savedOnLoad = React.useRef(undefined);
  const cachedOnLoad = React.useRef(null);
  const writtenPath = React.useRef(null);
  if (savedOnLoad.current === undefined) {
    const rawQuery = searchParams?.get?.('q') ?? null;
    savedOnLoad.current = decodeHomeSearchState(rawQuery);
    cachedOnLoad.current = readHomeSearchResults(rawQuery);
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
      catalogPromise.current = api.getSearchCatalog().then((data) => {
        catalogRef.current = data;
        setCatalog(data);
        return data;
      });
    }
    return catalogPromise.current.then((data) => {
      const pending = textRef.current;
      if (pending) {
        applyParseSource(pending, data);
      }
      return data;
    });
  }, [applyParseSource]);

  const handleFocus = () => {
    void ensureCatalog();
  };

  const rememberResults = (request, trail, index, rows, responseBookmark) => {
    const q = encodeHomeSearchState({
      text: textRef.current,
      types: typesRef.current,
      conditions: conditionsRef.current,
      request,
      trail,
      index,
    });
    writeHomeSearchResults(q, { rows, trail, index, responseBookmark });
  };

  const restoreSavedSearch = React.useCallback(async (saved) => {
    const restoredText = saved.text ?? '';
    textRef.current = restoredText;
    setText(restoredText);
    typesRef.current = saved.types;
    setTypes(saved.types);
    const restoredConditions = saved.conditions ?? [];
    conditionsRef.current = restoredConditions;
    setConditions(restoredConditions);
    const cached = cachedOnLoad.current;
    const trail = cached?.trail?.length
      ? cached.trail
      : (saved.trail?.length ? saved.trail : [undefined]);
    const index = cached ? cached.index : (saved.index ?? 0);
    setBookmarkTrail(trail);
    setBookmarkIndex(index);
    if (!saved.request) {
      return;
    }

    const bookmark = trail[index];
    const body = bookmark ? { ...saved.request, bookmark } : { ...saved.request };
    setLastBody(body);
    setLoading(true);
    setResultError(null);
    setNeedsUpdate(null);
    try {
      await ensureCatalog();
      if (cached) {
        setRows(cached.rows);
        setLastLimit(body.limit ?? 25);
        setResponseBookmark(cached.responseBookmark ?? null);
        return;
      }
      const data = await api.postStructuredSearch(body);
      setRows(data.rows ?? []);
      setLastSelector(data.selector ?? null);
      setLastCatalogVersion(data.catalogVersion ?? null);
      setLastLimit(body.limit ?? 25);
      setResponseBookmark(data.bookmark ?? null);
    } catch {
      setResultError('Search failed. Try adjusting your filters or try again later.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [ensureCatalog]);

  React.useEffect(() => {
    if (savedOnLoad.current) {
      void restoreSavedSearch(savedOnLoad.current);
    }
    setLocationReady(true);
  }, [restoreSavedSearch]);

  React.useEffect(() => {
    if (!locationReady || loading) {
      return;
    }
    const path = homeSearchPath({
      text,
      types,
      conditions,
      request: lastBody,
      trail: bookmarkTrail,
      index: bookmarkIndex,
    });
    if (path === paths.home && writtenPath.current == null) {
      writtenPath.current = paths.home;
      return;
    }
    if (path === writtenPath.current) {
      return;
    }
    writtenPath.current = path;
    router.replace(path, { scroll: false });
  }, [
    locationReady,
    loading,
    text,
    types,
    conditions,
    lastBody,
    bookmarkTrail,
    bookmarkIndex,
    router,
  ]);

  const handleTextChange = (event) => {
    const value = event.target.value;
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

  const built = React.useMemo(() => {
    if (!catalog) {
      return { ok: true, body: { text, limit: 25 } };
    }
    return buildStructuredRequest({ types, text, conditions }, catalog);
  }, [catalog, types, text, conditions]);

  const searchDisabled = !built.ok || loading;

  const runSearch = async (bodyOverride) => {
    const cat = await ensureCatalog();
    setResultError(null);
    setNeedsUpdate(null);

    if (activeSaved) {
      const validation = validateSavedSearch(activeSaved, cat);
      if (!validation.valid) {
        setNeedsUpdate(validation);
        setLastBody({});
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
          setLastBody({});
          setRows([]);
          return;
        }
        body = pinnedQuery;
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

    setLoading(true);
    setLastBody(body);
    setBookmarkTrail([undefined]);
    setBookmarkIndex(0);

    try {
      const data = await api.postStructuredSearch(body);
      const nextRows = data.rows ?? [];
      const nextBookmark = data.bookmark ?? null;
      setRows(nextRows);
      setLastSelector(data.selector ?? null);
      setLastCatalogVersion(data.catalogVersion ?? null);
      setLastLimit(body.limit ?? 25);
      setResponseBookmark(nextBookmark);
      rememberResults(body, [undefined], 0, nextRows, nextBookmark);
    } catch (error) {
      if (error?.status === 400 && activeSaved) {
        setNeedsUpdate({
          valid: false,
          needsUpdate: true,
          reason: 'This saved search needs update.',
        });
        setLastBody({});
        setRows([]);
      } else {
        setResultError('Search failed. Try adjusting your filters or try again later.');
        setRows([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const runSearchWithBookmark = async (bookmark, trail, index) => {
    if (!lastBody) {
      return;
    }
    setLoading(true);
    setResultError(null);
    try {
      const body = { ...lastBody, bookmark };
      const data = await api.postStructuredSearch(body);
      const nextRows = data.rows ?? [];
      const nextBookmark = data.bookmark ?? null;
      setRows(nextRows);
      setResponseBookmark(nextBookmark);
      setLastSelector(data.selector ?? lastSelector);
      rememberResults(lastBody, trail, index, nextRows, nextBookmark);
    } catch (error) {
      setResultError('Search failed. Try adjusting your filters or try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    void runSearch();
  };

  const handleNext = () => {
    if (!responseBookmark) {
      return;
    }
    const nextTrail = bookmarkTrail.slice(0, bookmarkIndex + 1);
    nextTrail.push(responseBookmark);
    setBookmarkTrail(nextTrail);
    const nextIndex = bookmarkIndex + 1;
    setBookmarkIndex(nextIndex);
    void runSearchWithBookmark(responseBookmark, nextTrail, nextIndex);
  };

  const handlePrevious = () => {
    if (bookmarkIndex <= 0) {
      return;
    }
    const prevIndex = bookmarkIndex - 1;
    setBookmarkIndex(prevIndex);
    void runSearchWithBookmark(bookmarkTrail[prevIndex], bookmarkTrail, prevIndex);
  };

  const openLoadDialog = async () => {
    await ensureCatalog();
    initializeSearchesIfEmpty();
    setSavedList(getSavedSearches());
    setLoadOpen(true);
  };

  const handleLoad = async (saved) => {
    await ensureCatalog();
    setLoadOpen(false);
    setActiveSaved(saved);
    setPinnedQuery(saved.query);
    setTypes(saved.query.types);
    const loadedConditions = saved.query.conditions ?? [];
    setConditions(loadedConditions);
    conditionsRef.current = loadedConditions;
    if (saved.query.types) {
      typesRef.current = saved.query.types;
    }
    const loadedText = saved.text ?? '';
    setText(loadedText);
    textRef.current = loadedText;
    setNeedsUpdate(null);
    setResultError(null);
    setRows([]);
  };

  const handleDeleteSaved = (name) => {
    if (!window.confirm(`Delete saved search "${name}"?`)) {
      return;
    }
    const next = deleteSearch(name);
    setSavedList(next);
  };

  const handleSave = (name) => {
    const request = pinnedQuery ?? built.body ?? { text, limit: 25 };
    saveSearch(name, {
      text,
      query: request,
      selector: lastSelector,
      catalogVersion: lastCatalogVersion,
    });
    setSaveOpen(false);
  };

  const handleClear = () => {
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
    setBookmarkTrail([undefined]);
    setBookmarkIndex(0);
    setResponseBookmark(null);
    clearHomeSearchResults();
  };

  const handleEditNeedsUpdate = () => {
    if (!activeSaved) {
      return;
    }
    setTypes(activeSaved.query.types);
    setConditions(activeSaved.query.conditions ?? []);
    const editText = activeSaved.text ?? '';
    setText(editText);
    textRef.current = editText;
    setPinnedQuery(null);
    setNeedsUpdate(null);
  };

  const handleShowQuery = () => {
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
    if (event.key === 'Enter' && current?.getAttribute('href')) {
      event.preventDefault();
      router.push(current.getAttribute('href'));
    }
  };

  const openAddFilter = async () => {
    await ensureCatalog();
    setFilterOpen(true);
  };

  const handleAddFilter = (condition) => {
    setConditions((prev) => {
      const next = [...prev, condition];
      conditionsRef.current = next;
      return next;
    });
    setPinnedQuery(null);
    setActiveSaved(null);
  };

  const deleteType = () => {
    setTypes(undefined);
    setPinnedQuery(null);
  };

  const deleteConditionAt = (index) => {
    setConditions((prev) => {
      const next = prev.filter((_, i) => i !== index);
      conditionsRef.current = next;
      return next;
    });
    setPinnedQuery(null);
  };

  const helperText =
    built.ok || !built.reasons
      ? ''
      : built.reasons.find((reason) => /word/i.test(reason)) ?? built.reasons[0];

  const hasSearched = lastBody !== null;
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
                    onDelete={deleteType}
                  />
                ))}
                {conditions
                  .filter(
                    (condition) =>
                      !catalogForUi
                      || catalogForUi.fields.some((field) => field.field === condition.field)
                  )
                  .map((condition, index) => (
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

              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Button variant="contained" disabled={searchDisabled} onClick={handleSearch}>
                  Search
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => {
                    void ensureCatalog().then(() => setFilterOpen(true));
                  }}
                >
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
                adhocEnabled={adhocEnabled}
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