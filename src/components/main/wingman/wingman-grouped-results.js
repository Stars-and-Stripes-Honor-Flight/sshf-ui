'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { HomeSearchResultRow } from '@/components/main/overview/home-search-results';

const WINGMAN_CARD_LIMIT = 5;

export function wingmanDisplayRows(rows = []) {
  return rows.slice(0, WINGMAN_CARD_LIMIT);
}

function RowLink({ row, onActivate }) {
  return (
    <Card
      variant="outlined"
      sx={(theme) => ({
        borderColor: 'divider',
        ...theme.applyStyles('dark', {
          borderColor: 'rgba(255, 255, 255, 0.12)',
          bgcolor: 'rgba(255, 255, 255, 0.03)',
        }),
      })}
    >
      <CardContent sx={{ py: 0.75, px: 1.25, '&:last-child': { pb: 0.75 } }}>
        <Box onClick={onActivate} sx={{ display: 'block' }}>
          <HomeSearchResultRow row={row} wingman />
        </Box>
      </CardContent>
    </Card>
  );
}

export function WingmanGroupedResults({ rows = [], onRowActivate }) {
  const limited = wingmanDisplayRows(rows);
  const veteranRows = limited.filter((row) => row.type === 'Veteran');
  const guardianRows = limited.filter((row) => row.type === 'Guardian');

  return (
    <Stack spacing={2}>
      {veteranRows.length > 0 ? (
        <Box>
          <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Veterans
          </Typography>
          <Stack spacing={1}>
            {veteranRows.map((row) => (
              <RowLink key={row.id} row={row} onActivate={onRowActivate} />
            ))}
          </Stack>
        </Box>
      ) : null}
      {guardianRows.length > 0 ? (
        <Box>
          <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Guardians
          </Typography>
          <Stack spacing={1}>
            {guardianRows.map((row) => (
              <RowLink key={row.id} row={row} onActivate={onRowActivate} />
            ))}
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}