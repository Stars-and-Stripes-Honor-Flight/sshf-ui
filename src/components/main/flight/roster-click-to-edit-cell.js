'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { useTheme } from '@mui/material/styles';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { PencilSimple as PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr/PencilSimple';

const RosterClickToEditContext = React.createContext(null);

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

export function RosterClickToEditProvider({ children, readOnly = false }) {
  const [activeCellKey, setActiveCellKey] = React.useState(null);
  const [activation, setActivation] = React.useState({ source: 'pointer', openSelect: false });
  const [optimistic, setOptimistic] = React.useState({});
  const [pendingSaves, setPendingSaves] = React.useState({});
  const pendingKeyRef = React.useRef(null);
  const activeKeyRef = React.useRef(null);
  const focusAfterExitRef = React.useRef(null);
  const pendingSavesRef = React.useRef({});
  const optimisticBaselineRef = React.useRef({});
  activeKeyRef.current = activeCellKey;
  pendingSavesRef.current = pendingSaves;

  const notePending = React.useCallback((key) => {
    pendingKeyRef.current = key;
  }, []);

  const activate = React.useCallback((key, options = {}) => {
    pendingKeyRef.current = null;
    const source = options.source ?? 'pointer';
    setActivation({
      source,
      openSelect: options.openSelect ?? source !== 'tab',
    });
    setActiveCellKey(key);
  }, []);

  const deactivate = React.useCallback((options = {}) => {
    const current = activeKeyRef.current;
    const pending = pendingKeyRef.current;
    pendingKeyRef.current = null;

    if (pending && pending !== current) {
      focusAfterExitRef.current = null;
      setActivation({ source: 'pointer', openSelect: true });
      setActiveCellKey(pending);
      return;
    }

    if (options.focusKey) {
      focusAfterExitRef.current = options.focusKey;
    } else if (options.restoreFocus !== false && current) {
      focusAfterExitRef.current = current;
    } else {
      focusAfterExitRef.current = null;
    }
    setActiveCellKey(null);
  }, []);

  const moveToAdjacentCell = React.useCallback(
    (direction) => {
      const current = activeKeyRef.current;
      const roots = listCellRoots();
      const index = roots.findIndex((node) => node.getAttribute('data-roster-cell') === current);
      const next = index < 0 ? null : direction < 0 ? roots[index - 1] : roots[index + 1];
      const nextKey = next?.getAttribute('data-roster-cell') ?? current;
      deactivate({ restoreFocus: false, focusKey: nextKey });
    },
    [deactivate]
  );

  React.useEffect(() => {
    if (activeCellKey) {
      return undefined;
    }
    const key = focusAfterExitRef.current;
    if (!key) {
      return undefined;
    }
    focusAfterExitRef.current = null;
    const frame = window.requestAnimationFrame(() => {
      focusCell(key);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeCellKey]);

  React.useEffect(() => {
    setActiveCellKey(null);
    pendingKeyRef.current = null;
  }, [readOnly]);

  const setOptimisticValue = React.useCallback((key, value, baseline) => {
    optimisticBaselineRef.current[key] = baseline;
    setOptimistic((previous) => ({ ...previous, [key]: value }));
  }, []);

  const clearOptimisticValue = React.useCallback((key) => {
    setOptimistic((previous) => {
      if (!(key in previous)) {
        return previous;
      }
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }, []);

  const reconcileOptimisticValue = React.useCallback((key, propValue) => {
    if (pendingSavesRef.current[key]) {
      return;
    }
    setOptimistic((previous) => {
      if (!(key in previous)) {
        return previous;
      }
      const baseline = optimisticBaselineRef.current[key];
      const propText = String(propValue ?? '');
      const optimisticText = String(previous[key] ?? '');
      const baselineText = String(baseline ?? '');
      if (propText === optimisticText || propText !== baselineText) {
        const next = { ...previous };
        delete next[key];
        delete optimisticBaselineRef.current[key];
        return next;
      }
      return previous;
    });
  }, []);

  const setPendingSave = React.useCallback((key, pending) => {
    setPendingSaves((previous) => {
      if (Boolean(previous[key]) === Boolean(pending)) {
        return previous;
      }
      const next = { ...previous };
      if (pending) {
        next[key] = true;
      } else {
        delete next[key];
      }
      return next;
    });
  }, []);

  const value = React.useMemo(
    () => ({
      readOnly,
      activeCellKey,
      activation,
      optimistic,
      pendingSaves,
      notePending,
      activate,
      deactivate,
      moveToAdjacentCell,
      setOptimisticValue,
      clearOptimisticValue,
      reconcileOptimisticValue,
      setPendingSave,
      completeEdit: (key, options) => {
        if (activeKeyRef.current !== key) {
          return;
        }
        deactivate(options);
      },
    }),
    [
      readOnly,
      activeCellKey,
      activation,
      optimistic,
      pendingSaves,
      notePending,
      activate,
      deactivate,
      moveToAdjacentCell,
      setOptimisticValue,
      clearOptimisticValue,
      reconcileOptimisticValue,
      setPendingSave,
    ]
  );

  return <RosterClickToEditContext.Provider value={value}>{children}</RosterClickToEditContext.Provider>;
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
  const empty = displayValue == null || String(displayValue).trim() === '';
  const shown = empty ? placeholder : String(displayValue);
  const ariaLabel = rosterCellAriaLabel(fieldLabel, personName, displayValue, placeholder);
  const pending = Boolean(ctx?.pendingSaves?.[cellKey]);
  const isActive = ctx?.activeCellKey === cellKey;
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
            border: '1px solid #93c5fd',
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
  return {
    ...extra,
    autoFocus: true,
    clickToEdit: true,
    defaultOpen: Boolean(ctx.activation?.openSelect),
    onEditCancel: () => ctx.completeEdit(cellKey, { restoreFocus: true }),
    onEditComplete: () => ctx.completeEdit(cellKey, { restoreFocus: true }),
    onEditTab: (direction) => {
      if (ctx.activeCellKey === cellKey) {
        ctx.moveToAdjacentCell(direction);
      }
    },
    onOptimisticSave: (displayValue) => {
      ctx.setOptimisticValue(cellKey, displayValue);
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
