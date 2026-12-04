'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { Download as DownloadIcon } from '@phosphor-icons/react/dist/ssr/Download';

import { UserContext } from '@/contexts/auth/domain/user-context';
import { api } from '@/lib/api';
import { hasPermission, PERMISSIONS } from '@/lib/auth/permissions';
import { getFlightsSorted, formatFlightNameForDisplay } from '@/lib/flights';
import { openFlightPacketPdf } from '@/components/main/reports/flight-packet-pdf';
import { paths } from '@/paths';

const EXPORT_DESTINATIONS = [
  { title: 'Flight Roster', href: paths.main.exports.flight },
  { title: 'Call Center Follow-up', href: paths.main.exports.callCenterFollowup },
  { title: 'Tour Lead', href: paths.main.exports.tourLead },
];

function requiresNonFlightIdParam(report) {
  return (report?.params ?? []).some((param) => param.required && param.name !== 'flightId');
}

function ReportsPage() {
  const userContext = React.useContext(UserContext);
  const canViewExports = hasPermission(
    userContext?.user?.permissions ?? [],
    PERMISSIONS.EXPORTS_READ
  );

  const [catalog, setCatalog] = React.useState([]);
  const [flights, setFlights] = React.useState([]);
  const [selectedReportId, setSelectedReportId] = React.useState('');
  const [selectedFlightId, setSelectedFlightId] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [isRunning, setIsRunning] = React.useState(false);
  const [loadError, setLoadError] = React.useState('');
  const [runError, setRunError] = React.useState('');
  const [infoMessage, setInfoMessage] = React.useState('');
  const [warnings, setWarnings] = React.useState([]);

  const selectedReport = catalog.find((entry) => entry.id === selectedReportId);

  React.useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setLoadError('');
        const [catalogResult, flightList] = await Promise.all([api.listReports(), getFlightsSorted()]);
        setCatalog(catalogResult?.reports ?? []);
        setFlights(flightList);
      } catch (err) {
        setLoadError('Failed to load reports');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, []);

  const cannotRunHere = Boolean(selectedReport && requiresNonFlightIdParam(selectedReport));
  const canDownloadFlightPacket =
    selectedReportId === 'flight-packet' &&
    Boolean(selectedFlightId) &&
    !cannotRunHere &&
    !isRunning &&
    !isLoading;

  const handleDownload = async () => {
    setRunError('');
    setInfoMessage('');
    setWarnings([]);

    const targetWindow = window.open('', '_blank');
    try {
      setIsRunning(true);
      const result = await api.runReport('flight-packet', { flightId: selectedFlightId });

      if (!(result?.sections ?? []).length) {
        setInfoMessage('This flight has no bus data to include in the packet.');
        if (targetWindow && !targetWindow.closed) targetWindow.close();
        return;
      }

      await openFlightPacketPdf({ result, targetWindow });

      if (result.warnings?.length) {
        setWarnings(result.warnings);
      }
    } catch (err) {
      if (targetWindow && !targetWindow.closed) targetWindow.close();
      const status = err?.status;
      if (status === 403) {
        console.error('Failed to run report', status);
        return;
      }
      setRunError('Failed to run report');
      console.error(
        'Failed to run report',
        typeof status === 'number' ? status : 'unknown'
      );
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Box sx={{ py: 3, px: 2 }}>
      <Box sx={{ maxWidth: 800, mx: 'auto' }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" sx={{ mb: 1 }}>
              Reports
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Run registered reports and download PDF output
            </Typography>
          </Box>

          {loadError && <Alert severity="error">{loadError}</Alert>}
          {runError && <Alert severity="error">{runError}</Alert>}
          {warnings.length > 0 && (
            <Alert severity="warning">
              {warnings.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </Alert>
          )}
          {infoMessage && <Alert severity="info">{infoMessage}</Alert>}

          {canViewExports ? (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Exports
                </Typography>
                <Stack spacing={1}>
                  {EXPORT_DESTINATIONS.map((destination) => (
                    <Link
                      component={RouterLink}
                      href={destination.href}
                      key={destination.href}
                      underline="hover"
                      variant="body1"
                    >
                      {destination.title}
                    </Link>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardContent>
              <Stack spacing={3}>
                <TextField
                  select
                  label="Report"
                  value={selectedReportId}
                  onChange={(e) => {
                    setSelectedReportId(e.target.value);
                    setWarnings([]);
                    setInfoMessage('');
                    setRunError('');
                  }}
                  fullWidth
                  disabled={isLoading || isRunning}
                >
                  {catalog.map((report) => (
                    <MenuItem key={report.id} value={report.id}>
                      {report.title}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  label="Flight"
                  value={selectedFlightId}
                  onChange={(e) => setSelectedFlightId(e.target.value)}
                  fullWidth
                  disabled={isLoading || isRunning}
                >
                  {flights.map((flight) => (
                    <MenuItem key={flight._id} value={flight._id}>
                      {formatFlightNameForDisplay(flight.name)}
                    </MenuItem>
                  ))}
                </TextField>

                {cannotRunHere && (
                  <Typography variant="body2" color="text.secondary">
                    This report cannot be run from this page yet.
                  </Typography>
                )}

                <Button
                  variant="contained"
                  startIcon={isRunning ? <CircularProgress size={20} /> : <DownloadIcon />}
                  onClick={handleDownload}
                  disabled={!canDownloadFlightPacket}
                  fullWidth
                >
                  {isRunning ? 'Running...' : 'Download PDF'}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Box>
    </Box>
  );
}

export default ReportsPage;