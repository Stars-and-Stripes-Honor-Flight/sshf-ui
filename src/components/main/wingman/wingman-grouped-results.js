'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { HomeSearchResultRow } from '@/components/main/overview/home-search-results';

const WINGMAN_CARD_LIMIT = 5;

export function wingmanDisplayRows(rows = []) {
  return rows.slice(0, WINGMAN_CARD_LIMIT);
}

function RowLink({ row, onActivate }) {
  return (
    <Box onClick={onActivate} sx={{ display: 'contents' }}>
      <HomeSearchResultRow row={row} />
    </Box>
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
          <Stack spacing={0}>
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
          <Stack spacing={0}>
            {guardianRows.map((row) => (
              <RowLink key={row.id} row={row} onActivate={onRowActivate} />
            ))}
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}