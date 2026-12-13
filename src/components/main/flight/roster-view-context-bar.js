'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme } from '@mui/material/styles';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { RosterFilterToggleButton } from '@/components/main/flight/roster-filter-toggle-button';
import { ROSTER_DARK_PRIMARY, rosterAccessiblePrimaryColor } from '@/components/main/flight/roster-accessible-primary';
import { TOUCH_FIELD_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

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

function TrainingTypeSelect({ trainingTypeFilter, onTrainingTypeFilterChange, trainingTypeOptions, fullWidth }) {
  const theme = useTheme();
  return (
    <FormControl
      size="small"
      variant="outlined"
      fullWidth={fullWidth}
      sx={{
        minWidth: { md: 200 },
        flex: { md: '1 1 180px' },
        maxWidth: { md: 320 },
        ...TOUCH_FIELD_SX,
        '& .MuiOutlinedInput-root': {
          bgcolor: theme.palette.background.paper,
          fontSize: '0.875rem',
        },
      }}
    >
      <Select
        multiple
        displayEmpty
        value={trainingTypeFilter}
        onChange={(event) => {
          const value = event.target.value;
          onTrainingTypeFilterChange(typeof value === 'string' ? value.split(',') : value);
        }}
        renderValue={(selected) => (selected.length === 0 ? 'All types' : selected.join(', '))}
        inputProps={{ 'aria-label': 'Training type' }}
        notched={false}
      >
        {trainingTypeOptions.map((type) => (
          <MenuItem key={type} value={type}>
            {type}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

export function RosterViewContextBar({
  activityPreset,
  trainingTypeFilter,
  onTrainingTypeFilterChange,
  trainingTypeOptions,
  trainingGuardiansFocus,
  onTrainingGuardiansFocusChange,
  missingMailOnly,
  onMissingMailOnlyChange,
  mailCallVeteransFocus,
  onMailCallVeteransFocusChange,
}) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const isDark = theme.palette.mode === 'dark';

  if (activityPreset !== ACTIVITY_PRESETS.TRAINING && activityPreset !== ACTIVITY_PRESETS.MAIL_CALL) {
    return null;
  }

  const isTraining = activityPreset === ACTIVITY_PRESETS.TRAINING;

  return (
    <Box
      role="region"
      aria-label={isTraining ? 'Training view filters' : 'Mail Call view filters'}
      data-roster-view-context-bar="true"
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
      {isTraining ? (
        isDesktop ? (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ gap: 1, minHeight: 40 }}>
            <ContextTitle>Training filters</ContextTitle>
            <TrainingTypeSelect
              trainingTypeFilter={trainingTypeFilter}
              onTrainingTypeFilterChange={onTrainingTypeFilterChange}
              trainingTypeOptions={trainingTypeOptions}
              fullWidth={false}
            />
            <RosterFilterToggleButton
              active={trainingGuardiansFocus}
              onChange={onTrainingGuardiansFocusChange}
              aria-label="Guardians focus"
            >
              Guardians focus
            </RosterFilterToggleButton>
            <Box sx={{ flex: 1 }} />
            <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
              Only shown in Training view
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1}>
            <ContextTitle>Training filters</ContextTitle>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) auto',
                gap: 1,
                width: '100%',
                minWidth: 0,
              }}
            >
              <TrainingTypeSelect
                trainingTypeFilter={trainingTypeFilter}
                onTrainingTypeFilterChange={onTrainingTypeFilterChange}
                trainingTypeOptions={trainingTypeOptions}
                fullWidth
              />
              <RosterFilterToggleButton
                active={trainingGuardiansFocus}
                onChange={onTrainingGuardiansFocusChange}
                aria-label="Guardians focus"
                sx={{ width: 'auto', maxWidth: '100%' }}
              >
                Guardians focus
              </RosterFilterToggleButton>
            </Box>
          </Stack>
        )
      ) : isDesktop ? (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ gap: 1, minHeight: 40 }}>
          <ContextTitle>Mail Call filters</ContextTitle>
          <RosterFilterToggleButton
            active={mailCallVeteransFocus}
            onChange={onMailCallVeteransFocusChange}
            aria-label="Veterans focus"
          >
            Veterans focus
          </RosterFilterToggleButton>
          <RosterFilterToggleButton
            active={missingMailOnly}
            onChange={onMissingMailOnlyChange}
            aria-label="Missing mail only"
          >
            Missing mail only
          </RosterFilterToggleButton>
          <Box sx={{ flex: 1 }} />
          <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
            Only shown in Mail Call view
          </Typography>
        </Stack>
      ) : (
        <Stack spacing={1}>
          <ContextTitle>Mail Call filters</ContextTitle>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
              gap: 1,
              width: '100%',
              minWidth: 0,
            }}
          >
            <RosterFilterToggleButton
              active={mailCallVeteransFocus}
              onChange={onMailCallVeteransFocusChange}
              aria-label="Veterans focus"
              sx={{ width: '100%', ...TOUCH_TARGET_SX, px: 1.5, whiteSpace: 'nowrap' }}
            >
              Veterans focus
            </RosterFilterToggleButton>
            <RosterFilterToggleButton
              active={missingMailOnly}
              onChange={onMissingMailOnlyChange}
              aria-label="Missing mail only"
              sx={{ width: '100%', ...TOUCH_TARGET_SX, px: 1.5, whiteSpace: 'nowrap' }}
            >
              Missing mail only
            </RosterFilterToggleButton>
          </Box>
        </Stack>
      )}
    </Box>
  );
}