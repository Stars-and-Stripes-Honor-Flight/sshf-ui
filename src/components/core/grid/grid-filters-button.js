'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { alpha, useTheme } from '@mui/material/styles';

import { GRID_DARK_ACCENT } from '@/components/core/grid/grid-accent';
import { GRID_TOOLBAR_CONTROL_SX } from '@/components/core/grid/grid-touch-targets';

/**
 * Toolbar button that opens the filters surface.
 * Default: `Filters (count)` label. With `badgeCount` + `badge`: pill badge and optional active tint (roster).
 */
export const GridFiltersButton = React.forwardRef(function GridFiltersButton(
  {
  count = 0,
  badgeCount,
  badge = false,
  onClick,
  open = false,
  controlsId,
  label = 'Filters',
  accessibleName,
  startIcon,
  sx,
},
  ref
) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const activeCount = badge ? (badgeCount ?? count) : 0;
  const isActive = badge && activeCount > 0;

  const resolvedAccessibleName =
    accessibleName ?? (isActive ? `${label}, ${activeCount} active` : label);

  const badgeTintSx = badge
    ? {
        borderColor: isActive
          ? isDark
            ? alpha(GRID_DARK_ACCENT, 0.55)
            : 'primary.main'
          : isDark
            ? alpha(GRID_DARK_ACCENT, 0.45)
            : 'divider',
        bgcolor: isActive ? alpha(theme.palette.primary.main, isDark ? 0.18 : 0.1) : 'transparent',
        whiteSpace: 'nowrap',
      }
    : {};

  return (
    <Button
      ref={ref}
      type="button"
      variant="outlined"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open && controlsId ? controlsId : undefined}
      aria-label={resolvedAccessibleName}
      startIcon={startIcon}
      sx={[
        GRID_TOOLBAR_CONTROL_SX,
        badgeTintSx,
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {badge ? (
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          {label}
          {activeCount > 0 ? (
            <Box
              component="span"
              aria-hidden="true"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 20,
                height: 20,
                px: 0.75,
                borderRadius: 999,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                fontSize: '0.75rem',
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              {activeCount}
            </Box>
          ) : null}
        </Box>
      ) : (
        `${label} (${count})`
      )}
    </Button>
  );
});