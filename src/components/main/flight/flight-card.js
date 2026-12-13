'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { Airplane as AirplaneIcon } from '@phosphor-icons/react/dist/ssr/Airplane';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle } from '@phosphor-icons/react/dist/ssr/Circle';

import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { paths } from '@/paths';
import { FlightExportMenu } from './flight-export-menu';

function getActiveStatusChipSx(isDark) {
  return isDark
    ? { bgcolor: 'rgba(52, 211, 153, 0.16)', color: '#6ee7b7' }
    : { bgcolor: '#e6f4ea', color: '#137333' };
}

function getActiveIconColors(isDark, theme) {
  if (isDark) {
    return {
      tileBg: 'rgba(147, 197, 253, 0.14)',
      iconColor: '#93c5fd',
    };
  }
  return {
    tileBg: alpha(theme.palette.primary.main, 0.08),
    iconColor: theme.palette.primary.main,
  };
}

function StatusChip({ isCompleted, isDark, statusLabel }) {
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
      size="small"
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

export function FlightCard({ flight }) {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  if (!flight) {
    return null;
  }

  const isCompleted = flight.completed;
  const statusLabel = isCompleted ? 'Completed' : 'Active';
  const displayName = formatFlightNameForDisplay(flight.name);
  const activeIcon = getActiveIconColors(isDark, theme);
  const iconTileBg = isCompleted
    ? isDark
      ? alpha(theme.palette.grey[600], 0.35)
      : alpha(theme.palette.grey[500], 0.12)
    : activeIcon.tileBg;
  const iconColor = isCompleted ? theme.palette.text.secondary : activeIcon.iconColor;

  const handleFlightClick = () => {
    router.push(paths.main.flights.details(flight._id));
  };

  const handleOpenRoster = (event) => {
    event.stopPropagation();
    router.push(paths.main.flights.details(flight._id));
  };

  return (
    <Card
      onClick={handleFlightClick}
      sx={{
        height: '100%',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        '&:hover': {
          boxShadow: 3,
        },
      }}
    >
      <CardContent sx={{ pt: 2, px: 2, pb: 2, flex: '1 1 auto', '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                bgcolor: iconTileBg,
                borderRadius: 1.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AirplaneIcon size={20} color={iconColor} weight="fill" aria-hidden />
            </Box>
            <Box sx={{ flex: '1 1 auto', minWidth: 0, pr: 0.5 }}>
              <Box
                component="h3"
                title={displayName}
                sx={(themeArg) => ({
                  fontWeight: 600,
                  color: 'text.primary',
                  mb: 0.25,
                  fontSize: themeArg.typography.subtitle1.fontSize,
                  lineHeight: 1.3,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  overflowWrap: 'normal',
                  wordBreak: 'normal',
                })}
              >
                {displayName}
              </Box>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ whiteSpace: 'nowrap', overflow: 'visible', textOverflow: 'clip' }}
              >
                {dayjs(flight.flight_date).format('ddd, MMM D, YYYY')}
              </Typography>
            </Box>
            <Box sx={{ flexShrink: 0, ml: 'auto' }}>
              <FlightExportMenu flightName={flight.name} stopPropagation={true} />
            </Box>
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between', pt: 0.5 }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
              <StatusChip isCompleted={isCompleted} isDark={isDark} statusLabel={statusLabel} />
              <Typography variant="body2" sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                Capacity {flight.capacity}
              </Typography>
            </Stack>
            <Button
              variant="contained"
              size="small"
              onClick={handleOpenRoster}
              sx={{
                minHeight: { xs: 44, sm: 36 },
                width: { xs: '100%', sm: 'auto' },
                flexShrink: 0,
              }}
            >
              Open Roster
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}