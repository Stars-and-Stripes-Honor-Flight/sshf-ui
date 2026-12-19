'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { useTheme } from '@mui/material/styles';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { PencilSimple as PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr/PencilSimple';

const RosterClickToEditContext = React.createContext(null);
const EMPTY_CELL_SNAPSHOT = Object.freeze({
  isActive: false,
  pending: false,
  hasOptimistic: false,
  optimistic: undefined,
  activation: null,
  readOnly: false,
});

export function rosterCellKey(personId, personType, columnId) {
  return `${personType}:${personId}:${columnId}`;
}

export function rosterCellAriaLabel(fieldLabel, personName, displayValue, placeholder = '—') {
  const value = displayValue == null || String(displayValue).trim() === '' ? placeholder : String(displayValue);
  return `${fieldLabel} for ${personName}: ${value}`;
}

export function rosterPersonName(person) {
  return `${person?.name_first ?? ''} ${person?.name_last ?? ''}`.trim() || 'person';
}

export function useRosterClickToEdit() {
  return React.useContext(RosterClickToEditContext);
}

export function useRosterClickToEditCell(cellKey) {
  const ctx = useRosterClickToEdit();
  const store = ctx?.store;
  const subscribe = React.useCallback(
    (onStoreChange) => {
      if (!store || !cellKey) {
        return () => {};
      }
      return store.subscribe(cellKey, onStoreChange);
    },
    [store, cellKey]
  );
  const getSnapshot = React.useCallback(() => {
    if (!store || !cellKey) {
      return EMPTY_CELL_SNAPSHOT;
    }
    return store.getCellSnapshot(cellKey);
  }, [store, cellKey]);

  return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

function findCellRoot(cellKey) {
  if (typeof document === 'undefined' || !cellKey) {
    return null;
  }
  return listCellRoots().find((node) => node.getAttribute('data-roster-cell') === cellKey) ?? null;
}

function listCellRoots() {
  if (typeof document === 'undefined') {
    return [];
  }
  return Array.from(document.querySelectorAll('[data-roster-cell]'));
}

function focusCell(cellKey) {
  const root = findCellRoot(cellKey);
  if (!(root instanceof HTMLElement)) {
    return;
  }
  const target = root.matches('button, input, textarea, [role="combobox"]')
    ? root
    : root.querySelector('button, input, textarea, [role="combobox"]');
  if (target instanceof HTMLElement) {
    target.focus();
  }
}


export function rosterCellKeyFromPoint(clientX, clientY, fallbackTarget) {
  if (typeof document !== 'undefined' && typeof document.elementsFromPoint === 'function') {
    try {
      for (const node of document.elementsFromPoint(clientX, clientY) ?? []) {
        const root = node instanceof Element ? node.closest('[data-roster-cell]') : null;
        const key = root?.getAttribute('data-roster-cell');
        if (key) {
          return key;
        }
      }
    } catch {
      // jsdom and axe-core may stub elementsFromPoint without a working implementation.
    }
  }
  const fallbackRoot =
    fallbackTarget instanceof Element ? fallbackTarget.closest('[data-roster-cell]') : null;
  return fallbackRoot?.getAttribute('data-roster-cell') ?? null;
}

function createRosterClickToEditStore() {
  let activeCellKey = null;
  let activation = { source: 'pointer', openSelect: false };
  let readOnly = false;
  let pendingKey = null;
  let focusKey = null;
  const focusListeners = new Set();
  const scrollTargetListeners = new Set();
  const scrollListeners = new Set();
  const activeListeners = new Set();
  let traversalCellKeys = [];
  let pendingTabNavigation = null;
  const optimistic = Object.create(null);
  const baselines = Object.create(null);
  const pendingSaves = Object.create(null);
  const listeners = new Map();
  const snapshots = new Map();

  const emit = (keys) => {
    const unique = new Set(keys.filter(Boolean));
    unique.forEach((key) => {
      snapshots.delete(key);
      listeners.get(key)?.forEach((listener) => listener());
    });
  };

  const emitAll = () => {
    snapshots.clear();
    listeners.forEach((set) => {
      set.forEach((listener) => listener());
    });
  };

  const emitFocus = () => {
    focusListeners.forEach((listener) => listener());
  };

  const notifyScrollTarget = (key) => {
    if (!key) {
      return;
    }
    scrollTargetListeners.forEach((listener) => listener(key));
  };

  const notifyScroll = () => {
    scrollListeners.forEach((listener) => listener());
  };

  const notifyActive = () => {
    activeListeners.forEach((listener) => listener());
  };

  const store = {
    subscribe(cellKey, listener) {
      if (!listeners.has(cellKey)) {
        listeners.set(cellKey, new Set());
      }
      listeners.get(cellKey).add(listener);
      return () => {
        const set = listeners.get(cellKey);
        if (!set) {
          return;
        }
        set.delete(listener);
        if (set.size === 0) {
          listeners.delete(cellKey);
        }
      };
    },
    getCellSnapshot(cellKey) {
      const cached = snapshots.get(cellKey);
      if (cached) {
        return cached;
      }
      const snapshot = {
        isActive: activeCellKey === cellKey,
        pending: Boolean(pendingSaves[cellKey]),
        hasOptimistic: Object.prototype.hasOwnProperty.call(optimistic, cellKey),
        optimistic: optimistic[cellKey],
        activation: activeCellKey === cellKey ? activation : null,
        readOnly,
      };
      snapshots.set(cellKey, snapshot);
      return snapshot;
    },
    getActiveCellKey() {
      return activeCellKey;
    },
    getActivation() {
      return activation;
    },
    subscribeFocus(listener) {
      focusListeners.add(listener);
      return () => {
        focusListeners.delete(listener);
      };
    },
    getFocusKey() {
      return focusKey;
    },
    clearFocusKey() {
      if (!focusKey) {
        return;
      }
      focusKey = null;
      emitFocus();
    },
    subscribeScrollTarget(listener) {
      scrollTargetListeners.add(listener);
      return () => {
        scrollTargetListeners.delete(listener);
      };
    },
    subscribeScroll(listener) {
      scrollListeners.add(listener);
      return () => {
        scrollListeners.delete(listener);
      };
    },
    notifyScroll() {
      notifyScroll();
    },
    subscribeActive(listener) {
      activeListeners.add(listener);
      return () => {
        activeListeners.delete(listener);
      };
    },
    setTraversalCellKeys(keys) {
      traversalCellKeys = Array.isArray(keys) ? keys : [];
    },
    getPendingTabNavigation() {
      return pendingTabNavigation;
    },
    clearPendingTabNavigation() {
      pendingTabNavigation = null;
    },
    resetViewState() {
      activeCellKey = null;
      activation = { source: 'pointer', openSelect: false };
      pendingKey = null;
      focusKey = null;
      pendingTabNavigation = null;
      snapshots.clear();
      emitAll();
      emitFocus();
      notifyActive();
    },
    resetFlightState() {
      store.resetViewState();
      Object.keys(optimistic).forEach((key) => {
        delete optimistic[key];
      });
      Object.keys(baselines).forEach((key) => {
        delete baselines[key];
      });
      Object.keys(pendingSaves).forEach((key) => {
        delete pendingSaves[key];
      });
      emitAll();
    },
    setReadOnly(nextReadOnly) {
      if (readOnly === nextReadOnly) {
        return;
      }
      readOnly = nextReadOnly;
      pendingKey = null;
      activeCellKey = null;
      focusKey = null;
      emitAll();
      emitFocus();
    },
    notePending(key) {
      pendingKey = key;
    },
    activate(key, options = {}) {
      const previous = activeCellKey;
      pendingKey = null;
      focusKey = null;
      const source = options.source ?? 'pointer';
      activation = {
        source,
        openSelect: options.openSelect ?? source !== 'tab',
      };
      activeCellKey = key;
      emit([previous, key]);
      emitFocus();
      notifyActive();
      notifyScrollTarget(key);
    },
    deactivate(options = {}) {
      const current = activeCellKey;
      const pending = pendingKey;
      pendingKey = null;

      if (pending && pending !== current) {
        activation = { source: 'pointer', openSelect: true };
        activeCellKey = pending;
        emit([current, pending]);
        notifyActive();
        return;
      }

      activeCellKey = null;
      if (options.focusKey) {
        focusKey = options.focusKey;
      } else if (options.restoreFocus !== false && current) {
        focusKey = current;
      } else {
        focusKey = null;
      }
      emit([current]);
      emitFocus();
      notifyActive();
      if (focusKey) {
        notifyScrollTarget(focusKey);
      }
    },
    moveToAdjacentCell(direction) {
      const current = activeCellKey;
      const roots = listCellRoots();
      const domIndex = roots.findIndex((node) => node.getAttribute('data-roster-cell') === current);
      const domNext = domIndex < 0 ? null : direction < 0 ? roots[domIndex - 1] : roots[domIndex + 1];
      let nextKey = domNext?.getAttribute('data-roster-cell') ?? null;

      if (!nextKey && traversalCellKeys.length > 0 && current) {
        const orderIndex = traversalCellKeys.indexOf(current);
        if (orderIndex >= 0) {
          const nextOrderIndex = direction < 0 ? orderIndex - 1 : orderIndex + 1;
          if (nextOrderIndex >= 0 && nextOrderIndex < traversalCellKeys.length) {
            nextKey = traversalCellKeys[nextOrderIndex];
          }
        }
      }

      if (!nextKey || nextKey === current) {
        if (current) {
          pendingTabNavigation = null;
          pendingKey = null;
          activation = { source: 'tab', openSelect: false };
          activeCellKey = null;
          focusKey = current;
          emit([current]);
          emitFocus();
          notifyActive();
        }
        return;
      }

      notifyScrollTarget(nextKey);
      const mounted = Boolean(findCellRoot(nextKey));
      if (mounted) {
        pendingTabNavigation = null;
        pendingKey = null;
        activation = { source: 'tab', openSelect: false };
        activeCellKey = null;
        focusKey = nextKey;
        emit([current]);
        emitFocus();
        notifyActive();
        return;
      }

      pendingTabNavigation = { key: nextKey };
      focusKey = nextKey;
      activeCellKey = null;
      pendingKey = null;
      emit([current]);
      emitFocus();
      notifyActive();
    },
    completeEdit(key, options) {
      if (activeCellKey !== key) {
        return;
      }
      store.deactivate(options);
    },
    setOptimisticValue(key, value, baseline) {
      baselines[key] = baseline;
      optimistic[key] = value;
      emit([key]);
    },
    clearOptimisticValue(key) {
      if (!Object.prototype.hasOwnProperty.call(optimistic, key)) {
        return;
      }
      delete optimistic[key];
      delete baselines[key];
      emit([key]);
    },
    reconcileOptimisticValue(key, propValue) {
      if (pendingSaves[key] || !Object.prototype.hasOwnProperty.call(optimistic, key)) {
        return;
      }
      const propText = String(propValue ?? '');
      const optimisticText = String(optimistic[key] ?? '');
      const baselineText = String(baselines[key] ?? '');
      if (propText === optimisticText || propText !== baselineText) {
        delete optimistic[key];
        delete baselines[key];
        emit([key]);
      }
    },
    setPendingSave(key, pending) {
      if (Boolean(pendingSaves[key]) === Boolean(pending)) {
        return;
      }
      if (pending) {
        pendingSaves[key] = true;
      } else {
        delete pendingSaves[key];
      }
      emit([key]);
    },
  };

  return store;
}

export function RosterClickToEditProvider({ children, readOnly = false, activityPreset, flightId }) {
  const storeRef = React.useRef(null);
  if (!storeRef.current) {
    storeRef.current = createRosterClickToEditStore();
    storeRef.current.setReadOnly(readOnly);
  }
  const store = storeRef.current;
  const activityPresetRef = React.useRef(activityPreset);
  const flightIdRef = React.useRef(flightId);

  React.useEffect(() => {
    store.setReadOnly(readOnly);
  }, [readOnly, store]);

  React.useEffect(() => {
    if (activityPresetRef.current === activityPreset) {
      return;
    }
    activityPresetRef.current = activityPreset;
    store.resetViewState();
  }, [activityPreset, store]);

  React.useEffect(() => {
    if (flightIdRef.current === flightId) {
      return undefined;
    }
    flightIdRef.current = flightId;
    store.resetFlightState();
    return undefined;
  }, [flightId, store]);

  const value = React.useMemo(
    () => ({
      store,
      readOnly,
      notePending: store.notePending,
      activate: store.activate,
      deactivate: store.deactivate,
      moveToAdjacentCell: store.moveToAdjacentCell,
      completeEdit: store.completeEdit,
      setOptimisticValue: store.setOptimisticValue,
      clearOptimisticValue: store.clearOptimisticValue,
      reconcileOptimisticValue: store.reconcileOptimisticValue,
      setPendingSave: store.setPendingSave,
      getActiveCellKey: store.getActiveCellKey,
      getActivation: store.getActivation,
    }),
    [readOnly, store]
  );

  return (
    <RosterClickToEditContext.Provider value={value}>
      <RosterClickToEditFocusRestorer />
      {children}
    </RosterClickToEditContext.Provider>
  );
}

function activateAfterVirtualMount(store, cellKey) {
  const columnId = cellKey.split(':')[2];
  store.activate(cellKey, {
    source: 'tab',
    openSelect: columnId === 'bus' || columnId === 'shirt_size' || columnId === 'jacket_size',
  });
}

function RosterClickToEditFocusRestorer() {
  const ctx = useRosterClickToEdit();
  const store = ctx?.store;
  const focusKey = React.useSyncExternalStore(
    React.useCallback((onStoreChange) => store?.subscribeFocus(onStoreChange) ?? (() => {}), [store]),
    () => store?.getFocusKey() ?? null,
    () => store?.getFocusKey() ?? null
  );
  const pendingTab = React.useSyncExternalStore(
    React.useCallback((onStoreChange) => store?.subscribeActive(onStoreChange) ?? (() => {}), [store]),
    () => store?.getPendingTabNavigation() ?? null,
    () => store?.getPendingTabNavigation() ?? null
  );

  React.useEffect(() => {
    const pendingKey = pendingTab?.key ?? focusKey;
    if (!pendingKey) {
      return undefined;
    }
    let secondFrame = 0;
    const frame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        if (store?.getPendingTabNavigation()?.key === pendingKey && findCellRoot(pendingKey)) {
          store.clearPendingTabNavigation();
          activateAfterVirtualMount(store, pendingKey);
          return;
        }
        if (store?.getActiveCellKey() || store?.getFocusKey() !== pendingKey) {
          return;
        }
        focusCell(pendingKey);
        store?.clearFocusKey();
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [focusKey, pendingTab, store]);

  return null;
}

function readModeBorder(theme, empty) {
  const divider = theme.vars?.palette?.divider ?? theme.palette.divider;
  return empty ? `1px dashed ${divider}` : '1px solid transparent';
}

export function RosterClickToEditCell({
  cellKey,
  kind = 'text',
  fieldLabel,
  personName,
  displayValue,
  displayNode,
  placeholder = '—',
  children,
}) {
  const theme = useTheme();
  const ctx = useRosterClickToEdit();
  const cell = useRosterClickToEditCell(cellKey);
  const empty = displayValue == null || String(displayValue).trim() === '';
  const shown = empty ? placeholder : String(displayValue);
  const ariaLabel = rosterCellAriaLabel(fieldLabel, personName, displayValue, placeholder);
  const pending = Boolean(cell?.pending);
  const isActive = Boolean(cell?.isActive);
  const buttonRef = React.useRef(null);

  if (!ctx || ctx.readOnly) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', minHeight: 36, minWidth: 0, maxWidth: '100%' }}>
        {displayNode ?? shown}
      </Box>
    );
  }

  if (isActive) {
    return (
      <Box data-roster-cell={cellKey} sx={{ width: '100%', minWidth: 0 }}>
        {children}
      </Box>
    );
  }

  const hoverFill = theme.vars?.palette?.action?.hover ?? theme.palette.action.hover;
  const divider = theme.vars?.palette?.divider ?? theme.palette.divider;
  const focusBorder = theme.vars?.palette?.primary?.main ?? theme.palette.primary.main;
  const darkFocusBorder = theme.vars?.palette?.primary?.light ?? theme.palette.primary.light;
  const secondary = theme.vars?.palette?.text?.secondary ?? theme.palette.text.secondary;
  const primaryText = theme.vars?.palette?.text?.primary ?? theme.palette.text.primary;

  return (
    <Box
      component="button"
      type="button"
      ref={buttonRef}
      data-roster-cell={cellKey}
      aria-label={ariaLabel}
      onPointerDown={() => ctx.notePending(cellKey)}
      onClick={() => ctx.activate(cellKey, { source: 'pointer', openSelect: kind === 'select' })}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          ctx.activate(cellKey, { source: 'keyboard', openSelect: kind === 'select' });
        }
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 0.5,
        width: '100%',
        minHeight: 36,
        maxHeight: kind === 'multiline' ? 'none' : 40,
        px: 0.75,
        py: 0.25,
        m: 0,
        border: readModeBorder(theme, empty),
        borderRadius: 1,
        backgroundColor: 'transparent',
        color: empty ? secondary : primaryText,
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
        minWidth: 0,
        '&:hover': {
          backgroundColor: hoverFill,
          border: `1px solid ${divider}`,
        },
        '&:focus-visible': {
          outline: 'none',
          backgroundColor: hoverFill,
          border: `1px solid ${focusBorder}`,
        },
        ...theme.applyStyles('dark', {
          '&:focus-visible': {
            border: `1px solid ${darkFocusBorder}`,
          },
        }),
        '& .roster-click-to-edit-icon': {
          opacity: kind === 'select' ? 0.7 : 0,
        },
        '&:hover .roster-click-to-edit-icon, &:focus-visible .roster-click-to-edit-icon': {
          opacity: 0.85,
        },
      }}
    >
      <Box
        component="span"
        sx={{
          minWidth: 0,
          flex: 1,
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: kind === 'multiline' ? 2 : 1,
          WebkitBoxOrient: 'vertical',
          whiteSpace: kind === 'multiline' ? 'normal' : 'nowrap',
        }}
      >
        {displayNode ?? shown}
      </Box>
      {pending ? (
        <CircularProgress size={12} aria-label={`Saving ${fieldLabel} for ${personName}`} />
      ) : (
        <Box
          component="span"
          className="roster-click-to-edit-icon"
          aria-hidden
          sx={{ display: 'inline-flex', flexShrink: 0, color: secondary }}
        >
          {kind === 'select' ? <CaretDownIcon size={14} /> : <PencilSimpleIcon size={14} />}
        </Box>
      )}
    </Box>
  );
}

export function clickToEditEditorProps(ctx, cellKey, extra = {}) {
  if (!ctx) {
    return extra;
  }
  const activation = ctx.getActivation?.() ?? ctx.activation;
  return {
    ...extra,
    autoFocus: true,
    clickToEdit: true,
    defaultOpen: Boolean(activation?.openSelect),
    onEditCancel: () => ctx.completeEdit(cellKey, { restoreFocus: true }),
    onEditComplete: () => ctx.completeEdit(cellKey, { restoreFocus: true }),
    onEditTab: (direction) => {
      const activeCellKey = ctx.getActiveCellKey?.() ?? ctx.activeCellKey;
      if (activeCellKey === cellKey) {
        ctx.moveToAdjacentCell(direction);
      }
    },
    onOptimisticSave: (displayValue, baseline) => {
      ctx.setOptimisticValue(cellKey, displayValue, baseline);
      ctx.setPendingSave(cellKey, true);
    },
    onOptimisticSettled: (ok) => {
      ctx.setPendingSave(cellKey, false);
      if (!ok) {
        ctx.clearOptimisticValue(cellKey);
      }
    },
  };
}
