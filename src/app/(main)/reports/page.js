'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import { useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Link from '@mui/material/Link';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Download as DownloadIcon } from '@phosphor-icons/react/dist/ssr/Download';

import { useUser } from '@/hooks/use-user';
import { api } from '@/lib/api';
import { apiErrorMessage } from '@/lib/api-error';
import { AccessDenied } from '@/components/core/access-denied';
import { hasPermission, PERMISSIONS } from '@/lib/auth/permissions';
import {
  ALL_REPORT_IDS,
  findReportDefinition,
  REPORT_DESCRIPTIONS,
  REPORT_GROUPS,
} from '@/constants/reports-catalog';
import {
  downloadCallCenterFollowupCSV,
  downloadFlightRosterCSV,
  downloadTourLeadCSV,
} from '@/lib/exports';
import { getFlightsSorted, formatFlightNameForDisplay } from '@/lib/flights';
import { openFlightPacketPdf } from '@/components/main/reports/flight-packet-pdf';
import { defaultUpcomingFlightId, flightNameForId } from '@/lib/reports-flights';
import { paths } from '@/paths';

function FormatBadges({ formats }) {
  return (
    <Stack direction="row" spacing={0.5} component="span" sx={{ flexShrink: 0 }}>
      {formats.includes('pdf') ? (
        <Chip label="PDF" size="small" component="span" sx={{ height: 22, fontSize: '0.7rem' }} />
      ) : null}
      {formats.includes('csv') ? (
        <Chip label="CSV" size="small" component="span" sx={{ height: 22, fontSize: '0.7rem' }} />
      ) : null}
    </Stack>
  );
}

const narrowViewportSelectSx = {
  '& .MuiInputBase-root': {
    '@media (max-width: 899.95px)': {
      '--Input-minHeight': '44px',
    },
  },
};

const narrowViewportExportButtonSx = {
  '@media (max-width: 899.95px)': {
    '--Button-minHeight': '44px',
  },
};

function sortFlightsNewestFirst(list) {
  return [...list].sort((a, b) => new Date(b.flight_date) - new Date(a.flight_date));
}

