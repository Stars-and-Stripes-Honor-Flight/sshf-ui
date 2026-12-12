'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { CREW_POSITION_OPTIONS } from '@/components/main/flight/flight-roster-controls-storage';
import { ROSTER_SORT_OPTIONS } from '@/components/main/flight/roster-toolbar-helpers';
import { TOUCH_ICON_BUTTON_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';


function FiltersBody({
  isBottomSheet,
  activityPreset,
  statusFilter,
  onStatusFilterChange,
  scopeIsIssues,
  crewFilter,
  onCrewFilterChange,
  assignedCallerFilter,
  onAssignedCallerFilterChange,
  callers,
  showPlaneFilter,
  planeFilter,
  onPlaneFilterChange,
  noGuardianOnly,
  onNoGuardianOnlyChange,
  trainingTypeFilter,
  onTrainingTypeFilterChange,
  trainingTypeOptions,
  trainingGuardiansFocus,
  onTrainingGuardiansFocusChange,
  missingMailOnly,
  onMissingMailOnlyChange,
  sortBy,
  onSortByChange,
}) {
  const statusValue = scopeIsIssues && statusFilter === 'issues' ? 'all' : statusFilter;

  return (
    <Stack spacing={2}>
      {isBottomSheet ? (
        <FormControl fullWidth sx={TOUCH_TARGET_SX}>
          <InputLabel id="roster-filters-sort-label">Sort by</InputLabel>
          <Select
            labelId="roster-filters-sort-label"
            label="Sort by"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            inputProps={{ 'aria-label': 'Sort by' }}
          >
            {ROSTER_SORT_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      ) : null}

      {activityPreset === ACTIVITY_PRESETS.TRAINING || activityPreset === ACTIVITY_PRESETS.MAIL_CALL ? (
        <Box>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            View options
          </Typography>
          <Stack spacing={2}>
            {activityPreset === ACTIVITY_PRESETS.TRAINING ? (
              <>
                <FormControl fullWidth sx={TOUCH_TARGET_SX}>
                  <InputLabel id="roster-filters-training-type-label">Training type</InputLabel>
                  <Select
                    labelId="roster-filters-training-type-label"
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
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={trainingGuardiansFocus}
                      onChange={(e) => onTrainingGuardiansFocusChange(e.target.checked)}
                    />
                  }
                  label="Guardians focus"
                />
              </>
            ) : null}
            {activityPreset === ACTIVITY_PRESETS.MAIL_CALL ? (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={missingMailOnly}
                    onChange={(e) => onMissingMailOnlyChange(e.target.checked)}
                  />
                }
                label="Missing mail only"
              />
            ) : null}
          </Stack>
          <Divider sx={{ my: 2 }} />
        </Box>
      ) : null}

      <Typography variant="subtitle2" color="text.secondary">
        All views
      </Typography>

      {isBottomSheet ? (
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth sx={TOUCH_TARGET_SX}>
              <InputLabel id="roster-filters-status-label">Status</InputLabel>
              <Select
                labelId="roster-filters-status-label"
                label="Status"
                value={statusValue}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                inputProps={{ 'aria-label': 'Status' }}
              >
                <MenuItem value="all">All Statuses</MenuItem>
                <MenuItem value="ok">OK Only</MenuItem>
                <MenuItem value="nofly">No Fly</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth sx={TOUCH_TARGET_SX}>
              <InputLabel id="roster-filters-passengers-mobile-label">Passengers</InputLabel>
              <Select
                labelId="roster-filters-passengers-mobile-label"
                label="Passengers"
                value={crewFilter === 'any' ? 'any' : crewFilter === 'all' ? 'all' : 'all'}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === 'all') onCrewFilterChange('all');
                  else if (value === 'any') onCrewFilterChange('any');
                }}
                inputProps={{ 'aria-label': 'Passengers' }}
              >
                <MenuItem value="all">All Passengers</MenuItem>
                <MenuItem value="any">Any crew</MenuItem>
              </Select>
            </FormControl>
          </Stack>
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth sx={TOUCH_TARGET_SX}>
              <InputLabel id="roster-filters-crew-mobile-label">Crew</InputLabel>
              <Select
                labelId="roster-filters-crew-mobile-label"
                label="Crew"
                value={CREW_POSITION_OPTIONS.includes(crewFilter) ? crewFilter : 'all'}
                onChange={(e) => {
                  const value = e.target.value;
                  onCrewFilterChange(value === 'all' ? 'all' : value);
                }}
                inputProps={{ 'aria-label': 'Crew' }}
              >
                <MenuItem value="all">All crew positions</MenuItem>
                {CREW_POSITION_OPTIONS.map((position) => (
                  <MenuItem key={position} value={position}>
                    {position}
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
            ) : (
              <Box sx={{ flex: 1 }} />
            )}
          </Stack>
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
        </Stack>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 2,
          }}
        >
          <FormControl fullWidth sx={TOUCH_TARGET_SX}
          >
            <InputLabel id="roster-filters-status-label">Status</InputLabel>
            <Select
              labelId="roster-filters-status-label"
              label="Status"
              value={statusValue}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              inputProps={{ 'aria-label': 'Status' }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="ok">OK Only</MenuItem>
              <MenuItem value="nofly">No Fly</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth sx={TOUCH_TARGET_SX}
          >
            <InputLabel id="roster-filters-passengers-label">Passengers</InputLabel>
            <Select
              labelId="roster-filters-passengers-label"
              label="Passengers"
              value={crewFilter === 'any' ? 'any' : crewFilter === 'all' ? 'all' : 'all'}
              onChange={(e) => {
                const value = e.target.value;
                if (value === 'all') onCrewFilterChange('all');
                else if (value === 'any') onCrewFilterChange('any');
              }}
              inputProps={{ 'aria-label': 'Passengers' }}
            >
              <MenuItem value="all">All Passengers</MenuItem>
              <MenuItem value="any">Any crew</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth sx={TOUCH_TARGET_SX}
          >
            <InputLabel id="roster-filters-crew-label">Crew</InputLabel>
            <Select
              labelId="roster-filters-crew-label"
              label="Crew"
              value={CREW_POSITION_OPTIONS.includes(crewFilter) ? crewFilter : 'all'}
              onChange={(e) => {
                const value = e.target.value;
                onCrewFilterChange(value === 'all' ? 'all' : value);
              }}
              inputProps={{ 'aria-label': 'Crew' }}
            >
              <MenuItem value="all">All crew positions</MenuItem>
              {CREW_POSITION_OPTIONS.map((position) => (
                <MenuItem key={position} value={position}>
                  {position}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {showPlaneFilter ? (
            <FormControl fullWidth sx={TOUCH_TARGET_SX}
          >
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
          ) : (
            <Box />
          )}
          <FormControl fullWidth sx={{ gridColumn: '1 / -1', ...TOUCH_TARGET_SX }}>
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
        </Box>
      )}

      <FormControlLabel
        control={
          <Checkbox checked={noGuardianOnly} onChange={(e) => onNoGuardianOnlyChange(e.target.checked)} />
        }
        label="No guardian"
      />
    </Stack>
  );
}

