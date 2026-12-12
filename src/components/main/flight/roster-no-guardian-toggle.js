'use client';

import * as React from 'react';
import Button from '@mui/material/Button';

import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

export function RosterNoGuardianToggle({ active, onChange, sx }) {
  return (
    <Button
      type="button"
      variant="outlined"
      aria-label="No guardian"
      aria-pressed={Boolean(active)}
      onClick={() => onChange(!active)}
      sx={{
        textTransform: 'none',
        borderRadius: '8px',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        borderColor: active ? 'primary.main' : 'divider',
        bgcolor: active ? 'primary.50' : 'transparent',
        color: active ? 'primary.main' : 'text.primary',
        '&:hover': {
          borderColor: active ? 'primary.dark' : 'divider',
          bgcolor: active ? 'primary.100' : 'action.hover',
        },
        ...TOUCH_TARGET_SX,
        ...sx,
      }}
    >
      No guardian
    </Button>
  );
}