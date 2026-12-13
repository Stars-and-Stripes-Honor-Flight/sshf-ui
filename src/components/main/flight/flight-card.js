'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { Airplane as AirplaneIcon } from '@phosphor-icons/react/dist/ssr/Airplane';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle } from '@phosphor-icons/react/dist/ssr/Circle';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';

import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { paths } from '@/paths';
import { FlightExportMenu } from './flight-export-menu';

export function FlightCard({ flight }) {
  const router = useRouter();
  const theme = useTheme();

  if (!flight) {
    return null;
  }

  const isCompleted = flight.completed;
  const statusColor = isCompleted ? 'default' : 'success';
  const statusLabel = isCompleted ? 'Completed' : 'Active';
  const displayName = formatFlightNameForDisplay(flight.name);
  const iconTileBg = isCompleted
    ? theme.palette.mode === 'dark'
      ? alpha(theme.palette.grey[600], 0.35)
      : alpha(theme.palette.grey[500], 0.12)
    : alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.18 : 0.1);
  const iconColor = isCompleted ? theme.palette.text.secondary : theme.palette.primary.main;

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
      <CardContent
        sx={{
          pt: 2,
          px: 2,
          pb: 1,
          flex: '1 1 auto',
          '&:last-child': {
            paddingBottom: '8px !important',
          },
        }}
      >
        <Stack spacing={2}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Box
              sx={{
                bgcolor: iconTileBg,
                borderRadius: 1.5,
                p: 1.25,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AirplaneIcon size={28} color={iconColor} weight="fill" aria-hidden />
            </Box>
            <FlightExportMenu flightName={flight.name} stopPropagation={true} />
          </Stack>
          <Box sx={{ minWidth: 0 }}>
            <Box
              component="h3"
              title={displayName}
              sx={(themeArg) => ({
                fontWeight: 600,
                color: 'text.primary',
                mb: 0.5,
                fontSize: themeArg.typography.h6.fontSize,
                lineHeight: themeArg.typography.h6.lineHeight,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                overflowWrap: 'anywhere',
              })}
            >
              {displayName}
            </Box>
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
              color={statusColor}
              size="small"
              icon={isCompleted ? <CheckCircle weight="fill" /> : <Circle weight="fill" />}
              sx={{
                borderRadius: 1,
                fontWeight: 'medium',
                height: '24px',
                flexShrink: 0,
                alignSelf: 'flex-start',
                maxWidth: 'none',
                width: 'fit-content',
                '& .MuiChip-label': {
                  overflow: 'visible !important',
                  textOverflow: 'clip !important',
                  whiteSpace: 'nowrap !important',
                  maxWidth: 'none',
                },
              }}
            />
          </Box>

          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              {dayjs(flight.flight_date).format('ddd, MMM D, YYYY')}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Users size={18} color={theme.palette.text.secondary} weight="regular" aria-hidden />
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                Capacity {flight.capacity}
              </Typography>
            </Stack>
          </Stack>
        </Stack>
      </CardContent>
      <CardActions sx={{ px: 2, pb: 2, pt: 0, justifyContent: 'flex-end' }}>
        <Button variant="contained" size="small" onClick={handleOpenRoster} sx={{ minHeight: { xs: 44, md: 36 } }}>
          Open Roster
        </Button>
      </CardActions>
    </Card>
  );
}