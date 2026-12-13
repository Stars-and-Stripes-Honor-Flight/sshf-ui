'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import { ROSTER_DARK_PRIMARY } from '@/components/main/flight/roster-accessible-primary';

const SECTION_ROSTER = 'roster';
const SECTION_ASSIGNMENTS = 'assignments';
const SECTION_STOPS_STATS = 'stops-stats';

const TAB_ID_ROSTER = 'flight-details-tab-roster';
const TAB_ID_ASSIGNMENTS = 'flight-details-tab-assignments';
const TAB_ID_STOPS_STATS = 'flight-details-tab-stops-stats';

const PANEL_ID_ROSTER = 'flight-details-panel-roster';
const PANEL_ID_ASSIGNMENTS = 'flight-details-panel-assignments';
const PANEL_ID_STOPS_STATS = 'flight-details-panel-stops-stats';

function TabCountPill({ count, tone = 'neutral' }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  if (count == null) {
    return null;
  }

  const styles =
    tone === 'warning'
      ? {
          bgcolor: alpha(theme.palette.warning.main, isDark ? 0.22 : 0.14),
          color: isDark ? theme.palette.warning.light : theme.palette.warning.dark,
          borderColor: theme.palette.warning.main,
        }
      : {
          bgcolor: 'action.selected',
          color: 'text.secondary',
          borderColor: 'divider',
        };

  return (
    <Box
      component="span"
      sx={{
        px: 0.75,
        py: 0.125,
        borderRadius: 999,
        border: 1,
        fontSize: '0.75rem',
        fontWeight: 700,
        lineHeight: 1.4,
        flexShrink: 0,
        ...styles,
      }}
    >
      {count}
    </Box>
  );
}

function TabLabel({ text, pill, pillTone }) {
  return (
    <Stack
      direction="row"
      spacing={0.75}
      alignItems="center"
      component="span"
      sx={{ maxWidth: '100%' }}
    >
      <Typography component="span" variant="body2" sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
        {text}
      </Typography>
      <TabCountPill count={pill} tone={pillTone} />
    </Stack>
  );
}

function TabPanel({ id, labelledBy, active, children }) {
  return (
    <Box
      id={id}
      role="tabpanel"
      aria-labelledby={labelledBy}
      {...(!active ? { inert: '' } : {})}
    >
      <Box hidden={!active}>{children}</Box>
    </Box>
  );
}

export function FlightDetailsLayout({
  section,
  onSectionChange,
  rosterCount,
  busMismatchCount,
  rosterPanel,
  assignmentsPanel,
  stopsStatsPanel,
}) {
  const theme = useTheme();
  const mismatches = busMismatchCount ?? 0;
  const tabAccent = theme.palette.mode === 'dark' ? ROSTER_DARK_PRIMARY : theme.palette.primary.main;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <Tabs
        value={section}
        onChange={(_event, value) => onSectionChange(value)}
        aria-label="Flight details sections"
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          mb: 2,
          minHeight: 48,
          '& .MuiTab-root': {
            minHeight: 48,
            textTransform: 'none',
            maxWidth: 'none',
          },
          '& .MuiTab-root.Mui-selected': {
            color: tabAccent,
          },
          '& .MuiTabs-indicator': {
            backgroundColor: tabAccent,
          },
        }}
      >
        <Tab
          id={TAB_ID_ROSTER}
          aria-controls={PANEL_ID_ROSTER}
          value={SECTION_ROSTER}
          aria-label="Roster"
          label={<TabLabel text="Roster" pill={rosterCount} />}
        />
        <Tab
          id={TAB_ID_ASSIGNMENTS}
          aria-controls={PANEL_ID_ASSIGNMENTS}
          value={SECTION_ASSIGNMENTS}
          aria-label="Assignments & Bus Check"
          label={
            <TabLabel
              text="Assignments & Bus Check"
              pill={mismatches > 0 ? mismatches : null}
              pillTone={mismatches > 0 ? 'warning' : 'neutral'}
            />
          }
        />
        <Tab
          id={TAB_ID_STOPS_STATS}
          aria-controls={PANEL_ID_STOPS_STATS}
          value={SECTION_STOPS_STATS}
          aria-label="Stops & Stats"
          label="Stops & Stats"
        />
      </Tabs>

      <TabPanel id={PANEL_ID_ROSTER} labelledBy={TAB_ID_ROSTER} active={section === SECTION_ROSTER}>
        {rosterPanel}
      </TabPanel>
      <TabPanel
        id={PANEL_ID_ASSIGNMENTS}
        labelledBy={TAB_ID_ASSIGNMENTS}
        active={section === SECTION_ASSIGNMENTS}
      >
        {assignmentsPanel}
      </TabPanel>
      <TabPanel
        id={PANEL_ID_STOPS_STATS}
        labelledBy={TAB_ID_STOPS_STATS}
        active={section === SECTION_STOPS_STATS}
      >
        {stopsStatsPanel}
      </TabPanel>
    </Box>
  );
}

export const FLIGHT_DETAILS_SECTIONS = {
  ROSTER: SECTION_ROSTER,
  ASSIGNMENTS: SECTION_ASSIGNMENTS,
  STOPS_STATS: SECTION_STOPS_STATS,
};