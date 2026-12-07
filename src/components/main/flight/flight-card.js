'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { AirplaneTilt as AirplaneTiltIcon } from '@phosphor-icons/react/dist/ssr/AirplaneTilt';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle } from '@phosphor-icons/react/dist/ssr/Circle';
import { Calendar } from '@phosphor-icons/react/dist/ssr/Calendar';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';

import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { FlightExportMenu } from './flight-export-menu';

export function FlightCard({ flight }) {
  const router = useRouter();

  if (!flight) {
    return null;
  }

  const isCompleted = flight.completed;
  const statusColor = isCompleted ? 'info' : 'success';
  const statusLabel = isCompleted ? 'Completed' : 'Active';
  const displayName = formatFlightNameForDisplay(flight.name);

  const handleFlightClick = () => {
    router.push(`/flights/details?id=${flight._id}`);
  };

  return (
    <Card 
      onClick={handleFlightClick}
      sx={{ 
        height: '100%',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s',
        '&:hover': {
          boxShadow: 3
        }
      }}
    >
      <CardContent sx={{ 
        pt: 2, 
        px: 2, 
        pb: '16px !important',
        '&:last-child': { 
          paddingBottom: '16px !important' 
        }
      }}>
        <Stack spacing={2}>
          {/* Header: icon + export on one row; title and status use full card width */}
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <Box
                sx={{
                  bgcolor: 'var(--mui-palette-background-level1)',
                  borderRadius: 1.5,
                  p: '12px',
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AirplaneTiltIcon
                  size={40}
                  color={isCompleted ? 'var(--mui-palette-info-main)' : 'var(--mui-palette-success-main)'}
                  weight="fill"
                />
              </Box>
              <FlightExportMenu flightName={flight.name} stopPropagation={true} />
            </Stack>
            <Box sx={{ minWidth: 0 }}>
              <Box
                component="h3"
                title={displayName}
                sx={(theme) => ({
                  fontWeight: 600,
                  color: 'text.primary',
                  mb: 0.5,
                  fontSize: theme.typography.h6.fontSize,
                  lineHeight: theme.typography.h6.lineHeight,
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
          </Stack>

          {/* Flight Details */}
          <Stack spacing={1.5}>
            {/* Flight Date */}
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Calendar size={20} color="var(--mui-palette-text-secondary)" weight="regular" />
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
                  Flight Date
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {dayjs(flight.flight_date).format('MMMM DD, YYYY')}
                </Typography>
              </Box>
            </Stack>

            {/* Capacity */}
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Users size={20} color="var(--mui-palette-text-secondary)" weight="regular" />
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
                  Capacity
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {flight.capacity} {flight.capacity === 1 ? 'person' : 'people'}
                </Typography>
              </Box>
            </Stack>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
