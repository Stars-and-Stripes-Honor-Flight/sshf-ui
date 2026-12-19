'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { Airplane as AirplaneIcon } from '@phosphor-icons/react/dist/ssr/Airplane';
import { CaretRight as CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';

import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { paths } from '@/paths';
import { FlightSeatBar, hasFlightSeatCounts } from '@/components/main/flight/flight-seat-bar';

export function FlightPastRow({ flight }) {
  const router = useRouter();
  const theme = useTheme();

  if (!flight) {
    return null;
  }

  const displayName = formatFlightNameForDisplay(flight.name);
  const showSeatBar = hasFlightSeatCounts(flight);
  const tileBg =
    theme.palette.mode === 'dark'
      ? alpha(theme.palette.grey[600], 0.35)
      : alpha(theme.palette.grey[500], 0.12);

  const handleNavigate = () => {
    router.push(paths.main.flights.details(flight._id));
  };

  const dateLine = dayjs(flight.flight_date).format('ddd, MMM D, YYYY');
  const subtitle = showSeatBar ? dateLine : `${dateLine} · Capacity ${flight.capacity}`;

  return (
    <Box
      onClick={handleNavigate}
      onKeyUp={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          handleNavigate();
        }
      }}
      role="button"
      tabIndex={0}
      sx={{
        display: 'flex',
        flexDirection: 'row',
        flexWrap: { xs: 'wrap', md: 'nowrap' },
        alignItems: 'center',
        gap: { xs: 1.5, md: 2 },
        px: { xs: 1.5, sm: 2 },
        py: 1.5,
        borderRadius: 1,
        cursor: 'pointer',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        minWidth: 0,
        '&:hover': {
          bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.06 : 0.04),
        },
      }}
    >
      <Stack direction="row" spacing={2} sx={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
        <Box
          sx={{
            flexShrink: 0,
            bgcolor: tileBg,
            borderRadius: 1.5,
            p: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AirplaneIcon size={22} color={theme.palette.text.secondary} weight="fill" aria-hidden />
        </Box>
        <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }} noWrap title={displayName}>
            {displayName}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {subtitle}
          </Typography>
        </Stack>
      </Stack>

      {showSeatBar ? (
        <Box
          sx={{
            order: { xs: 3, md: 2 },
            width: { xs: '100%', md: 260 },
            maxWidth: { md: 280 },
            flexShrink: 0,
          }}
        >
          <FlightSeatBar
            flightName={displayName}
            capacity={flight.capacity}
            veterans={flight.veterans}
            guardians={flight.guardians}
            crew={flight.crew}
          />
        </Box>
      ) : null}

      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', flexShrink: 0, order: { xs: 2, md: 3 } }}
      >
        <Chip
          label="Completed"
          color="default"
          size="small"
          icon={<CheckCircle weight="fill" />}
          sx={{ flexShrink: 0, display: { xs: 'none', sm: 'inline-flex' } }}
        />
        <CaretRightIcon size={18} color={theme.palette.text.secondary} aria-hidden />
      </Stack>
    </Box>
  );
}