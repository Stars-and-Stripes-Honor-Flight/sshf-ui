'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';

import { GRID_TOUCH_FIELD_SX, GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';

/**
 * Inline filter that shows its current value (`Status: Active`).
 * Height and type size come from the shared grid touch styles (and, once
 * Phase 1 lands, the theme control-size tokens). Do not set a pixel height here.
 */
export function GridFilterSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
  minWidth = 180,
  displayValue,
}) {
  return (
    <FormControl
      size="small"
      disabled={disabled}
      sx={{ width: { xs: '100%', md: 'auto' }, minWidth: { md: minWidth }, flex: '0 0 auto' }}
    >
      <Select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        inputProps={{ 'aria-label': label }}
        renderValue={(selected) => {
          const shown = displayValue ? displayValue(selected) : selected;
          return (
            <Box
              component="span"
              sx={{ display: 'inline-flex', alignItems: 'center', minWidth: 0, maxWidth: '100%', fontWeight: 500 }}
            >
              <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500, flex: '0 0 auto' }}>
                {label}:
              </Box>
              {'\u00a0'}
              <Box
                component="span"
                sx={{
                  color: 'text.primary',
                  fontWeight: 600,
                  ml: 0.5,
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {shown}
              </Box>
            </Box>
          );
        }}
        sx={{
          ...GRID_TOUCH_FIELD_SX,
          bgcolor: 'background.paper',
          color: 'text.primary',
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value} sx={{ ...GRID_TOUCH_TARGET_SX, fontWeight: 500 }}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
