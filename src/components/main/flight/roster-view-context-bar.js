'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { RosterFilterToggleButton } from '@/components/main/flight/roster-filter-toggle-button';
import { TOUCH_FIELD_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const STRIP_SX = {
  py: 1,
  px: 1.5,
  mt: 0.5,
  bgcolor: '#f0f6ff',
  border: '1px solid #dbeafe',
  borderRadius: 1,
};

function ContextTitle({ children }) {
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
      <Box
        component="span"
        aria-hidden
        sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main', flexShrink: 0 }}
      />
      <Typography variant="body2" component="span" sx={{ fontWeight: 600, color: 'primary.main' }}>
        {children}
      </Typography>
    </Stack>
  );
}

function TrainingTypeSelect({ trainingTypeFilter, onTrainingTypeFilterChange, trainingTypeOptions, fullWidth }) {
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
          bgcolor: '#fff',
          fontSize: '0.875rem',
        },
      }}
    >
      <InputLabel id="roster-context-training-type-label">Training type</InputLabel>
      <Select
        labelId="roster-context-training-type-label"
        label="Training type"
        multiple
        value={trainingTypeFilter}
        onChange={(event) => {
          const value = event.target.value;
          onTrainingTypeFilterChange(typeof value === 'string' ? value.split(',') : value);
        }}
        renderValue={(selected) => (selected.length === 0 ? 'All types' : selected.join(', '))}
        inputProps={{ 'aria-label': 'Training type' }}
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
}) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  if (activityPreset !== ACTIVITY_PRESETS.TRAINING && activityPreset !== ACTIVITY_PRESETS.MAIL_CALL) {
    return null;
  }

  const isTraining = activityPreset === ACTIVITY_PRESETS.TRAINING;

  return (
    <Box
      role="region"
      aria-label={isTraining ? 'Training view filters' : 'Mail Call view filters'}
      data-roster-view-context-bar="true"
      sx={STRIP_SX}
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
                gridTemplateColumns: '1fr 1fr',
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
                sx={{ width: '100%', minWidth: 0 }}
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
          <RosterFilterToggleButton
            active={missingMailOnly}
            onChange={onMissingMailOnlyChange}
            aria-label="Missing mail only"
            sx={{ width: '100%', ...TOUCH_TARGET_SX }}
          >
            Missing mail only
          </RosterFilterToggleButton>
        </Stack>
      )}
    </Box>
  );
}