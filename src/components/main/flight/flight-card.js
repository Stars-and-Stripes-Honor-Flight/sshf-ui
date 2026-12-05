'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle } from '@phosphor-icons/react/dist/ssr/Circle';

import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { FlightExportMenu } from './flight-export-menu';

const OPEN_ROSTER_SX = {
  minHeight: { xs: 44, md: 40 },
  fontSize: (theme) => theme.typography.button.fontSize,
  flexShrink: 0,
};

export function FlightCard({ flight, focusOnMount = false, onFocused }) {
  const router = useRouter();
  const cardRef = React.useRef(null);
  const titleId = React.useId();

  React.useEffect(() => {
    if (focusOnMount && cardRef.current) {
      cardRef.current.focus();
      onFocused?.();
    }
  }, [focusOnMount, onFocused]);

  if (!flight) {
    return null;
  }

  const isCompleted = flight.completed;
  const statusColor = isCompleted ? 'info' : 'success';
  const statusLabel = isCompleted ? 'Completed' : 'Active';

  const handleFlightClick = () => {
    router.push(`/flights/details?id=${flight._id}`);
  };

  const handleOpenRoster = (event) => {
    event.stopPropagation();
    router.push(`/flights/details?id=${flight._id}`);
  };

  const formattedDate = dayjs(flight.flight_date).format('ddd, MMM D, YYYY');

  return (
    <Card
      ref={cardRef}
      tabIndex={-1}
      role="group"
      aria-labelledby={titleId}
      onClick={handleFlightClick}
      sx={{
        height: '100%',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s',
        '&:hover': {
          boxShadow: 3,
        },
        '&:focus': {
          outline: '2px solid var(--mui-palette-primary-main)',
          outlineOffset: 2,
        },
      }}
    >
      <CardContent
        sx={{
          pt: 2,
          px: 2,
          pb: '16px !important',
          '&:last-child': {
            paddingBottom: '16px !important',
          },
        }}
      >
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1, minWidth: 0, pr: 1 }}>
              <Typography
                id={titleId}
                variant="h6"
                component="h3"
                sx={{
                  fontWeight: 600,
                  color: 'text.primary',
                  mb: 0.5,
                }}
              >
                {formatFlightNameForDisplay(flight.name)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {formattedDate}
              </Typography>
            </Box>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
              <Chip
                label={statusLabel}
                color={statusColor}
                size="small"
                icon={isCompleted ? <CheckCircle weight="fill" /> : <Circle weight="fill" />}
                sx={{
                  borderRadius: 1,
                  fontWeight: 'medium',
                  height: '24px',
                  flexShrink: 0,
                  '& .MuiChip-label': {
                    overflow: 'visible',
                    textOverflow: 'clip',
                    whiteSpace: 'nowrap',
                  },
                }}
              />
              <FlightExportMenu flightName={flight.name} stopPropagation={true} />
            </Stack>
          </Stack>

          <Divider />

          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Typography variant="body2" color="text.secondary">
              {flight.capacity} {flight.capacity === 1 ? 'person' : 'people'} capacity
            </Typography>
            <Button
              variant="contained"
              onClick={handleOpenRoster}
              aria-describedby={titleId}
              sx={OPEN_ROSTER_SX}
            >
              Open Roster
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}