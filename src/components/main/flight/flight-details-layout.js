'use client';

import * as React from 'react';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

const SECTION_ROSTER = 'roster';
const SECTION_ASSIGNMENTS = 'assignments';
const SECTION_STOPS_STATS = 'stops-stats';

const TAB_ID_ROSTER = 'flight-details-tab-roster';
const TAB_ID_ASSIGNMENTS = 'flight-details-tab-assignments';
const TAB_ID_STOPS_STATS = 'flight-details-tab-stops-stats';

const PANEL_ID_ROSTER = 'flight-details-panel-roster';
const PANEL_ID_ASSIGNMENTS = 'flight-details-panel-assignments';
const PANEL_ID_STOPS_STATS = 'flight-details-panel-stops-stats';

function TabPanel({ id, tabId, labelledBy, active, children }) {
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
  const mismatches = busMismatchCount ?? 0;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <Tabs
        value={section}
        onChange={(_event, value) => onSectionChange(value)}
        aria-label="Flight details sections"
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
      >
        <Tab
          id={TAB_ID_ROSTER}
          aria-controls={PANEL_ID_ROSTER}
          value={SECTION_ROSTER}
          label={
            <Badge badgeContent={rosterCount} color="default" max={999}>
              Roster
            </Badge>
          }
        />
        <Tab
          id={TAB_ID_ASSIGNMENTS}
          aria-controls={PANEL_ID_ASSIGNMENTS}
          value={SECTION_ASSIGNMENTS}
          label={
            mismatches > 0 ? (
              <Badge badgeContent={mismatches} color="warning" max={999}>
                Assignments & Bus Check
              </Badge>
            ) : (
              'Assignments & Bus Check'
            )
          }
        />
        <Tab
          id={TAB_ID_STOPS_STATS}
          aria-controls={PANEL_ID_STOPS_STATS}
          value={SECTION_STOPS_STATS}
          label="Stops & Stats"
        />
      </Tabs>

      <TabPanel id={PANEL_ID_ROSTER} tabId={TAB_ID_ROSTER} labelledBy={TAB_ID_ROSTER} active={section === SECTION_ROSTER}>
        {rosterPanel}
      </TabPanel>
      <TabPanel
        id={PANEL_ID_ASSIGNMENTS}
        tabId={TAB_ID_ASSIGNMENTS}
        labelledBy={TAB_ID_ASSIGNMENTS}
        active={section === SECTION_ASSIGNMENTS}
      >
        {assignmentsPanel}
      </TabPanel>
      <TabPanel
        id={PANEL_ID_STOPS_STATS}
        tabId={TAB_ID_STOPS_STATS}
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