export function RosterFiltersPanel({
  open,
  anchorEl,
  onClose,
  filtersButtonRef,
  filteredCount,
  activeSecondaryFilterCount,
  onResetSecondary,
  scopeIsIssues,
  statusFilter,
  onStatusFilterChange,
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
  noGuardianOnly,
  onNoGuardianOnlyChange,
  sortBy,
  onSortByChange,
}) {
  const theme = useTheme();
  const isBottomSheet = useMediaQuery(theme.breakpoints.down('md'));

  const bodyProps = {
    isBottomSheet,
    activityPreset,
    statusFilter,
    onStatusFilterChange,
    scopeIsIssues,
    crewFilter,
    onCrewFilterChange,
    assignedCallerFilter,
    onAssignedCallerFilterChange,
    callers,
    showPlaneFilter,
    planeFilter,
    onPlaneFilterChange,
    noGuardianOnly,
    onNoGuardianOnlyChange,
    trainingTypeFilter,
    onTrainingTypeFilterChange,
    trainingTypeOptions,
    trainingGuardiansFocus,
    onTrainingGuardiansFocusChange,
    missingMailOnly,
    onMissingMailOnlyChange,
    sortBy,
    onSortByChange,
  };

  const headerSubtitle = isBottomSheet
    ? `${activeSecondaryFilterCount} active`
    : `${activeSecondaryFilterCount} active · applied as you choose`;

  const handleClose = () => {
    onClose();
    if (filtersButtonRef?.current) {
      filtersButtonRef.current.focus();
    }
  };

  if (isBottomSheet) {
    return (
      <Drawer
        anchor="bottom"
        open={open}
        onClose={handleClose}
        ModalProps={{ keepMounted: true }}
        PaperProps={{
          sx: {
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            maxHeight: '85dvh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          },
        }}
      >
        <Box
          id="roster-filters-surface"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roster-filters-title"
          data-presentation="bottom-sheet"
          sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, outline: 'none' }}
        >
          <Box
            sx={{
              pt: 1,
              pb: 0.5,
              flexShrink: 0,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <Box
              sx={{
                width: 40,
                height: 4,
                borderRadius: 2,
                bgcolor: 'divider',
              }}
            />
          </Box>
          <Box
            sx={{
              px: 2,
              py: 1.5,
              borderBottom: 1,
              borderColor: 'divider',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <Stack spacing={0.25}>
              <Typography id="roster-filters-title" variant="h6">
                Filters
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {headerSubtitle}
              </Typography>
            </Stack>
            <IconButton aria-label="Close filters" onClick={handleClose} sx={TOUCH_ICON_BUTTON_SX}>
              <XIcon size={20} />
            </IconButton>
          </Box>
          <Box sx={{ flex: 1, overflow: 'auto', px: 2, py: 2 }}>
            <FiltersBody {...bodyProps} />
          </Box>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              px: 2,
              py: 2,
              borderTop: 1,
              borderColor: 'divider',
              flexShrink: 0,
            }}
          >
            <Button variant="outlined" fullWidth onClick={onResetSecondary} sx={TOUCH_TARGET_SX}>
              Reset
            </Button>
            <Button variant="contained" fullWidth onClick={handleClose} sx={TOUCH_TARGET_SX}>
              {`Show ${filteredCount} pairs`}
            </Button>
          </Stack>
        </Box>
      </Drawer>
    );
  }

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={handleClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{
        paper: {
          id: 'roster-filters-surface',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': 'Filters',
          'aria-labelledby': 'roster-filters-title',
          sx: { width: 392, maxWidth: 'calc(100vw - 16px)', p: 0 },
        },
      }}
    >
      <Stack spacing={0}>
        <Box sx={{ px: 2, pt: 2, pb: 1 }}>
          <Typography id="roster-filters-title" variant="h6">
            Filters
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {headerSubtitle}
          </Typography>
        </Box>
        <Box sx={{ px: 2, pb: 1 }}>
          <FiltersBody {...bodyProps} />
        </Box>
        <Divider />
        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ p: 2 }}>
          <Button variant="outlined" onClick={onResetSecondary} sx={TOUCH_TARGET_SX}>
            Reset
          </Button>
          <Button variant="contained" onClick={handleClose} sx={TOUCH_TARGET_SX}>
            Done
          </Button>
        </Stack>
      </Stack>
    </Popover>
  );
}