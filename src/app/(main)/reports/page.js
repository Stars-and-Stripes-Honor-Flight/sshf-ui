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

import { UserContext } from '@/contexts/auth/domain/user-context';
import { api } from '@/lib/api';
import { hasPermission, PERMISSIONS } from '@/lib/auth/permissions';
import {
  ALL_REPORT_IDS,
  REPORT_DESCRIPTIONS,
  REPORT_GROUPS,
} from '@/constants/reports-catalog';
import {
  downloadCallCenterFollowupCSV,
  downloadFlightRosterCSV,
  downloadTourLeadCSV,
} from '@/lib/exports';
import { downloadFlightPacketCsv } from '@/lib/flight-packet-csv';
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

function ReportsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const searchParams = useSearchParams();
  const userContext = React.useContext(UserContext);
  const canViewExports = hasPermission(
    userContext?.user?.permissions ?? [],
    PERMISSIONS.EXPORTS_READ
  );

  const initialReportId = React.useMemo(() => {
    const fromUrl = searchParams?.get('report') ?? '';
    return ALL_REPORT_IDS.includes(fromUrl) ? fromUrl : '';
  }, [searchParams]);

  const [flights, setFlights] = React.useState([]);
  const [selectedReportId, setSelectedReportId] = React.useState(initialReportId);
  const [reportTouched, setReportTouched] = React.useState(false);
  const [selectedFlightId, setSelectedFlightId] = React.useState('');
  const [rosterFilter, setRosterFilter] = React.useState('All');
  const [isLoadingFlights, setIsLoadingFlights] = React.useState(false);
  const [isRunning, setIsRunning] = React.useState(false);
  const [loadError, setLoadError] = React.useState('');
  const [runError, setRunError] = React.useState('');
  const [infoMessage, setInfoMessage] = React.useState('');

  const selectedFlightName = flightNameForId(flights, selectedFlightId);
  const hasFlightSelected = Boolean(selectedFlightId);
  const description = selectedReportId ? REPORT_DESCRIPTIONS[selectedReportId] : '';
  const reportParamsReady =
    Boolean(selectedReportId) &&
    (!isLoadingFlights || (reportTouched && flights.length > 0));
  const showsRosterInclude = selectedReportId === 'flight-roster';
  const showsPdfExport = selectedReportId === 'flight-packet' && hasFlightSelected;
  const showsCsvExport = Boolean(selectedReportId) && hasFlightSelected;

  React.useLayoutEffect(() => {
    if (!canViewExports) {
      return;
    }

    let active = true;
    setIsLoadingFlights(true);
    setLoadError('');

    try {
      const result = getFlightsSorted();
      if (Array.isArray(result)) {
        setFlights(result);
        setIsLoadingFlights(false);
        return;
      }

      void Promise.resolve(result)
        .then((flightList) => {
          if (!active) {
            return;
          }
          setFlights(flightList ?? []);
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
            setIsLoadingFlights(false);
          }
        });
    } catch (err) {
      setLoadError('Failed to load flights');
      console.error(err);
      setIsLoadingFlights(false);
    }

    return () => {
      active = false;
    };
  }, [canViewExports]);

  React.useEffect(() => {
    if (!selectedReportId) {
      setSelectedFlightId('');
      return;
    }
    setSelectedFlightId(defaultUpcomingFlightId(flights));
  }, [selectedReportId, flights]);

  const resetRunState = React.useCallback(() => {
    setRunError('');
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
    if (status === 403) {
      console.error('Failed to run report', status);
      return;
    }
    setRunError('Failed to run report');
    console.error('Failed to run report', typeof status === 'number' ? status : 'unknown');
  }, []);

  const handleExportPdf = async () => {
    if (!selectedFlightId || isRunning) {
      return;
    }
    resetRunState();
    const targetWindow = window.open('', '_blank');
    const flightId = selectedFlightId;
    setIsRunning(true);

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
      setIsRunning(false);
    }
  };

  const handleExportCsv = () => {
    if (!selectedReportId || !selectedFlightId || isRunning) {
      return;
    }
    resetRunState();

    if (selectedReportId === 'flight-packet') {
      api
        .runReport('flight-packet', { flightId: selectedFlightId })
        .then((result) => {
          if (!(result?.sections ?? []).length) {
            setInfoMessage('This flight has no bus data to include in the packet.');
            return;
          }
          downloadFlightPacketCsv(result);
        })
        .catch((err) => {
          finishExportError(err, null);
        });
      return;
    }

    setIsRunning(true);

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
      setIsRunning(false);
      return;
    }

    exportPromise
      .catch((err) => {
        finishExportError(err, null);
      })
      .finally(() => {
        setIsRunning(false);
      });
  };

  const exportButtonSx = isMobile ? { '--Button-minHeight': '44px' } : undefined;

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
          {runError ? <Alert severity="error">{runError}</Alert> : null}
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
                  SelectProps={{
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
                  }}
                >
                  <MenuItem value="" disabled>
                    Select a report
                  </MenuItem>
                  {REPORT_GROUPS.flatMap((group) => [
                    <MenuItem
                      key={`group-${group.group}`}
                      disabled
                      value={`__group-${group.group}`}
                      sx={{ opacity: '1 !important' }}
                    >
                      <Typography
                        component="span"
                        variant="overline"
                        sx={{ fontWeight: 600, letterSpacing: '0.08em' }}
                      >
                        {group.group}
                      </Typography>
                    </MenuItem>,
                    ...group.reports.map((report) => (
                      <MenuItem key={report.id} value={report.id}>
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
                      disabled={isLoadingFlights || isRunning}
                      helperText="Defaults to the next upcoming flight when one is available."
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
                          value={rosterFilter}
                          onChange={(_event, value) => {
                            if (value) {
                              setRosterFilter(value);
                            }
                          }}
                          disabled={isRunning}
                          fullWidth={isMobile}
                        >
                          <ToggleButton value="All">All</ToggleButton>
                          <ToggleButton value="Veterans">Veterans</ToggleButton>
                          <ToggleButton value="Guardians">Guardians</ToggleButton>
                        </ToggleButtonGroup>
                      </Box>
                    ) : null}

                    <Stack spacing={1.5}>
                      {showsPdfExport ? (
                        <Button
                          variant="contained"
                          startIcon={isRunning ? <CircularProgress size={20} color="inherit" /> : <DownloadIcon />}
                          onClick={handleExportPdf}
                          disabled={isRunning}
                          fullWidth={isMobile}
                          sx={exportButtonSx}
                        >
                          Export PDF
                        </Button>
                      ) : null}
                      {showsCsvExport ? (
                        <Button
                          variant="contained"
                          startIcon={isRunning ? <CircularProgress size={20} color="inherit" /> : <DownloadIcon />}
                          onClick={handleExportCsv}
                          disabled={isRunning}
                          fullWidth={isMobile}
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