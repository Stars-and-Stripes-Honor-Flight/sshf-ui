'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { Download as DownloadIcon } from '@phosphor-icons/react/dist/ssr/Download';
import { Export as ExportIcon } from '@phosphor-icons/react/dist/ssr/Export';

import { downloadFlightRosterCSV, downloadCallCenterFollowupCSV, downloadTourLeadCSV } from '@/lib/exports';
import { toast } from '@/components/core/toaster';

export function FlightExportMenu({
  flightName,
  onExporting,
  disabled = false,
  stopPropagation = false,
  triggerVariant = 'icon',
  buttonSx,
  hideTrigger = false,
  anchorEl: controlledAnchor,
  onAnchorChange,
}) {
  const [internalAnchor, setInternalAnchor] = React.useState(null);
  const [isExporting, setIsExporting] = React.useState(false);

  const anchorEl = controlledAnchor !== undefined ? controlledAnchor : internalAnchor;
  const setAnchorEl = onAnchorChange ?? setInternalAnchor;

  const handleMenuOpen = (event) => {
    if (stopPropagation) event.stopPropagation();
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = (event) => {
    if (stopPropagation && event?.stopPropagation) event.stopPropagation();
    setAnchorEl(null);
  };

  const handleExportClick = async (exportType, filter, event) => {
    if (stopPropagation) event.stopPropagation();
    handleMenuClose(event);

    try {
      setIsExporting(true);
      onExporting?.(true);

      if (exportType === 'roster') {
        await downloadFlightRosterCSV({
          flightName: flightName,
          filter: filter,
        });
      } else if (exportType === 'callcenter') {
        await downloadCallCenterFollowupCSV({
          flightName: flightName,
        });
      } else if (exportType === 'tourlead') {
        await downloadTourLeadCSV({
          flightName: flightName,
        });
      }
      toast.success('Export completed successfully');
    } catch (err) {
      console.error('Failed to export flight data:', err);
      toast.error('Failed to export flight data. Please try again later.');
    } finally {
      setIsExporting(false);
      onExporting?.(false);
    }
  };

  return (
    <>
      {!hideTrigger && triggerVariant === 'button' ? (
        <Button
          variant="outlined"
          size="small"
          onClick={handleMenuOpen}
          disabled={disabled || isExporting}
          title="Export flight data"
          aria-label="Export flight data"
          startIcon={<ExportIcon size={18} />}
          endIcon={<CaretDownIcon size={14} />}
          sx={buttonSx}
        >
          Export
        </Button>
      ) : null}
      {!hideTrigger && triggerVariant === 'icon' ? (
        <IconButton
          size="medium"
          onClick={handleMenuOpen}
          disabled={disabled || isExporting}
          title="Export flight data"
          aria-label="Export flight data"
          sx={{
            flexShrink: 0,
            '--IconButton-size': { xs: '44px', md: '40px' },
            ...buttonSx,
          }}
        >
          <DownloadIcon size={20} />
        </IconButton>
      ) : null}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem onClick={(event) => { event.stopPropagation(); handleExportClick('roster', 'All', event); }}>
          <DownloadIcon size={18} style={{ marginRight: 8 }} />
          <Typography>Export All (CSV)</Typography>
        </MenuItem>
        <MenuItem onClick={(event) => { event.stopPropagation(); handleExportClick('roster', 'Veterans', event); }}>
          <DownloadIcon size={18} style={{ marginRight: 8 }} />
          <Typography>Export Veterans Only</Typography>
        </MenuItem>
        <MenuItem onClick={(event) => { event.stopPropagation(); handleExportClick('roster', 'Guardians', event); }}>
          <DownloadIcon size={18} style={{ marginRight: 8 }} />
          <Typography>Export Guardians Only</Typography>
        </MenuItem>
        <MenuItem disabled sx={{ opacity: 0.5 }} />
        <MenuItem onClick={(event) => { event.stopPropagation(); handleExportClick('callcenter', null, event); }}>
          <DownloadIcon size={18} style={{ marginRight: 8 }} />
          <Typography>Export Call Center CSV</Typography>
        </MenuItem>
        <MenuItem onClick={(event) => { event.stopPropagation(); handleExportClick('tourlead', null, event); }}>
          <DownloadIcon size={18} style={{ marginRight: 8 }} />
          <Typography>Export Tour Lead CSV</Typography>
        </MenuItem>
      </Menu>
    </>
  );
}