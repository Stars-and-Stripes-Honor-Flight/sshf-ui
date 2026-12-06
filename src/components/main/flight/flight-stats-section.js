'use client';

import * as React from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { AirplaneTilt as AirplaneTiltIcon } from '@phosphor-icons/react/dist/ssr/AirplaneTilt';
import { Users as UsersIcon } from '@phosphor-icons/react/dist/ssr/Users';
import { Bus as BusIcon } from '@phosphor-icons/react/dist/ssr/Bus';

import { FLIGHT_STATS_EXPANDED_STORAGE_PREFIX } from '@/lib/session-data';

const TYPE_COUNT_KEYS = ['Veteran', 'Guardian', 'Crew', 'Other'];
const NONE_HIGHLIGHT_BACKGROUND = 'rgba(211, 47, 47, 0.08)';
const NONE_HIGHLIGHT_COLOR = 'var(--mui-palette-error-main)';
const TABLE_HEADER_BACKGROUND = 'rgba(0, 0, 0, 0.04)';

function isCompleteTypeCounts(entry) {
  if (!entry || typeof entry !== 'object') {
    return false;
  }
  return TYPE_COUNT_KEYS.every((key) => key in entry && entry[key] !== undefined && entry[key] !== null);
}

function TotalsOnlyRow({ label, total }) {
  const highlightNone = label === 'None' && total > 0;
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        ...(highlightNone && {
          backgroundColor: NONE_HIGHLIGHT_BACKGROUND,
          p: 1,
          borderRadius: 0.5,
        }),
      }}
    >
      <Typography variant="body2">{label}</Typography>
      <Typography
        variant="body2"
        sx={{
          fontWeight: 600,
          ...(highlightNone && { color: NONE_HIGHLIGHT_COLOR }),
        }}
      >
        {total}
      </Typography>
    </Box>
  );
}

