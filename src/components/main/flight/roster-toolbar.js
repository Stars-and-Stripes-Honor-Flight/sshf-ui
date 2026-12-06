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

import {
  ACTIVITY_PRESETS,
  ACTIVITY_PRESET_LABELS,
} from '@/components/main/flight/column-configs';
import { formatBusDisplay } from '@/lib/bus-display';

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
  activeSecondaryFilterCount = 0,
}) {
  const viewPreset = activityPreset;
  const scope = statusFilter === 'issues' ? 'issues' : 'all';

  const filtersLabel =
    activeSecondaryFilterCount > 0
      ? `Filters (${activeSecondaryFilterCount})`
      : 'Filters';

  return (
    <Box
      component="div"
      role="toolbar"
      aria-label="Roster controls"
      sx={{ width: '100%' }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { md: 'center' }, flexWrap: 'wrap' }}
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
          size="small"
        >
          {Object.values(ACTIVITY_PRESETS).map((preset) => (
            <ToggleButton key={preset} value={preset} aria-label={ACTIVITY_PRESET_LABELS[preset]}>
              {ACTIVITY_PRESET_LABELS[preset]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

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
          size="small"
        >
          <ToggleButton value="issues" aria-label="Issues">
            Issues
          </ToggleButton>
          <ToggleButton value="all" aria-label="All">
            All
          </ToggleButton>
        </ToggleButtonGroup>

        <TextField
          size="small"
          placeholder="Search name, phone..."
          value={nameFilter}
          onChange={(e) => onNameFilterChange(e.target.value)}
          inputProps={{ 'aria-label': 'Search roster' }}
          sx={{ flex: '1 1 200px', minWidth: 160 }}
          InputProps={{
            endAdornment: nameFilter ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label="Clear search"
                  onClick={() => onNameFilterChange('')}
                  edge="end"
                >
                  <XIcon size={16} />
                </IconButton>
              </InputAdornment>
            ) : null,
          }}
        />

        <FormControl size="small" sx={{ minWidth: 150, flexShrink: 0 }}>
          <InputLabel id="roster-toolbar-bus-label">Bus</InputLabel>
          <Select
            labelId="roster-toolbar-bus-label"
            label="Bus"
            value={busFilter}
            onChange={(e) => onBusFilterChange(e.target.value)}
            inputProps={{ 'aria-label': 'Bus' }}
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
          size="small"
          onClick={(event) => onOpenFilters(event)}
          sx={{ flexShrink: 0 }}
        >
          {filtersLabel}
        </Button>
      </Stack>
    </Box>
  );
}