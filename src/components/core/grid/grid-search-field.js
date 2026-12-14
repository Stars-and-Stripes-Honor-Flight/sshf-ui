'use client';

import * as React from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { GRID_TOUCH_FIELD_SX, GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';

/**
 * Labelled search field with a leading magnifying glass and a clear control.
 * The input updates immediately. `onChange` fires after `debounceMs` (default 250).
 * Clearing commits immediately, cancels any pending debounce, and returns focus to the field.
 */
export function GridSearchField({
  label = 'Search',
  placeholder = 'Search',
  value = '',
  onChange,
  onInputChange,
  inputRef,
  debounceMs = 250,
  loading = false,
  sx,
}) {
  const localRef = React.useRef(null);
  const fieldRef = inputRef || localRef;
  const focusedRef = React.useRef(false);
  const textRef = React.useRef(value ?? '');
  const [text, setText] = React.useState(value ?? '');
  const debounceTimerRef = React.useRef(null);
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;
  const onInputChangeRef = React.useRef(onInputChange);
  onInputChangeRef.current = onInputChange;

  const cancelPendingDebounce = React.useCallback(() => {
    if (debounceTimerRef.current != null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const scheduleDebouncedCommit = React.useCallback(
    (next) => {
      cancelPendingDebounce();
      if (debounceMs === 0) {
        onChangeRef.current?.(next);
        return;
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        if (textRef.current === next) {
          onChangeRef.current?.(next);
        }
      }, debounceMs);
    },
    [cancelPendingDebounce, debounceMs]
  );

  React.useEffect(() => cancelPendingDebounce, [cancelPendingDebounce]);

  React.useEffect(() => {
    const next = value ?? '';
    // While focused, local text is authoritative so lagging URL commits do not clobber typing.
    if (focusedRef.current && next !== '') {
      return;
    }
    if (textRef.current === next) {
      return;
    }
    cancelPendingDebounce();
    textRef.current = next;
    setText(next);
  }, [value, cancelPendingDebounce]);

  const clear = () => {
    cancelPendingDebounce();
    textRef.current = '';
    setText('');
    onInputChangeRef.current?.('');
    onChangeRef.current?.('');
    fieldRef.current?.focus();
  };

  return (
    <OutlinedInput
      inputRef={fieldRef}
      inputProps={{
        'aria-label': label,
        onFocus: () => {
          focusedRef.current = true;
        },
        onBlur: () => {
          focusedRef.current = false;
          if (debounceTimerRef.current != null) {
            cancelPendingDebounce();
            onChangeRef.current?.(textRef.current);
          }
        },
      }}
      placeholder={placeholder}
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        textRef.current = next;
        setText(next);
        onInputChangeRef.current?.(next);
        scheduleDebouncedCommit(next);
      }}
      fullWidth
      startAdornment={
        <InputAdornment position="start">
          {loading ? (
            <CircularProgress size={18} aria-hidden color="inherit" />
          ) : (
            <MagnifyingGlassIcon size={18} aria-hidden />
          )}
        </InputAdornment>
      }
      endAdornment={
        text ? (
          <InputAdornment position="end">
            <IconButton
              aria-label="Clear search"
              edge="end"
              onMouseDown={(event) => event.preventDefault()}
              onClick={clear}
              sx={GRID_TOUCH_TARGET_SX}
            >
              <XIcon aria-hidden />
            </IconButton>
          </InputAdornment>
        ) : null
      }
      sx={(theme) => ({
        ...GRID_TOUCH_FIELD_SX(theme),
        flex: '1 1 auto',
        minWidth: 0,
        bgcolor: 'background.paper',
        color: 'text.primary',
        ...(typeof sx === 'function' ? sx(theme) : sx),
      })}
    />
  );
}