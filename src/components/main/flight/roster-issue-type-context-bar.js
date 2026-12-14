'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { RosterFilterToggleButton } from '@/components/main/flight/roster-filter-toggle-button';
import { ROSTER_DARK_PRIMARY, rosterAccessiblePrimaryColor } from '@/components/main/flight/roster-accessible-primary';

function ContextTitle({ children }) {
  const theme = useTheme();
  const titleColor = rosterAccessiblePrimaryColor(theme);
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
      <Box
        component="span"
        aria-hidden
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: theme.palette.mode === 'dark' ? ROSTER_DARK_PRIMARY : 'primary.main',
          flexShrink: 0,
        }}
      />
      <Typography variant="body2" component="span" sx={{ fontWeight: 600, color: titleColor }}>
        {children}
      </Typography>
    </Stack>
  );
}

/**
 * Desktop Ops row for issue-type filtering (matches Mail Call / Training context bar chrome).
 */
export function RosterIssueTypeContextBar({
  activityPreset,
  issueTypeOptions,
  issueTypeFilter,
  onIssueTypeFilterChange,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  if (activityPreset !== ACTIVITY_PRESETS.OPS || !issueTypeOptions?.length) {
    return null;
  }

  const activeId =
    issueTypeFilter && issueTypeFilter !== 'all' && issueTypeOptions.some((option) => option.id === issueTypeFilter)
      ? issueTypeFilter
      : 'all';

  const handleSelect = (id) => {
    if (id === 'all' || id === activeId) {
      onIssueTypeFilterChange('all');
      return;
    }
    onIssueTypeFilterChange(id);
  };

  return (
    <Box
      role="region"
      aria-label="Issue type filters"
      data-roster-issue-type-context-bar="true"
      sx={{
        py: 1,
        px: 1.5,
        mt: 0.5,
        borderRadius: 1,
        bgcolor: alpha(theme.palette.primary.main, isDark ? 0.14 : 0.06),
        border: '1px solid',
        borderColor: alpha(theme.palette.primary.main, isDark ? 0.32 : 0.2),
      }}
    >
      <Stack spacing={1}>
        <ContextTitle>Issue type</ContextTitle>
        <Box
          role="group"
          aria-label="Issue type"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            width: '100%',
            minWidth: 0,
            alignItems: 'center',
          }}
        >
          <RosterFilterToggleButton
            active={activeId === 'all'}
            onChange={() => handleSelect('all')}
            aria-label="All issue types"
          >
            All
          </RosterFilterToggleButton>
          {issueTypeOptions.map((option) => (
            <RosterFilterToggleButton
              key={option.id}
              active={activeId === option.id}
              onChange={() => handleSelect(option.id)}
              aria-label={`${option.label} (${option.count})`}
            >
              {`${option.label} (${option.count})`}
            </RosterFilterToggleButton>
          ))}
        </Box>
      </Stack>
    </Box>
  );
}