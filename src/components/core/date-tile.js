'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { dayjs } from '@/lib/dayjs';

const TILE_WIDTH = 46;
const TILE_HEIGHT = 48;
const MONTH_BAND_HEIGHT = 15;

const DARK_MONTH_BAND = '#1d4f91';

/**
 * Compact calendar-style application date tile for grid rows and cards.
 */
export function DateTile({ value }) {
  if (!value) {
    return (
      <Typography component="span" variant="body2" color="text.secondary">
        —
      </Typography>
    );
  }

  const parsed = dayjs(value);
  if (!parsed.isValid()) {
    return (
      <Typography component="span" variant="body2" color="text.secondary">
        —
      </Typography>
    );
  }

  const month = parsed.format('MMM').toUpperCase();
  const day = parsed.format('D');
  const year = parsed.format('YYYY');

  return (
    <Box
      aria-label={parsed.format('MMMM D, YYYY')}
      sx={(theme) => ({
        width: TILE_WIDTH,
        minWidth: TILE_WIDTH,
        height: TILE_HEIGHT,
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        flexShrink: 0,
        ...theme.applyStyles('dark', {
          bgcolor: 'background.level1',
        }),
      })}
    >
      <Box
        sx={(theme) => ({
          height: MONTH_BAND_HEIGHT,
          minHeight: MONTH_BAND_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: theme.palette.primary.main,
          color: theme.palette.primary.contrastText,
          ...theme.applyStyles('dark', {
            bgcolor: DARK_MONTH_BAND,
            color: '#fff',
          }),
        })}
      >
        <Typography
          component="span"
          sx={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.08em',
            lineHeight: 1,
            color: 'inherit',
          }}
        >
          {month}
        </Typography>
      </Box>
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.125,
          px: 0.25,
          pt: 0.25,
          pb: '1px',
        }}
      >
        <Typography component="span" sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.1, color: 'text.primary' }}>
          {day}
        </Typography>
        <Typography component="span" sx={{ fontSize: 10, fontWeight: 500, lineHeight: 1.1, color: 'text.secondary' }}>
          {year}
        </Typography>
      </Box>
    </Box>
  );
}

export const DATE_TILE_DIMENSIONS = { width: TILE_WIDTH, height: TILE_HEIGHT };