function ReportsPage() {
  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'), { defaultMatches: true });
  const searchParams = useSearchParams();
  const { user, flights: contextFlights, flightsLoading: contextFlightsLoading } = useUser();

  const selectFieldSx = React.useMemo(
    () => ({
      ...narrowViewportSelectSx,
      '& .MuiInputBase-root': {
        ...narrowViewportSelectSx['& .MuiInputBase-root'],
        '--Input-minHeight': isPhone ? '44px' : '40px',
      },
    }),
    [isPhone]
  );

  const exportButtonSx = React.useMemo(
    () => ({
      ...narrowViewportExportButtonSx,
      '--Button-minHeight': isPhone ? '44px' : '40px',
      width: { md: 'auto' },
    }),
    [isPhone]
  );

  const toggleButtonSx = React.useMemo(
    () => ({
      textTransform: 'none',
      typography: 'body2',
      minWidth: 64,
      minHeight: { xs: 44, md: 40 },
      flex: isPhone ? 1 : undefined,
      '&:focus-visible': {
        outline: '2px solid',
        outlineColor: 'var(--mui-palette-primary-text)',
        outlineOffset: 2,
      },
    }),
    [isPhone]
  );

  const canViewExports = hasPermission(
    user?.permissions ?? [],
    PERMISSIONS.EXPORTS_READ
  );

  const initialReportId = React.useMemo(() => {
    const fromUrl = searchParams?.get('report') ?? '';
    return ALL_REPORT_IDS.includes(fromUrl) ? fromUrl : '';
  }, [searchParams]);

  const hasContextFlights = Array.isArray(contextFlights);
  const [fallbackFlights, setFallbackFlights] = React.useState([]);
  const [selectedReportId, setSelectedReportId] = React.useState(initialReportId);
  const [reportTouched, setReportTouched] = React.useState(false);
  const [selectedFlightId, setSelectedFlightId] = React.useState('');
  const [rosterFilter, setRosterFilter] = React.useState('All');
  const [isLoadingFallbackFlights, setIsLoadingFallbackFlights] = React.useState(true);
  const [activeExport, setActiveExport] = React.useState(null);
  const [loadError, setLoadError] = React.useState('');
  const [runError, setRunError] = React.useState('');
  const [runErrorStatus, setRunErrorStatus] = React.useState(null);
  const [infoMessage, setInfoMessage] = React.useState('');

  const flights = React.useMemo(
    () => (hasContextFlights ? sortFlightsNewestFirst(contextFlights) : fallbackFlights),
    [hasContextFlights, contextFlights, fallbackFlights]
  );
  const isLoadingFlights = hasContextFlights
    ? Boolean(contextFlightsLoading) && flights.length === 0
    : isLoadingFallbackFlights;

  const selectedFlightName = flightNameForId(flights, selectedFlightId);
  const hasFlightSelected = Boolean(selectedFlightId);
  const selectedReport = findReportDefinition(selectedReportId);
  const description = selectedReportId ? REPORT_DESCRIPTIONS[selectedReportId] : '';
  const reportParamsReady =
    Boolean(selectedReportId) && (!isLoadingFlights || reportTouched);
  const showsRosterInclude = selectedReportId === 'flight-roster';
  const showsPdfExport = selectedReportId === 'flight-packet' && hasFlightSelected;
  const showsCsvExport = Boolean(selectedReport?.formats.includes('csv') && hasFlightSelected);
  const isExporting = activeExport !== null;
  const flightsLoaded = !isLoadingFlights;
  const flightFieldHelperText = React.useMemo(() => {
    if (!flightsLoaded) {
      return 'Defaults to the next upcoming flight when one is available.';
    }
    if (flights.length === 0) {
      return 'No flights available';
    }
    if (!defaultUpcomingFlightId(flights)) {
      return hasFlightSelected
        ? undefined
        : 'No upcoming flights. Pick a past flight to export.';
    }
    return 'Defaults to the next upcoming flight when one is available.';
  }, [flights, flightsLoaded, hasFlightSelected]);

  React.useLayoutEffect(() => {
    if (!canViewExports || hasContextFlights) {
      return;
    }

    let active = true;
    setIsLoadingFallbackFlights(true);
    setLoadError('');

    try {
      const result = getFlightsSorted();
      if (Array.isArray(result)) {
        setFallbackFlights(result);
        setIsLoadingFallbackFlights(false);
        return;
      }

      void Promise.resolve(result)
        .then((flightList) => {
          if (!active) {
            return;
          }
          setFallbackFlights(flightList ?? []);
        })
        .catch((err) => {
          if (!active) {
            return;
          }
          setLoadError('Failed to load flights');
          console.error(err);
        })
        .finally(() => {
          if (active) {
            setIsLoadingFallbackFlights(false);
          }
        });
    } catch (err) {
      setLoadError('Failed to load flights');
      console.error(err);
      setIsLoadingFallbackFlights(false);
    }

    return () => {
      active = false;
    };
  }, [canViewExports, hasContextFlights]);

  React.useEffect(() => {
    if (!selectedReportId) {
      setSelectedFlightId('');
      return;
    }
    setSelectedFlightId(defaultUpcomingFlightId(flights));
  }, [selectedReportId, flights]);

  const resetRunState = React.useCallback(() => {
    setRunError('');
    setRunErrorStatus(null);
    setInfoMessage('');
  }, []);

  const handleReportChange = (event) => {
    const nextId = event.target.value;
    setReportTouched(true);
    setSelectedReportId(nextId);
    setRosterFilter('All');
    resetRunState();
  };

  const finishExportError = React.useCallback((err, targetWindow) => {
    if (targetWindow && !targetWindow.closed) {
      targetWindow.close();
    }
    const status = err?.status;
    setRunError(apiErrorMessage(err, 'Failed to run report'));
    setRunErrorStatus(typeof status === 'number' ? status : null);
    console.error('Failed to run report', typeof status === 'number' ? status : 'unknown');
  }, []);

  const handleExportPdf = async () => {
    if (!selectedFlightId || isExporting) {
      return;
    }
    resetRunState();
    const targetWindow = window.open('', '_blank');
    const flightId = selectedFlightId;
    setActiveExport('pdf');

    try {
      const result = await api.runReport('flight-packet', { flightId });
      if (!(result?.sections ?? []).length) {
        setInfoMessage('This flight has no bus data to include in the packet.');
        if (targetWindow && !targetWindow.closed) {
          targetWindow.close();
        }
        return;
      }

      await openFlightPacketPdf({ result, targetWindow });
    } catch (err) {
      finishExportError(err, targetWindow);
    } finally {
      setActiveExport(null);
    }
  };

  const handleExportCsv = () => {
    if (!selectedReportId || !selectedFlightId || isExporting) {
      return;
    }
    resetRunState();
    setActiveExport('csv');

    const finishCsvRun = () => {
      setActiveExport(null);
    };

    let exportPromise;

    if (selectedReportId === 'flight-roster') {
      exportPromise = downloadFlightRosterCSV({
        flightName: selectedFlightName,
        filter: rosterFilter,
      });
    } else if (selectedReportId === 'tour-lead') {
      exportPromise = downloadTourLeadCSV({ flightName: selectedFlightName });
    } else if (selectedReportId === 'call-center-follow-up') {
      exportPromise = downloadCallCenterFollowupCSV({ flightName: selectedFlightName });
    } else {
      finishCsvRun();
      return;
    }

    exportPromise
      .catch((err) => {
        finishExportError(err, null);
      })
      .finally(finishCsvRun);
  };

  if (!canViewExports) {
    return null;
  }

  return (
    <Box sx={{ py: 3, px: 2 }}>
      <Box sx={{ maxWidth: 800, mx: 'auto' }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" sx={{ mb: 1 }}>
              Reports
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Pick a report, set only the options it needs, then export.
            </Typography>
          </Box>

          {loadError ? <Alert severity="error">{loadError}</Alert> : null}
          {runErrorStatus === 403 ? <AccessDenied compact /> : runError ? <Alert severity="error">{runError}</Alert> : null}
          {infoMessage ? <Alert severity="info">{infoMessage}</Alert> : null}

          <Card>
            <CardContent>
              <Stack spacing={2.5}>
                <TextField
                  select
                  label="Report"
                  value={selectedReportId}
                  onChange={handleReportChange}
                  fullWidth
                  sx={selectFieldSx}
                  slotProps={{
                    select: {
                      displayEmpty: true,
                      renderValue: (value) => {
                        if (!value) {
                          return (
                            <Typography component="span" color="text.secondary">
                              Select a report
                            </Typography>
                          );
                        }
                        for (const group of REPORT_GROUPS) {
                          const match = group.reports.find((report) => report.id === value);
                          if (match) {
                            return match.title;
                          }
                        }
                        return value;
                      },
                    },
                  }}
                >
                  <MenuItem value="" disabled>
                    Select a report
                  </MenuItem>
                  {REPORT_GROUPS.flatMap((group) => [
                    <ListSubheader
                      key={`group-${group.group}`}
                      role="presentation"
                      disableSticky
                      sx={{ fontWeight: 600, lineHeight: '36px', typography: 'body2' }}
                    >
                      {group.group}
                    </ListSubheader>,
                    ...group.reports.map((report) => (
                      <MenuItem key={report.id} value={report.id} sx={{ pl: 4 }}>
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          spacing={1}
                          sx={{ width: '100%' }}
                        >
                          <span>{report.title}</span>
                          <FormatBadges formats={report.formats} />
                        </Stack>
                      </MenuItem>
                    )),
                  ])}
                </TextField>

                {reportParamsReady ? (
                  <>
                    <Typography variant="body2" color="text.secondary">
                      {description}
                    </Typography>

                    <TextField
                      select
                      label="Flight"
                      value={selectedFlightId}
                      onChange={(event) => {
                        setSelectedFlightId(event.target.value);
                        resetRunState();
                      }}
                      fullWidth
                      sx={selectFieldSx}
                      disabled={isLoadingFlights || isExporting}
                      helperText={flightFieldHelperText}
                    >
                      {flights.map((flight) => (
                        <MenuItem key={flight._id} value={flight._id}>
                          {formatFlightNameForDisplay(flight.name)}
                        </MenuItem>
                      ))}
                    </TextField>

                    {showsRosterInclude ? (
                      <Box>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                          Include
                        </Typography>
                        <ToggleButtonGroup
                          exclusive
                          fullWidth={isPhone}
                          value={rosterFilter}
                          onChange={(_event, value) => {
                            if (value) {
                              setRosterFilter(value);
                            }
                          }}
                          disabled={isExporting}
                        >
                          <ToggleButton value="All" sx={toggleButtonSx}>
                            All
                          </ToggleButton>
                          <ToggleButton value="Veterans" sx={toggleButtonSx}>
                            Veterans
                          </ToggleButton>
                          <ToggleButton value="Guardians" sx={toggleButtonSx}>
                            Guardians
                          </ToggleButton>
                        </ToggleButtonGroup>
                      </Box>
                    ) : null}

                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
                      {showsPdfExport ? (
                        <Button
                          variant="contained"
                          startIcon={
                            activeExport === 'pdf' ? (
                              <CircularProgress size={20} color="inherit" />
                            ) : (
                              <DownloadIcon />
                            )
                          }
                          onClick={handleExportPdf}
                          disabled={isExporting}
                          fullWidth={isPhone}
                          sx={exportButtonSx}
                        >
                          Export PDF
                        </Button>
                      ) : null}
                      {showsCsvExport ? (
                        <Button
                          variant="outlined"
                          startIcon={
                            activeExport === 'csv' ? (
                              <CircularProgress size={20} color="inherit" />
                            ) : (
                              <DownloadIcon />
                            )
                          }
                          onClick={handleExportCsv}
                          disabled={isExporting}
                          fullWidth={isPhone}
                          sx={exportButtonSx}
                        >
                          Export CSV
                        </Button>
                      ) : null}
                    </Stack>
                  </>
                ) : null}
              </Stack>
            </CardContent>
          </Card>

          <Typography variant="body2" color="text.secondary">
            Need something custom?{' '}
            <Link component={RouterLink} href={paths.main.tools.query} underline="hover">
              Ad-hoc Query
            </Link>
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}

export default ReportsPage;