function BreakdownByTypeTable({ title, entries, byTypeSection }) {
  const tableRows = [];
  const fallbackRows = [];

  for (const [key, total] of Object.entries(entries)) {
    if (isCompleteTypeCounts(byTypeSection?.[key])) {
      tableRows.push({ key, total, typeCounts: byTypeSection[key] });
    } else {
      fallbackRows.push({ key, total });
    }
  }

  const showOtherColumn = tableRows.some((row) => row.typeCounts.Other > 0);

  return (
    <>
      {tableRows.length > 0 ? (
        <Table size="small" aria-label={title}>
          <TableHead>
            <TableRow sx={{ backgroundColor: TABLE_HEADER_BACKGROUND }}>
              <TableCell component="th" scope="col" />
              <TableCell component="th" scope="col" sx={{ fontWeight: 600, textAlign: 'right' }}>
                Vets
              </TableCell>
              <TableCell component="th" scope="col" sx={{ fontWeight: 600, textAlign: 'right' }}>
                Guardians
              </TableCell>
              <TableCell component="th" scope="col" sx={{ fontWeight: 600, textAlign: 'right' }}>
                Crew
              </TableCell>
              {showOtherColumn ? (
                <TableCell component="th" scope="col" sx={{ fontWeight: 600, textAlign: 'right' }}>
                  Other
                </TableCell>
              ) : null}
              <TableCell component="th" scope="col" sx={{ fontWeight: 600, textAlign: 'right' }}>
                Total
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tableRows.map(({ key, total, typeCounts }) => {
              const highlightNone = key === 'None' && total > 0;
              return (
                <TableRow
                  key={key}
                  sx={{
                    ...(highlightNone && { backgroundColor: NONE_HIGHLIGHT_BACKGROUND }),
                  }}
                >
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{
                      ...(highlightNone && { color: NONE_HIGHLIGHT_COLOR }),
                    }}
                  >
                    {key}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right' }}>{typeCounts.Veteran}</TableCell>
                  <TableCell sx={{ textAlign: 'right' }}>{typeCounts.Guardian}</TableCell>
                  <TableCell sx={{ textAlign: 'right' }}>{typeCounts.Crew}</TableCell>
                  {showOtherColumn ? (
                    <TableCell sx={{ textAlign: 'right' }}>
                      {typeCounts.Other > 0 ? typeCounts.Other : ''}
                    </TableCell>
                  ) : null}
                  <TableCell
                    sx={{
                      textAlign: 'right',
                      fontWeight: 600,
                      ...(highlightNone && { color: NONE_HIGHLIGHT_COLOR }),
                    }}
                  >
                    {total}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : null}
      {fallbackRows.length > 0 ? (
        <Stack spacing={1} sx={{ mt: tableRows.length > 0 ? 1 : 0 }}>
          {fallbackRows.map(({ key, total }) => (
            <TotalsOnlyRow key={key} label={key} total={total} />
          ))}
        </Stack>
      ) : null}
    </>
  );
}

function BreakdownSection({ title, icon: Icon, entries, byTypeSection }) {
  const sectionByType =
    byTypeSection && typeof byTypeSection === 'object' ? byTypeSection : null;
  const useTable = sectionByType !== null && Object.keys(sectionByType).length > 0;

  return (
    <Box component="section" aria-label={title}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
        <Icon size={20} />
        <Typography color="text.secondary" variant="caption">
          {title}
        </Typography>
      </Stack>
      {useTable ? (
        <BreakdownByTypeTable title={title} entries={entries} byTypeSection={sectionByType} />
      ) : (
        <Stack spacing={1}>
          {Object.entries(entries).map(([key, total]) => (
            <TotalsOnlyRow key={key} label={key} total={total} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

/**
 * FlightStatsSection - Collapsible accordion wrapper for flight statistics.
 *
 * @param {Object} props
 * @param {Object} props.stats - Flight statistics object with flight, tours, and buses breakdowns
 * @param {string} props.flightId - Flight ID for sessionStorage key
 * @returns {JSX.Element}
 */
export function FlightStatsSection({ stats, flightId }) {
  const storageKey = `${FLIGHT_STATS_EXPANDED_STORAGE_PREFIX}${flightId}`;

  // Initialize expanded state from sessionStorage, default to collapsed (false)
  const [expanded, setExpanded] = React.useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const stored = sessionStorage.getItem(storageKey);
      return stored === 'true';
    } catch {
      return false;
    }
  });

  const handleChange = (event, isExpanded) => {
    setExpanded(isExpanded);
    try {
      sessionStorage.setItem(storageKey, String(isExpanded));
    } catch {
      // Silently ignore storage errors (quota, private browsing, etc.)
    }
  };

  if (!stats) {
    return null;
  }

  const byType = stats.byType && typeof stats.byType === 'object' ? stats.byType : null;

  return (
    <Accordion
      expanded={expanded}
      onChange={handleChange}
      sx={{
        '&:before': { display: 'none' }, // Remove default MUI divider
        boxShadow: 'var(--mui-shadows-8)',
        borderRadius: 1,
        '&.Mui-expanded': {
          margin: 0, // Override MUI's default expanded margin
        },
      }}
    >
      <AccordionSummary
        expandIcon={<CaretDownIcon size={20} />}
        aria-controls="flight-stats-content"
        id="flight-stats-header"
        sx={{
          '& .MuiAccordionSummary-content': {
            my: 1.5,
          },
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Flight Statistics
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>
        <Stack spacing={3}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexWrap: 'wrap' }}>
            {/* Flight & Tour Stats Combined */}
            <Card sx={{ flex: '1 1 auto', minWidth: 250 }}>
              <CardContent>
                <Stack spacing={2.5}>
                  <BreakdownSection
                    title="Flight Breakdown"
                    icon={AirplaneTiltIcon}
                    entries={stats.flight}
                    byTypeSection={byType?.flight}
                  />

                  <Box sx={{ borderTop: 1, borderColor: 'divider' }} />

                  <BreakdownSection
                    title="Tour Breakdown"
                    icon={UsersIcon}
                    entries={stats.tours}
                    byTypeSection={byType?.tours}
                  />
                </Stack>
              </CardContent>
            </Card>

            {/* Bus Capacity */}
            <Card sx={{ flex: '1 1 auto', minWidth: 250, display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <BreakdownSection
                  title="Bus Breakdown"
                  icon={BusIcon}
                  entries={stats.buses}
                  byTypeSection={byType?.buses}
                />
              </CardContent>
            </Card>
          </Stack>
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}