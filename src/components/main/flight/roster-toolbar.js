'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme } from '@mui/material/styles';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { SlidersHorizontal as SlidersIcon } from '@phosphor-icons/react/dist/ssr/SlidersHorizontal';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { formatBusDisplay } from '@/lib/bus-display';
import { ACTIVITY_PRESET_LABELS, ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { ROSTER_SORT_OPTIONS } from '@/components/main/flight/roster-toolbar-helpers';
import { RosterNoGuardianToggle } from '@/components/main/flight/roster-no-guardian-toggle';
import {
  ROSTER_DARK_PRIMARY,
  rosterOutlinedPrimarySx,
} from '@/components/main/flight/roster-accessible-primary';
import { TOUCH_FIELD_SX, TOUCH_ICON_BUTTON_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const TOGGLE_GROUP_SX = {
  ...TOUCH_TARGET_SX,
  '& .MuiToggleButton-root': {
    ...TOUCH_TARGET_SX,
    fontSize: '0.875rem',
    lineHeight: 1.75,
    whiteSpace: 'nowrap',
    px: { xs: 1.5, md: 1 },
    borderColor: 'divider',
    textTransform: 'none',
    '&.Mui-selected': {
      bgcolor: 'primary.main',
      color: 'primary.contrastText',
      '&:hover': {
        bgcolor: 'primary.dark',
      },
    },
  },
};

/** 10px at default 8px theme spacing units */
const ROW_GAP_SX = { gap: 1.25 };

function SortSelect({ sortBy, onSortByChange, fullWidth = false }) {
  return (
    <FormControl
      size="small"
      sx={{
        width: fullWidth ? '100%' : { xs: '100%', md: 'auto' },
        minWidth: { md: 180 },
        flexShrink: 0,
        ...TOUCH_FIELD_SX,
        '& label + .MuiInputBase-root': { mt: 0 },
        '& .MuiInputBase-input': { fontSize: '0.875rem' },
      }}
    >
      <InputLabel id="roster-sort-label">Sort by</InputLabel>
      <Select
        labelId="roster-sort-label"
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
  );
}

export function RosterToolbar({
  activityPreset,
  onActivityPresetChange,
  statusFilter,
  onStatusFilterChange,
  issuesCount,
  allCount,
  nameFilter,
  onNameFilterChange,
  busFilter,
  onBusFilterChange,
  busOptions,
  sortBy,
  onSortByChange,
  onOpenFilters,
  filtersOpen = false,
  activeSecondaryFilterCount = 0,
  noGuardianOnly,
  onNoGuardianOnlyChange,
  trainingToolbarMode = false,
}) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const isDark = theme.palette.mode === 'dark';

  const scope = statusFilter === 'issues' ? 'issues' : 'all';
  const filtersAccessibleName =
    activeSecondaryFilterCount > 0 ? `Filters, ${activeSecondaryFilterCount} active` : 'Filters';

  const filtersButton = (
    <Button
      variant="outlined"
      onClick={onOpenFilters}
      aria-haspopup="dialog"
      aria-expanded={filtersOpen}
      aria-controls={filtersOpen ? 'roster-filters-surface' : undefined}
      aria-label={filtersAccessibleName}
      startIcon={<SlidersIcon size={18} />}
      sx={{
        width: { xs: 'auto', md: 'auto' },
        flexShrink: 0,
        borderColor:
          activeSecondaryFilterCount > 0
            ? isDark
              ? alpha(ROSTER_DARK_PRIMARY, 0.55)
              : 'primary.main'
            : isDark
              ? alpha(ROSTER_DARK_PRIMARY, 0.45)
              : 'divider',
        bgcolor:
          activeSecondaryFilterCount > 0
            ? alpha(theme.palette.primary.main, isDark ? 0.18 : 0.1)
            : 'transparent',
        whiteSpace: 'nowrap',
        ...TOUCH_TARGET_SX,
        ...rosterOutlinedPrimarySx(theme),
      }}
    >
      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
        Filters
        {activeSecondaryFilterCount > 0 ? (
          <Box
            component="span"
            aria-hidden="true"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 20,
              height: 20,
              px: 0.75,
              borderRadius: 999,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              fontSize: '0.75rem',
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            {activeSecondaryFilterCount}
          </Box>
        ) : null}
      </Box>
    </Button>
  );

  const issuesAllGroup = (
    <ToggleButtonGroup
      exclusive
      value={scope}
      onChange={(_event, value) => {
        if (value === 'issues') {
          onStatusFilterChange('issues');
        } else if (value === 'all') {
          onStatusFilterChange('all');
        }
      }}
      aria-label="Issues and all pairs"
      role="group"
      sx={{ width: { xs: '100%', md: 'auto' }, ...TOGGLE_GROUP_SX }}
    >
      <ToggleButton value="issues" aria-label={`Issues ${issuesCount}`} sx={{ flex: { xs: 1, md: 'none' } }}>
        {`Issues ${issuesCount}`}
      </ToggleButton>
      <ToggleButton value="all" aria-label={`All ${allCount}`} sx={{ flex: { xs: 1, md: 'none' } }}>
        {`All ${allCount}`}
      </ToggleButton>
    </ToggleButtonGroup>
  );

  const searchField = (
    <TextField
      placeholder="Search name, phone…"
      value={nameFilter}
      onChange={(e) => onNameFilterChange(e.target.value)}
      size="small"
      inputProps={{ 'aria-label': 'Search roster' }}
      sx={{
        width: { xs: '100%', md: 'auto' },
        flex: { md: '1 1 0' },
        minWidth: { md: 176 },
        ...TOUCH_FIELD_SX,
        '& .MuiInputBase-input': { fontSize: '0.875rem' },
      }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <MagnifyingGlassIcon size={18} />
          </InputAdornment>
        ),
        endAdornment: nameFilter ? (
          <InputAdornment position="end">
            <IconButton
              aria-label="Clear search"
              onClick={() => onNameFilterChange('')}
              edge="end"
              sx={TOUCH_ICON_BUTTON_SX}
            >
              <XIcon size={16} />
            </IconButton>
          </InputAdornment>
        ) : null,
      }}
    />
  );

  const busSelect = (
    <FormControl
      size="small"
      sx={{
        width: { xs: '100%', md: 160 },
        flex: { md: '0 0 160px' },
        minWidth: { md: 160 },
        flexShrink: 0,
        ...TOUCH_FIELD_SX,
        '& label + .MuiInputBase-root': { mt: 0 },
        '& .MuiInputBase-input': { fontSize: '0.875rem' },
      }}
    >
      <InputLabel
        id="roster-toolbar-bus-label"
        sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}
      >
        Bus
      </InputLabel>
      <Select
        labelId="roster-toolbar-bus-label"
        value={busFilter}
        onChange={(e) => onBusFilterChange(e.target.value)}
        inputProps={{ 'aria-label': 'Bus' }}
        renderValue={(selected) =>
          selected === 'all' ? 'All Buses' : formatBusDisplay(selected)
        }
      >
        <MenuItem value="all">All Buses</MenuItem>
        {busOptions.map((bus) => (
          <MenuItem key={bus} value={bus}>
            {formatBusDisplay(bus)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );

  if (!isDesktop) {
    return (
      <Box component="div" role="toolbar" aria-label="Roster toolbar" sx={{ width: '100%', maxWidth: '100%' }}>
        <Stack sx={{ ...ROW_GAP_SX }}>
          <FormControl fullWidth sx={TOUCH_FIELD_SX}>
            <InputLabel id="roster-view-select-label">View</InputLabel>
            <Select
              labelId="roster-view-select-label"
              label="View"
              value={activityPreset}
              onChange={(e) => onActivityPresetChange(e.target.value)}
              inputProps={{ 'aria-label': 'View' }}
            >
              {Object.values(ACTIVITY_PRESETS).map((preset) => (
                <MenuItem key={preset} value={preset}>
                  {ACTIVITY_PRESET_LABELS[preset]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {trainingToolbarMode ? null : (
            <>
          {issuesAllGroup}
          {searchField}

          <Box sx={{ width: '100%', minWidth: 0 }}>{busSelect}</Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr auto',
              gap: 1,
              width: '100%',
              minWidth: 0,
              alignItems: 'center',
            }}
          >
            <RosterNoGuardianToggle
              active={noGuardianOnly}
              onChange={onNoGuardianOnlyChange}
              sx={{ width: '100%', minWidth: 0 }}
            />
            <Box sx={{ flexShrink: 0 }}>{filtersButton}</Box>
          </Box>
            </>
          )}
        </Stack>
      </Box>
    );
  }

  if (trainingToolbarMode) {
    return (
      <Box
        component="div"
        role="toolbar"
        aria-label="Roster toolbar"
        sx={{ width: '100%', maxWidth: '100%', overflow: 'hidden', flexShrink: 0 }}
      >
        <Stack direction="row" sx={{ ...ROW_GAP_SX, alignItems: 'center', flexWrap: 'nowrap', width: '100%' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0 }}>
            View
          </Typography>
          <Box sx={{ flexShrink: 0, overflow: 'visible' }}>
            <ToggleButtonGroup
              exclusive
              value={activityPreset}
              onChange={(_event, value) => {
                if (value) {
                  onActivityPresetChange(value);
                }
              }}
              aria-label="View"
              role="group"
              sx={{ flexWrap: 'nowrap', ...TOGGLE_GROUP_SX }}
            >
              {Object.values(ACTIVITY_PRESETS).map((preset) => (
                <ToggleButton key={preset} value={preset} aria-label={ACTIVITY_PRESET_LABELS[preset]}>
                  {ACTIVITY_PRESET_LABELS[preset]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      component="div"
      role="toolbar"
      aria-label="Roster toolbar"
      sx={{ width: '100%', maxWidth: '100%', overflow: 'hidden' }}
    >
      <Stack direction="column" sx={{ ...ROW_GAP_SX, width: '100%' }}>
        <Stack
          direction="row"
          sx={{
            ...ROW_GAP_SX,
            alignItems: 'center',
            flexWrap: 'nowrap',
            width: '100%',
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0 }}>
            View
          </Typography>
          <Box sx={{ flexShrink: 0, overflow: 'visible' }}>
            <ToggleButtonGroup
              exclusive
              value={activityPreset}
              onChange={(_event, value) => {
                if (value) {
                  onActivityPresetChange(value);
                }
              }}
              aria-label="View"
              role="group"
              sx={{ flexWrap: 'nowrap', ...TOGGLE_GROUP_SX }}
            >
              {Object.values(ACTIVITY_PRESETS).map((preset) => (
                <ToggleButton key={preset} value={preset} aria-label={ACTIVITY_PRESET_LABELS[preset]}>
                  {ACTIVITY_PRESET_LABELS[preset]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>

          <Box sx={{ flexShrink: 0 }}>{issuesAllGroup}</Box>

          <Box sx={{ flex: 1 }} />

          <SortSelect sortBy={sortBy} onSortByChange={onSortByChange} />
        </Stack>

        <Stack direction="row" sx={{ ...ROW_GAP_SX, alignItems: 'center', flexWrap: 'nowrap', width: '100%' }}>
          {searchField}
          {busSelect}
          <RosterNoGuardianToggle active={noGuardianOnly} onChange={onNoGuardianOnlyChange} />
          {filtersButton}
        </Stack>
      </Stack>
    </Box>
  );
}