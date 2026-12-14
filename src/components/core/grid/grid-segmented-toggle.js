'use client';

import * as React from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { GRID_DARK_ACCENT, GRID_DARK_ACCENT_TEXT } from '@/components/core/grid/grid-accent';
import { controls } from '@/styles/theme/controls';

/**
 * Compact segmented control built on `theme.controls`.
 * Exclusive `ToggleButtonGroup` (`role="group"`, `aria-pressed`, arrow keys from MUI).
 * 40px at md+ with 14px text, 44px tap height below md.
 * Selected segment uses the primary fill. Dark mode uses #93c5fd with dark text.
 */
export function GridSegmentedToggle({ label, value, onChange, options, fullWidth = true }) {
  return (
    <ToggleButtonGroup
      exclusive
      value={value}
      onChange={onChange}
      aria-label={label}
      sx={(theme) => {
        const size = theme.controls ?? controls;
        return {
          boxSizing: 'border-box',
          height: { xs: size.heightMobile, md: size.height },
          width: fullWidth ? { xs: '100%', md: 'auto' } : 'auto',
          p: 0,
          gap: 0,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: size.radius,
          boxShadow: 'none',
          overflow: 'hidden',
          bgcolor: 'transparent',
          '& .MuiToggleButtonGroup-grouped': {
            flex: fullWidth ? { xs: '1 1 0', md: '0 0 auto' } : '0 0 auto',
            border: 0,
            borderRadius: 0,
            margin: 0,
          },
          '& .MuiToggleButtonGroup-grouped:not(:first-of-type)': {
            borderLeft: '1px solid',
            borderColor: 'divider',
            marginLeft: 0,
          },
        };
      }}
    >
      {options.map((option) => (
        <ToggleButton
          key={option.value}
          value={option.value}
          aria-label={option.label}
          sx={(theme) => {
            const size = theme.controls ?? controls;
            return {
              boxSizing: 'border-box',
              height: '100%',
              minHeight: 0,
              px: size.paddingInline,
              py: 0,
              fontSize: size.fontSize,
              fontWeight: size.fontWeight,
              lineHeight: 1.25,
              textTransform: 'none',
              color: 'text.primary',
              bgcolor: 'transparent',
              '&.Mui-selected': {
                fontWeight: size.fontWeightSelected,
                backgroundColor: theme.palette.primary.main,
                color: theme.palette.primary.contrastText,
                '&:hover': {
                  backgroundColor: theme.palette.primary.dark,
                },
                ...theme.applyStyles('dark', {
                  backgroundColor: GRID_DARK_ACCENT,
                  color: GRID_DARK_ACCENT_TEXT,
                  '&:hover': {
                    backgroundColor: '#bfdbfe',
                  },
                }),
              },
            };
          }}
        >
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
