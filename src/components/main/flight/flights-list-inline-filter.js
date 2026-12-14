'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';

/** WCAG AA accent on dark app background (#090a0b); matches active flight plane icon. */
export const FLIGHTS_DARK_ACCENT = '#93c5fd';

const flightsToolbarControlSx = {
  flexShrink: 0,
  textTransform: 'none',
  minHeight: { xs: 44, md: 36 },
  px: 1.5,
  color: (theme) => (theme.palette.mode === 'dark' ? FLIGHTS_DARK_ACCENT : undefined),
  '&:hover': {
    color: (theme) => (theme.palette.mode === 'dark' ? FLIGHTS_DARK_ACCENT : undefined),
  },
};

export function FlightsListInlineFilter({ label, value, displayValue, options, onChange, 'aria-label': ariaLabel }) {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const open = Boolean(anchorEl);

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setAnchorEl(null);
  };

  return (
    <>
      <Button
        aria-label={ariaLabel || `${label}: ${displayValue}`}
        color="secondary"
        endIcon={<CaretDownIcon size={16} />}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        sx={flightsToolbarControlSx}
      >
        {label}: {displayValue}
      </Button>
      <Menu anchorEl={anchorEl} onClose={() => setAnchorEl(null)} open={open}>
        {options.map((option) => (
          <MenuItem
            key={option.value}
            selected={option.value === value}
            onClick={() => handleSelect(option.value)}
          >
            {option.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export { flightsToolbarControlSx };