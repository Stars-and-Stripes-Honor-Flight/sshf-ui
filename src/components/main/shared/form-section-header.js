'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export function FormSectionHeader({ icon: Icon, title, actions }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      sx={{ mb: 3, flexWrap: 'wrap', columnGap: 2, rowGap: 1.5 }}
    >
      <Stack direction="row" alignItems="center" spacing={2}>
        <Box
          sx={{
            backgroundColor: 'primary.main',
            width: 4,
            height: 24,
            borderRadius: 1,
          }}
        />
        <Stack direction="row" spacing={1} alignItems="center">
          {Icon && (
            <Icon
              size={24}
              weight="bold"
              color="var(--mui-palette-primary-main)"
            />
          )}
          <Typography
            variant="h6"
            tabIndex={-1}
            sx={{ fontWeight: 'bold' }}
          >
            {title}
          </Typography>
        </Stack>
      </Stack>
      {actions ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 1 }}>
          {actions}
        </Box>
      ) : null}
    </Stack>
  );
}

