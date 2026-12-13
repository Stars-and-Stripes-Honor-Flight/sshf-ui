'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import { alpha, useTheme } from '@mui/material/styles';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle } from '@phosphor-icons/react/dist/ssr/Circle';

import { ROSTER_DARK_PRIMARY } from '@/components/main/flight/roster-accessible-primary';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const OFF_ICON_COLOR = 'var(--mui-palette-text-secondary)';

const DENSITY_SX = {
  toolbar: {},
  compact: {
    minHeight: 32,
    px: 0.75,
    py: 0.25,
    fontSize: '0.8125rem',
    maxWidth: '100%',
  },
  drawer: {
    minHeight: { xs: 44, md: 48 },
    width: '100%',
    fontWeight: 600,
  },
};

export function RosterFilterToggleButton({
  active,
  onChange,
  children,
  'aria-label': ariaLabel,
  sx,
  disabled = false,
  density = 'toolbar',
  role,
  'aria-checked': ariaChecked,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const pressed = Boolean(active);
  const pressedBg = alpha(theme.palette.primary.main, isDark ? 0.18 : 0.08);
  const pressedHoverBg = alpha(theme.palette.primary.main, isDark ? 0.22 : 0.1);
  const paperBg = theme.palette.background.paper;
  const pressedColor = isDark ? ROSTER_DARK_PRIMARY : theme.palette.primary.main;
  const pressedBorderColor = pressed
    ? isDark
      ? alpha(ROSTER_DARK_PRIMARY, 0.55)
      : theme.palette.primary.main
    : 'divider';
  const icon = pressed ? (
    <CheckCircle size={16} weight="fill" color={pressedColor} aria-hidden />
  ) : (
    <Circle size={16} weight="regular" color={OFF_ICON_COLOR} aria-hidden />
  );

  const useCheckboxSemantics = role === 'checkbox' || ariaChecked !== undefined;
  const accessibilityProps = useCheckboxSemantics
    ? {
        role: role ?? 'checkbox',
        'aria-checked': ariaChecked ?? pressed,
        'aria-label': ariaLabel,
      }
    : {
        'aria-pressed': pressed,
        'aria-label': ariaLabel,
      };

  return (
    <Button
      type="button"
      variant="outlined"
      disabled={disabled}
      onClick={() => onChange(!active)}
      startIcon={icon}
      {...accessibilityProps}
      sx={{
        textTransform: 'none',
        borderRadius: '8px',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        px: { xs: 1.5, md: 1.5 },
        justifyContent: 'flex-start',
        bgcolor: pressed ? pressedBg : paperBg,
        border: '1px solid',
        borderColor: pressedBorderColor,
        color: pressed ? pressedColor : 'text.primary',
        '& .MuiButton-startIcon': { marginRight: 0.75, marginLeft: 0 },
        '&:hover': {
          borderColor: pressed ? (isDark ? alpha(ROSTER_DARK_PRIMARY, 0.65) : theme.palette.primary.main) : 'divider',
          bgcolor: pressed ? pressedHoverBg : theme.palette.action.hover,
        },
        ...TOUCH_TARGET_SX,
        ...DENSITY_SX[density],
        ...sx,
      }}
    >
      {children}
    </Button>
  );
}