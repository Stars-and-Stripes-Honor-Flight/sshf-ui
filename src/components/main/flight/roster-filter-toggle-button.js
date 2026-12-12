'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle } from '@phosphor-icons/react/dist/ssr/Circle';

import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const OFF_ICON_COLOR = 'var(--mui-palette-text-secondary)';

export function RosterFilterToggleButton({ active, onChange, children, 'aria-label': ariaLabel, sx }) {
  const theme = useTheme();
  const pressed = Boolean(active);
  const icon = pressed ? (
    <CheckCircle size={16} weight="fill" color={theme.palette.primary.main} aria-hidden />
  ) : (
    <Circle size={16} weight="regular" color={OFF_ICON_COLOR} aria-hidden />
  );

  return (
    <Button
      type="button"
      variant="outlined"
      aria-label={ariaLabel}
      aria-pressed={pressed}
      onClick={() => onChange(!active)}
      startIcon={icon}
      sx={{
        textTransform: 'none',
        borderRadius: '8px',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        px: { xs: 1.25, md: 1.5 },
        justifyContent: 'flex-start',
        bgcolor: pressed ? '#f0f6ff' : '#fff',
        border: '1px solid',
        borderColor: pressed ? theme.palette.primary.main : 'divider',
        color: pressed ? theme.palette.primary.main : 'text.primary',
        '& .MuiButton-startIcon': { marginRight: 0.75, marginLeft: 0 },
        '&:hover': {
          borderColor: pressed ? theme.palette.primary.dark : 'divider',
          bgcolor: pressed ? '#f0f6ff' : '#fff',
        },
        ...TOUCH_TARGET_SX,
        ...sx,
      }}
    >
      {children}
    </Button>
  );
}