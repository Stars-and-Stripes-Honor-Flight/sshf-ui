'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { TOUCH_FIELD_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const CONTEXT_TOGGLE_SX = {
  textTransform: 'none',
  borderRadius: '8px',
  whiteSpace: 'nowrap',
  flexShrink: 0,
  borderColor: 'divider',
  ...TOUCH_TARGET_SX,
};

function activeContextToggleSx(active) {
  return active
    ? {
        borderColor: 'primary.main',
        bgcolor: 'primary.50',
        color: 'primary.main',
        '&:hover': {
          borderColor: 'primary.dark',
          bgcolor: 'primary.100',
        },
      }
    : {};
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
        bgcolor: 'action.hover',
        borderRadius: 1,
      }}
    >
      {isTraining ? (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            rowGap: 1,
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0, lineHeight: 1 }}>
            Training
          </Typography>
          <FormControl
            size="small"
            sx={{
              width: { xs: '100%', md: 'auto' },
              minWidth: { md: 200 },
              flex: { md: '1 1 180px' },
              maxWidth: { md: 320 },
              ...TOUCH_FIELD_SX,
              '& label + .MuiInputBase-root': { mt: 0 },
              '& .MuiInputBase-input': { fontSize: '0.875rem' },
            }}
          >
            <InputLabel id="roster-context-training-type-label">Training type</InputLabel>
            <Select
              labelId="roster-context-training-type-label"
              label="Training type"
              size="small"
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
          <Button
            type="button"
            variant="outlined"
            aria-pressed={trainingGuardiansFocus}
            onClick={() => onTrainingGuardiansFocusChange(!trainingGuardiansFocus)}
            sx={{
              ...CONTEXT_TOGGLE_SX,
              ...activeContextToggleSx(trainingGuardiansFocus),
              width: { xs: '100%', md: 'auto' },
            }}
          >
            Guardians focus
          </Button>
        </Stack>
      ) : (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0 }}>
            Mail Call
          </Typography>
          <Button
            type="button"
            variant="outlined"
            aria-pressed={missingMailOnly}
            onClick={() => onMissingMailOnlyChange(!missingMailOnly)}
            sx={{
              ...CONTEXT_TOGGLE_SX,
              ...activeContextToggleSx(missingMailOnly),
            }}
          >
            Missing mail only
          </Button>
        </Stack>
      )}
    </Box>
  );
}