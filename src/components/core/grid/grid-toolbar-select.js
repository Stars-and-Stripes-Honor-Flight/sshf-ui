'use client';

import * as React from 'react';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';

import { GRID_TOOLBAR_CONTROL_SX } from '@/components/core/grid/grid-touch-targets';
import { controls } from '@/styles/theme/controls';

/**
 * Compact toolbar select that shows its current value (`Status: Active`).
 * 40px at md+, 44px below, 14px text.
 */
export function GridToolbarSelect({ label, value, onChange, options, disabled = false }) {
  return (
    <FormControl disabled={disabled} sx={{ minWidth: 124 }}>
      <Select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        inputProps={{ 'aria-label': label }}
        sx={(theme) => ({
          ...GRID_TOOLBAR_CONTROL_SX(theme),
          '--Input-fontSize': (theme.controls ?? controls).fontSize,
          '& .MuiSelect-select': {
            fontSize: controls.fontSize,
            fontWeight: controls.fontWeight,
            py: 0,
            display: 'flex',
            alignItems: 'center',
          },
        })}
        renderValue={(selected) => {
          const match = options.find((option) => option.value === selected);
          const selectedLabel = match ? match.label : selected;
          return `${label}: ${selectedLabel}`;
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value} sx={{ fontSize: controls.fontSize }}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
