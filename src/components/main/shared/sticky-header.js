'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { StickyHeaderShell } from '@/components/main/shared/sticky-header-shell';

export function StickyHeader({
  name,
  status,
  statusColor,
  additionalInfo,
  type = 'veteran',
  nickname,
  fullName,
}) {
  const displayName = nickname || name;
  if (!displayName) return null;

  return (
    <StickyHeaderShell>
      <Stack
        direction="row"
        spacing={2}
        alignItems="center"
        justifyContent="space-between"
        sx={{
          maxWidth: 'var(--Content-maxWidth)',
          margin: '0 auto',
          width: '100%',
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center" flex={1} sx={{ minWidth: 0 }}>
          {nickname ? (
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 'bold',
                  color: 'primary.main',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {nickname}
              </Typography>
              {fullName ? (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    display: { xs: 'none', sm: 'block' },
                    fontStyle: 'italic',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {fullName}
                </Typography>
              ) : null}
            </Box>
          ) : (
            <Typography
              variant="h6"
              sx={{
                fontWeight: 'bold',
                color: 'primary.main',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                flex: 1,
                minWidth: 0,
              }}
            >
              {name}
            </Typography>
          )}
          {status ? (
            <Chip
              label={status}
              color={statusColor || 'default'}
              size="small"
              sx={{
                borderRadius: 1,
                fontWeight: 'medium',
                flexShrink: 0,
              }}
            />
          ) : null}
          {additionalInfo ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                display: { xs: 'none', sm: 'block' },
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {additionalInfo}
            </Typography>
          ) : null}
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            flexShrink: 0,
            display: { xs: 'none', md: 'block' },
          }}
        >
          {type === 'veteran' ? 'Editing Veteran' : 'Editing Guardian'}
        </Typography>
      </Stack>
    </StickyHeaderShell>
  );
}