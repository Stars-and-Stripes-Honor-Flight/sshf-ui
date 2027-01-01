'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { CheckSquare as CheckSquareIcon } from '@phosphor-icons/react/dist/ssr/CheckSquare';
import { DotsThree as DotsThreeIcon } from '@phosphor-icons/react/dist/ssr/DotsThree';
import { FileText as FileTextIcon } from '@phosphor-icons/react/dist/ssr/FileText';
import { Info as InfoIcon } from '@phosphor-icons/react/dist/ssr/Info';
import { Printer as PrinterIcon } from '@phosphor-icons/react/dist/ssr/Printer';

import { formatFlightNameForDisplay } from '@/lib/flights';
import { FlightExportMenu } from '@/components/main/flight/flight-export-menu';
import { GuardianListPrintButton } from '@/components/main/flight/guardian-list-print-dialog';
import { FlightPacketPrintButton } from '@/components/main/reports/flight-packet-print-button';
import { DetailBreadcrumb } from '@/components/main/shared/detail-breadcrumb';
import { paths } from '@/paths';
import { rosterFilledStatusChipSx } from '@/components/main/flight/roster-accessible-chips';
import { rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';

const ACTION_BUTTON_SX = {
  height: { xs: 44, md: 40 },
  minHeight: { xs: 44, md: 40 },
  whiteSpace: 'nowrap',
};

function CompleteFlightCaption({ id, text }) {
  if (!text) {
    return null;
  }
  return (
    <Stack direction="row" spacing={0.5} alignItems="flex-start" justifyContent="flex-end">
      <InfoIcon size={16} aria-hidden style={{ marginTop: 2, flexShrink: 0 }} />
      <Typography id={id} variant="caption" color="text.secondary" sx={{ textAlign: 'right' }}>
        {text}
      </Typography>
    </Stack>
  );
}

export function FlightDetailsHeader({
  flightName,
  flightDate,
  subtitle,
  pairs,
  flightId,
  isCompleted,
  canExport,
  canManageFlights,
  completeFlightEnabled,
  completeFlightHelp,
  completeFlightDateHelpId,
  onCompleteFlight,
  breadcrumbSegments,
  hideDesktopGuardianListPrint = false,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const outlinedActionSx = React.useMemo(
    () => ({ ...ACTION_BUTTON_SX, ...rosterOutlinedPrimarySx(theme) }),
    [theme]
  );
  const [mobileAnchor, setMobileAnchor] = React.useState(null);
  const [exportAnchor, setExportAnchor] = React.useState(null);
  const mobilePrintHostRef = React.useRef(null);

  React.useLayoutEffect(() => {
    if (!isMobile) {
      return;
    }
    mobilePrintHostRef.current?.setAttribute('inert', '');
  }, [isMobile]);

  const displayName = formatFlightNameForDisplay(flightName);

  const segments =
    breadcrumbSegments ??
    [
      { label: 'Flights', href: paths.main.search.flights },
      { label: displayName },
    ];

  const openMobileMenu = (event) => {
    setMobileAnchor(event.currentTarget);
  };

  const closeMobileMenu = () => {
    setMobileAnchor(null);
  };

  const desktopActions = (
    <Stack spacing={0.75} alignItems="flex-end">
      <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="flex-end" useFlexGap>
        {hideDesktopGuardianListPrint ? null : (
          <GuardianListPrintButton
            pairs={pairs}
            flightName={flightName}
            flightDate={flightDate}
            buttonSx={ACTION_BUTTON_SX}
          />
        )}
        {canExport && flightId ? (
          <FlightPacketPrintButton flightId={flightId} buttonSx={outlinedActionSx} icon={FileTextIcon} />
        ) : null}
        {canExport ? (
          <FlightExportMenu
            flightName={flightName}
            stopPropagation={false}
            triggerVariant="button"
            buttonSx={outlinedActionSx}
            anchorEl={exportAnchor}
            onAnchorChange={setExportAnchor}
          />
        ) : null}
        {canManageFlights && !isCompleted ? (
          <Button
            variant="outlined"
            disabled={!completeFlightEnabled}
            aria-describedby={completeFlightHelp ? completeFlightDateHelpId : undefined}
            onClick={onCompleteFlight}
            startIcon={<CheckSquareIcon size={18} />}
            sx={outlinedActionSx}
          >
            Complete Flight
          </Button>
        ) : null}
      </Stack>
      {canManageFlights && !isCompleted && completeFlightHelp ? (
        <CompleteFlightCaption id={completeFlightDateHelpId} text={completeFlightHelp} />
      ) : null}
    </Stack>
  );

  return (
    <div>
      <DetailBreadcrumb segments={segments} />
      <Stack
        direction="row"
        alignItems="flex-start"
        justifyContent="space-between"
        spacing={2}
        sx={{ mt: 1, mb: 0.5 }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h4">{displayName}</Typography>
            <Chip
              label={isCompleted ? 'Completed' : 'Active'}
              size="small"
              sx={{
                fontWeight: 600,
                ...rosterFilledStatusChipSx(theme, isCompleted ? 'info' : 'success'),
              }}
            />
          </Stack>
          {subtitle ? (
            <Typography color="text.secondary" variant="body1" sx={{ mt: 0.75 }}>
              {subtitle}
            </Typography>
          ) : null}
        </Box>
        {isMobile ? (
          <IconButton
            aria-label="Flight actions"
            onClick={openMobileMenu}
            sx={{
              width: 44,
              height: 44,
              flexShrink: 0,
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
            }}
          >
            <DotsThreeIcon size={24} />
          </IconButton>
        ) : (
          desktopActions
        )}
      </Stack>

      <Menu
        anchorEl={mobileAnchor}
        open={Boolean(mobileAnchor)}
        onClose={closeMobileMenu}
        slotProps={{
          paper: { sx: { minWidth: 260 } },
        }}
      >
        <MenuItem
          onClick={() => {
            closeMobileMenu();
            document.getElementById('guardian-list-print-trigger')?.click();
          }}
          sx={{ minHeight: 48 }}
        >
          <PrinterIcon size={18} style={{ marginRight: 12 }} />
          Print guardian list
        </MenuItem>
        {canExport && flightId ? (
          <MenuItem
            onClick={() => {
              closeMobileMenu();
              document.getElementById('flight-packet-print-trigger')?.click();
            }}
            sx={{ minHeight: 48 }}
          >
            <FileTextIcon size={18} style={{ marginRight: 12 }} />
            Flight packet
          </MenuItem>
        ) : null}
        {canExport ? (
          <MenuItem
            onClick={(event) => {
              closeMobileMenu();
              setExportAnchor(event.currentTarget);
            }}
            sx={{ minHeight: 48 }}
          >
            Export flight data…
          </MenuItem>
        ) : null}
        {canManageFlights && !isCompleted ? <Divider key="complete-flight-divider" /> : null}
        {canManageFlights && !isCompleted ? (
          <MenuItem
            key="complete-flight"
            disabled={!completeFlightEnabled && !completeFlightHelp}
            onClick={() => {
              if (completeFlightEnabled) {
                closeMobileMenu();
                onCompleteFlight();
              }
            }}
            aria-describedby={completeFlightHelp ? completeFlightDateHelpId : undefined}
            sx={{ minHeight: 48, alignItems: 'flex-start', flexDirection: 'column', py: 1 }}
          >
            <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckSquareIcon size={18} />
              Complete Flight
            </Box>
            {!completeFlightEnabled && completeFlightHelp ? (
              <Typography variant="caption" color="text.secondary" sx={{ pl: 3.5, pt: 0.25 }}>
                {completeFlightHelp}
              </Typography>
            ) : null}
          </MenuItem>
        ) : null}
      </Menu>

      {isMobile ? (
        <Box
          ref={mobilePrintHostRef}
          inert
          sx={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            overflow: 'hidden',
            clip: 'rect(0 0 0 0)',
            whiteSpace: 'nowrap',
          }}
        >
          <GuardianListPrintButton
            pairs={pairs}
            flightName={flightName}
            flightDate={flightDate}
            triggerId="guardian-list-print-trigger"
            disableTabFocus
          />
          {canExport && flightId ? (
            <FlightPacketPrintButton flightId={flightId} triggerId="flight-packet-print-trigger" disableTabFocus />
          ) : null}
        </Box>
      ) : null}

      {canExport ? (
        <FlightExportMenu
          flightName={flightName}
          stopPropagation={false}
          hideTrigger
          anchorEl={exportAnchor}
          onAnchorChange={setExportAnchor}
        />
      ) : null}

    </div>
  );
}