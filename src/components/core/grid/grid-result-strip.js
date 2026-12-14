'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { gridLinkColor } from '@/components/core/grid/grid-accent';
import { GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';

/**
 * Polite result count, removable filter chips, and Clear.
 * Clear runs `onClear` and moves focus back to the search field.
 */
export function GridResultStrip({
  countLabel,
  chips = [],
  onClear,
  showClear = false,
  searchInputRef,
  clearLabel = 'Clear',
  sx,
}) {
  const handleClear = () => {
    onClear?.();
    searchInputRef?.current?.focus();
  };

  return (
    <Stack
      direction="row"
      spacing={1}
      useFlexGap
      sx={[
        { alignItems: 'center', flexWrap: 'wrap', minWidth: 0, px: { xs: 1.5, md: 2 }, py: 0.5 },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Typography component="div" role="status" aria-live="polite" variant="body2" sx={{ color: 'text.primary' }}>
        {countLabel}
      </Typography>
      {chips.map((chip) => (
        <Button
          key={chip.id}
          type="button"
          variant="outlined"
          size="small"
          aria-label={`Remove ${chip.label}`}
          onClick={chip.onRemove}
          endIcon={<XIcon size={14} aria-hidden />}
          sx={(theme) => ({
            ...GRID_TOUCH_TARGET_SX(theme),
            textTransform: 'none',
            borderRadius: 999,
            fontWeight: 600,
            color: 'text.primary',
            borderColor: 'divider',
          })}
        >
          {chip.label}
        </Button>
      ))}
      {showClear ? (
        <Button
          type="button"
          size="small"
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleClear}
          sx={(theme) => ({
            ...GRID_TOUCH_TARGET_SX(theme),
            textTransform: 'none',
            fontWeight: 700,
            color: gridLinkColor(theme),
          })}
        >
          {clearLabel}
        </Button>
      ) : null}
    </Stack>
  );
}
