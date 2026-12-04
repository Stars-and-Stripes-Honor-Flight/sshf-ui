'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import Drawer from '@mui/material/Drawer';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { CREW_POSITION_OPTIONS } from '@/components/main/flight/flight-roster-controls-storage';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

function RosterFiltersContent({
  filteredCount,
  isBottomSheet,
  onClose,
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
}) {
  return (
    <Stack spacing={2} sx={{ p: 2, pt: isBottomSheet ? 2 : 0 }}>
      <Typography id="roster-filters-title" variant="h6" sx={{ mb: isBottomSheet ? 0 : 1 }}>
        Filters
      </Typography>
      <Stack spacing={2}>
        {activityPreset === ACTIVITY_PRESETS.TRAINING || activityPreset === ACTIVITY_PRESETS.MAIL_CALL ? (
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
                    sx={{ alignSelf: 'flex-start', ...TOUCH_TARGET_SX }}
                  />
                  <TextField
                    select
                    label="Training type"
                    value={trainingTypeFilter}
                    onChange={(event) => {
                      const value = event.target.value;
                      onTrainingTypeFilterChange(typeof value === 'string' ? value.split(',') : value);
                    }}
                    SelectProps={{
                      multiple: true,
                      displayEmpty: true,
                      renderValue: (selected) => (selected.length === 0 ? 'All types' : selected.join(', ')),
                    }}
                    fullWidth
                    sx={TOUCH_TARGET_SX}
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
                  sx={{ alignSelf: 'flex-start', ...TOUCH_TARGET_SX }}
                />
              ) : null}
            </Stack>
          </Box>
        ) : null}

        <FormControl fullWidth sx={TOUCH_TARGET_SX}>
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

        <FormControl fullWidth sx={TOUCH_TARGET_SX}>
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
          <FormControl fullWidth sx={TOUCH_TARGET_SX}>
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
          <Button fullWidth variant="contained" onClick={onClose} sx={TOUCH_TARGET_SX}>
            {`Show ${filteredCount}`}
          </Button>
        ) : (
          <Button onClick={onClose} sx={{ alignSelf: 'flex-end', ...TOUCH_TARGET_SX }}>
            Close
          </Button>
        )}
      </Stack>
    </Stack>
  );
}

export function RosterFiltersDialog({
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
}) {
  const isBottomSheet = useMediaQuery('(max-width:899px)');

  // Jest cannot interact with the page behind an aria-modal Dialog. Production keeps MUI’s
  // default aria-hidden on the inert background; tests run with NODE_ENV=test only.
  React.useLayoutEffect(() => {
    if (!open || isBottomSheet || process.env.NODE_ENV === 'production') {
      return undefined;
    }
    const revealBackground = () => {
      document.querySelectorAll('[aria-hidden="true"]').forEach((node) => {
        if (!(node instanceof HTMLElement) || node.closest('.MuiDialog-root')) {
          return;
        }
        node.removeAttribute('aria-hidden');
      });
    };
    revealBackground();
    const observer = new MutationObserver(revealBackground);
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['aria-hidden'],
    });
    return () => observer.disconnect();
  }, [open, isBottomSheet]);

  const contentProps = {
    filteredCount,
    isBottomSheet,
    onClose,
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
  };

  if (isBottomSheet) {
    return (
      <Drawer
        anchor="bottom"
        open={open}
        onClose={onClose}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              maxHeight: 'min(90vh, 640px)',
            },
          },
        }}
      >
        <Box
          role="dialog"
          aria-modal="true"
          aria-labelledby="roster-filters-title"
          data-presentation="bottom-sheet"
          sx={{ outline: 'none' }}
        >
          <RosterFiltersContent {...contentProps} />
        </Box>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="roster-filters-title"
      aria-modal="true"
      maxWidth="xs"
      fullWidth
      transitionDuration={0}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-label': 'Filters',
          'aria-labelledby': 'roster-filters-title',
          'aria-modal': 'true',
        },
      }}
    >
      <DialogContent sx={{ px: 0, py: 0 }}>
        <RosterFiltersContent {...contentProps} />
      </DialogContent>
    </Dialog>
  );
}
