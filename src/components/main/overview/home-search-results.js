'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { paths } from '@/paths';
import { EmptyState } from '@/components/core/empty-state';

function detailPath(row) {
  return row.type === 'Guardian'
    ? paths.main.guardians.details(row.id)
    : paths.main.veterans.details(row.id);
}

function ResultDetail({ children }) {
  if (!children) {
    return null;
  }
  return (
    <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
      {children}
    </Typography>
  );
}

export function HomeSearchResultRow({ row, wingman = false }) {
  const theme = useTheme();

  return (
    <Link
      component={RouterLink}
      href={detailPath(row)}
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        minHeight: { xs: '44px', md: 'auto' },
        py: 0.75,
        textDecoration: 'none',
        ...(wingman
          ? {
              color: 'inherit',
              ...theme.applyStyles('dark', {
                '& .MuiTypography-root': {
                  color: 'rgba(255, 255, 255, 0.87)',
                },
                '& .MuiTypography-colorTextSecondary': {
                  color: 'rgba(255, 255, 255, 0.72)',
                },
              }),
            }
          : {
              color: 'primary.main',
            }),
      }}
    >
      <Typography
        component="span"
        variant="body2"
        sx={{
          fontWeight: 600,
          ...theme.applyStyles('dark', {
            color: wingman ? 'rgba(255, 255, 255, 0.92)' : 'text.primary',
          }),
        }}
      >
        {row.name}
      </Typography>
      <ResultDetail>{row.flight}</ResultDetail>
      <ResultDetail>{row.status}</ResultDetail>
      <ResultDetail>{row.bus}</ResultDetail>
    </Link>
  );
}

const ACTION_BUTTON_SX = {
  minHeight: { xs: '44px', md: '32px' },
};

export function HomeSearchResults({
  loading,
  error,
  needsUpdate,
  onEditNeedsUpdate,
  rows,
  onClear,
  onNext,
  onPrevious,
  hasNext,
  hasPrevious,
  adhocEnabled,
  onShowQuery,
}) {
  const veteranRows = rows.filter((row) => row.type === 'Veteran');
  const guardianRows = rows.filter((row) => row.type === 'Guardian');

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (needsUpdate) {
    return (
      <Alert severity="warning" role="alert">
        <Typography variant="body2" sx={{ mb: 1 }}>
          This saved search needs update.{' '}
          {needsUpdate.reason ?? ''}
        </Typography>
        <Button size="small" onClick={onEditNeedsUpdate}>
          Edit
        </Button>
      </Alert>
    );
  }

  if (error) {
    return (
      <Alert severity="error" role="alert">
        {error}
      </Alert>
    );
  }

  if (!rows.length) {
    return (
      <Stack spacing={2}>
        <EmptyState message="No matching records" actionLabel="Clear filters" onAction={onClear} />
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
          {hasPrevious ? (
            <Button size="small" sx={ACTION_BUTTON_SX} onClick={onPrevious}>
              Previous
            </Button>
          ) : null}
          {hasNext ? (
            <Button size="small" sx={ACTION_BUTTON_SX} onClick={onNext}>
              Next
            </Button>
          ) : null}
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      {veteranRows.length > 0 ? (
        <Box>
          <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Veterans
          </Typography>
          <Stack spacing={0}>
            {veteranRows.map((row) => (
              <HomeSearchResultRow key={row.id} row={row} />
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
              <HomeSearchResultRow key={row.id} row={row} />
            ))}
          </Stack>
        </Box>
      ) : null}

      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        {hasPrevious ? (
          <Button size="small" sx={ACTION_BUTTON_SX} onClick={onPrevious}>
            Previous
          </Button>
        ) : null}
        {hasNext ? (
          <Button size="small" sx={ACTION_BUTTON_SX} onClick={onNext}>
            Next
          </Button>
        ) : null}
        {adhocEnabled ? (
          <Button size="small" sx={ACTION_BUTTON_SX} onClick={onShowQuery}>
            Show query
          </Button>
        ) : null}
      </Stack>
    </Stack>
  );
}