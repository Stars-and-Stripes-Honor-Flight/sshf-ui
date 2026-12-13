'use client';

import * as React from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { GRID_TOUCH_FIELD_SX, GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';

/**
 * Labelled search field with a leading magnifying glass and a clear control.
 * The input updates immediately. `onChange` fires after `debounceMs` (default 250).
 * Clearing commits immediately and returns focus to the field.
 */
export function GridSearchField({
  label = 'Search',
  placeholder = 'Search',
  value = '',
  onChange,
  inputRef,
  debounceMs = 250,
  loading = false,
}) {
  const localRef = React.useRef(null);
  const fieldRef = inputRef || localRef;
  const focusedRef = React.useRef(false);
  const [text, setText] = React.useState(value);
  const debounced = useDebouncedValue(text, debounceMs);
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  React.useEffect(() => {
    const next = value ?? '';
    // While focused, local text is authoritative so lagging URL commits do not clobber typing.
    if (focusedRef.current && next !== '') {
      return;
    }
    setText((current) => (current === next ? current : next));
  }, [value]);

  React.useEffect(() => {
    if (debounceMs === 0) {
      return;
    }
    // Commit only when debounced value matches what the user sees (avoids stale debounce after clear).
    if (debounced === text && debounced !== (value ?? '')) {
      onChangeRef.current?.(debounced);
    }
  }, [debounced, debounceMs, text, value]);

  const clear = () => {
    setText('');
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
        },
      }}
      placeholder={placeholder}
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        if (debounceMs === 0) {
          onChangeRef.current?.(next);
        }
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
      })}
    />
  );
}
