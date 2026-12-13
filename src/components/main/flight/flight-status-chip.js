'use client';

import * as React from 'react';
import Chip from '@mui/material/Chip';
import { useTheme } from '@mui/material/styles';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle } from '@phosphor-icons/react/dist/ssr/Circle';

export function getActiveStatusChipSx(isDark) {
  return isDark
    ? { bgcolor: 'rgba(52, 211, 153, 0.16)', color: '#6ee7b7' }
    : { bgcolor: '#e6f4ea', color: '#137333' };
}

export function FlightStatusChip({ isCompleted, size = 'small' }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const statusLabel = isCompleted ? 'Completed' : 'Active';

  return (
    <Chip
      label={
        <span
          style={{
            overflow: 'visible',
            textOverflow: 'clip',
            whiteSpace: 'nowrap',
          }}
        >
          {statusLabel}
        </span>
      }
      size={size}
      color={isCompleted ? 'info' : undefined}
      icon={isCompleted ? <CheckCircle weight="fill" /> : <Circle weight="fill" />}
      sx={{
        borderRadius: 1,
        fontWeight: 600,
        height: '24px',
        flexShrink: 0,
        maxWidth: 'none',
        width: 'fit-content',
        ...(isCompleted
          ? {}
          : {
              ...getActiveStatusChipSx(isDark),
              '& .MuiChip-icon': {
                color: 'inherit',
              },
            }),
        '& .MuiChip-label': {
          overflow: 'visible !important',
          textOverflow: 'clip !important',
          whiteSpace: 'nowrap !important',
          maxWidth: 'none',
        },
      }}
    />
  );
}