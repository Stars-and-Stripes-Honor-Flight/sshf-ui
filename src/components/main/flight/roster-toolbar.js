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
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { formatBusDisplay } from '@/lib/bus-display';
import { ACTIVITY_PRESET_LABELS, ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { TOUCH_FIELD_SX, TOUCH_ICON_BUTTON_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const TOGGLE_GROUP_SX = {
  ...TOUCH_TARGET_SX,
  '& .MuiToggleButton-root': {
    ...TOUCH_TARGET_SX,
    fontSize: '0.875rem',
    lineHeight: 1.75,
    whiteSpace: 'nowrap',
    px: { xs: 1.5, md: 1 },
  },
};

export function RosterToolbar({
  activityPreset,
  onActivityPresetChange,
  statusFilter,
  onStatusFilterChange,
  nameFilter,
  onNameFilterChange,
  busFilter,
  onBusFilterChange,
  busOptions,
  onOpenFilters,
  filtersOpen = false,
  activeSecondaryFilterCount = 0,
  resultStrip = null,
}) {
  const viewPreset = activityPreset;
  const scope = statusFilter === 'issues' ? 'issues' : 'all';

  const filtersLabel = activeSecondaryFilterCount > 0 ? `Filters (${activeSecondaryFilterCount})` : 'Filters';

  return (
    <Box
      component="div"
      role="toolbar"
      aria-label="Roster controls"
      sx={{ width: '100%', maxWidth: '100%', overflow: 'hidden' }}
    >
      {/* Two deliberate rows from md up: View + Issues|All, then search + Bus + Filters. No wrapping. */}
      <Stack direction="column" sx={{ gap: 1, width: '100%' }}>
        <Stack sx={{ flexDirection: { xs: 'column', md: 'row' }, alignItems: { md: 'center' }, gap: 1 }}>
          <Box
            sx={{
              width: { xs: '100%', md: 'auto' },
              maxWidth: '100%',
              flexShrink: { md: 0 },
              overflowX: { xs: 'auto', md: 'visible' },
              WebkitOverflowScrolling: 'touch',
            }}
          >
            <ToggleButtonGroup
              exclusive
              value={viewPreset}
              onChange={(_event, value) => {
                if (value) {
                  onActivityPresetChange(value);
                }
              }}
              aria-label="View"
              sx={{ flexWrap: 'nowrap', ...TOGGLE_GROUP_SX }}
            >
              {Object.values(ACTIVITY_PRESETS).map((preset) => (
                <ToggleButton key={preset} value={preset} aria-label={ACTIVITY_PRESET_LABELS[preset]}>
                  {ACTIVITY_PRESET_LABELS[preset]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>

          <Box
            sx={{
              width: { xs: '100%', md: 'auto' },
              flexShrink: { md: 0 },
              overflowX: { xs: 'auto', md: 'visible' },
              WebkitOverflowScrolling: 'touch',
            }}
          >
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
              aria-label="Roster scope"
              sx={TOGGLE_GROUP_SX}
            >
              <ToggleButton value="issues" aria-label="Issues">
                Issues
              </ToggleButton>
              <ToggleButton value="all" aria-label="All">
                All
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>
        </Stack>

        <Stack sx={{ flexDirection: { xs: 'column', md: 'row' }, alignItems: { md: 'center' }, gap: 1 }}>
          <TextField
            placeholder="Search name, phone..."
            value={nameFilter}
            onChange={(e) => onNameFilterChange(e.target.value)}
            inputProps={{ 'aria-label': 'Search roster' }}
            sx={{
              width: { xs: '100%', md: 'auto' },
              flex: { md: '1 1 176px' },
              minWidth: { md: 176 },
              ...TOUCH_FIELD_SX,
              '& .MuiInputBase-input': { fontSize: '0.875rem' },
            }}
            InputProps={{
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

          <FormControl
            sx={{
              width: { xs: '100%', md: 'auto' },
              minWidth: { md: 140 },
              flexShrink: 0,
              ...TOUCH_FIELD_SX,
              '& label + .MuiInputBase-root': { mt: 0 },
              '& .MuiInputBase-input': { fontSize: '0.875rem' },
            }}
          >
            {/* Label stays for assistive tech and tests; the visible "Bus:" prefix sits in the value
              so the control is one 40px row instead of a 68px label-over-field stack. */}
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
              renderValue={(selected) => `Bus: ${selected === 'all' ? 'All buses' : formatBusDisplay(selected)}`}
            >
              <MenuItem value="all">All buses</MenuItem>
              {busOptions.map((bus) => (
                <MenuItem key={bus} value={bus}>
                  {formatBusDisplay(bus)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Button
            variant="outlined"
            onClick={(event) => onOpenFilters(event)}
            aria-haspopup="dialog"
            aria-expanded={filtersOpen}
            sx={{
              width: { xs: '100%', md: 'auto' },
              flexShrink: 0,
              borderColor: 'divider',
              ...TOUCH_TARGET_SX,
            }}
          >
            {filtersLabel}
          </Button>

          {resultStrip ? (
            <Box sx={{ width: { xs: '100%', md: 'auto' }, flexShrink: { md: 0 }, minWidth: 0 }}>{resultStrip}</Box>
          ) : null}
        </Stack>
      </Stack>
    </Box>
  );
}
