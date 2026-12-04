'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { CREW_POSITION_OPTIONS } from '@/components/main/flight/flight-roster-controls-storage';
export function RosterFiltersDialog({
  anchorEl,
  open,
  onClose,
  filteredCount,
  crewFilter,
  onCrewFilterChange,
  assignedCallerFilter,
  onAssignedCallerFilterChange,
  callers,
  showPlaneFilter,
  planeFilter,
  onPlaneFilterChange,
  activityPreset,
  trainingTypeFilter,
  onTrainingTypeFilterChange,
  trainingTypeOptions,
  trainingGuardiansFocus,
  onTrainingGuardiansFocusChange,
  missingMailOnly,
  onMissingMailOnlyChange,
  busFilter,
  onBusFilterClear,
  onCrewFilterClear,
  onCallerFilterClear,
}) {
  const isBottomSheet = useMediaQuery('(max-width:899px)');

  if (!open) {
    return null;
  }

  return (
    <Popper
      open={open}
      anchorEl={anchorEl}
      placement={isBottomSheet ? 'top' : 'bottom-start'}
      role="dialog"
      aria-labelledby="roster-filters-title"
      data-presentation={isBottomSheet ? 'bottom-sheet' : undefined}
      sx={{
        zIndex: (theme) => theme.zIndex.modal,
        ...(isBottomSheet && {
          width: '100%',
          maxWidth: '100%',
          left: '0 !important',
          right: 0,
          transform: 'none !important',
          position: 'fixed !important',
          bottom: 0,
          top: 'auto !important',
        }),
      }}
    >
      <ClickAwayListener onClickAway={onClose}>
        <Paper
          elevation={8}
          sx={{
            p: 2,
            width: isBottomSheet ? '100vw' : 360,
            maxWidth: '100%',
            borderTopLeftRadius: isBottomSheet ? 16 : 8,
            borderTopRightRadius: isBottomSheet ? 16 : 8,
          }}
        >
          <Typography id="roster-filters-title" variant="h6" sx={{ mb: 1 }}>
            Filters
          </Typography>
          <Stack spacing={2}>
            {(activityPreset === ACTIVITY_PRESETS.TRAINING || activityPreset === ACTIVITY_PRESETS.MAIL_CALL) ? (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  View options
                </Typography>
                <Stack spacing={2}>
                  {activityPreset === ACTIVITY_PRESETS.TRAINING ? (
                    <>
                      <Chip
                        label="Guardians focus"
                        clickable
                        component="button"
                        type="button"
                        color={trainingGuardiansFocus ? 'primary' : 'default'}
                        variant={trainingGuardiansFocus ? 'filled' : 'outlined'}
                        aria-pressed={trainingGuardiansFocus}
                        onClick={() => onTrainingGuardiansFocusChange((current) => !current)}
                        sx={{ alignSelf: 'flex-start' }}
                      />
                      <TextField
                        select
                        size="small"
                        label="Training type"
                        value={trainingTypeFilter}
                        onChange={(event) => {
                          const value = event.target.value;
                          onTrainingTypeFilterChange(typeof value === 'string' ? value.split(',') : value);
                        }}
                        SelectProps={{
                          multiple: true,
                          displayEmpty: true,
                          renderValue: (selected) => (
                            selected.length === 0 ? 'All types' : selected.join(', ')
                          ),
                        }}
                        fullWidth
                      >
                        {trainingTypeOptions.map((type) => (
                          <MenuItem key={type} value={type}>
                            {type}
                          </MenuItem>
                        ))}
                      </TextField>
                    </>
                  ) : null}
                  {activityPreset === ACTIVITY_PRESETS.MAIL_CALL ? (
                    <Chip
                      label="Missing mail only"
                      clickable
                      component="button"
                      type="button"
                      color={missingMailOnly ? 'primary' : 'default'}
                      variant={missingMailOnly ? 'filled' : 'outlined'}
                      aria-pressed={missingMailOnly}
                      onClick={() => onMissingMailOnlyChange((current) => !current)}
                      sx={{ alignSelf: 'flex-start' }}
                    />
                  ) : null}
                </Stack>
              </Box>
            ) : null}

            <FormControl fullWidth size="small">
              <InputLabel id="roster-filters-crew-label">Crew</InputLabel>
              <Select
                labelId="roster-filters-crew-label"
                label="Crew"
                value={crewFilter}
                onChange={(e) => onCrewFilterChange(e.target.value)}
                inputProps={{ 'aria-label': 'Crew' }}
              >
                <MenuItem value="all" data-value="all">
                  All Passengers
                </MenuItem>
                <MenuItem value="any" data-value="any">
                  Any crew
                </MenuItem>
                {CREW_POSITION_OPTIONS.map((position) => (
                  <MenuItem key={position} value={position} data-value={position}>
                    {position}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel id="roster-filters-caller-label">Caller</InputLabel>
              <Select
                labelId="roster-filters-caller-label"
                label="Caller"
                value={assignedCallerFilter}
                onChange={(e) => onAssignedCallerFilterChange(e.target.value)}
                inputProps={{ 'aria-label': 'Caller' }}
              >
                <MenuItem value="all">All callers</MenuItem>
                {callers.map((caller) => (
                  <MenuItem key={caller} value={caller}>
                    {caller}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {showPlaneFilter ? (
              <FormControl fullWidth size="small">
                <InputLabel id="roster-filters-plane-label">Plane</InputLabel>
                <Select
                  labelId="roster-filters-plane-label"
                  label="Plane"
                  value={planeFilter}
                  onChange={(e) => onPlaneFilterChange(e.target.value)}
                  inputProps={{ 'aria-label': 'Plane' }}
                >
                  <MenuItem value="all">All Planes</MenuItem>
                  <MenuItem value="Alpha">Alpha</MenuItem>
                  <MenuItem value="Bravo">Bravo</MenuItem>
                  <MenuItem value="None">None</MenuItem>
                </Select>
              </FormControl>
            ) : null}

            {isBottomSheet ? (
              <Button fullWidth variant="contained" onClick={onClose}>
                {`Show ${filteredCount}`}
              </Button>
            ) : (
              <Button onClick={onClose} sx={{ alignSelf: 'flex-end' }}>
                Close
              </Button>
            )}
          </Stack>
        </Paper>
      </ClickAwayListener>
    </Popper>
  );
}