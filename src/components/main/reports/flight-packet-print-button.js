'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import { File as FileIcon } from '@phosphor-icons/react/dist/ssr/File';

import { api } from '@/lib/api';
import { apiErrorMessage } from '@/lib/api-error';
import { toast } from '@/components/core/toaster';
import { buildFlightPacketModel } from '@/components/main/reports/flight-packet-model';

export function FlightPacketPrintButton({ flightId, buttonSx, icon: Icon = FileIcon, triggerId, disableTabFocus }) {
  const [preparing, setPreparing] = React.useState(false);

  const handleClick = async () => {
    if (!flightId || preparing) {
      return;
    }

    const targetWindow = window.open('', '_blank');
    setPreparing(true);
    try {
      const result = await api.runReport('flight-packet', { flightId });
      const model = buildFlightPacketModel(result);

      const sections = result?.sections ?? [];
      const emptyPlaceholderPacket =
        sections.length === 0 ||
        (model.buses.length === 0 &&
          sections.every(
            (section) =>
              section.title === 'Roster' &&
              Array.isArray(section.columns) &&
              section.columns.length === 0 &&
              Array.isArray(section.rows) &&
              section.rows.length === 0
          ));

      if (emptyPlaceholderPacket) {
        if (targetWindow && !targetWindow.closed) targetWindow.close();
        toast.info('This flight has no bus data to include in the packet.');
        return;
      }

      const warningLines = (result.warnings ?? []).map((line) => String(line).trim()).filter(Boolean);
      if (warningLines.length > 0) {
        toast.warning(warningLines.join('\n'));
      }
      const { openFlightPacketPdf } = await import('@/components/main/reports/flight-packet-pdf');
      await openFlightPacketPdf({ result, targetWindow });
    } catch (error) {
      if (targetWindow && !targetWindow.closed) targetWindow.close();
      const status = error?.status;
      console.error('Failed to prepare flight packet PDF', typeof status === 'number' ? status : 'unknown');
      toast.error(apiErrorMessage(error, 'Could not prepare the flight packet. Please try again.'));
    } finally {
      setPreparing(false);
    }
  };

  return (
    <Button
      id={triggerId}
      variant="outlined"
      size="small"
      onClick={handleClick}
      disabled={preparing}
      startIcon={<Icon size={16} />}
      sx={buttonSx}
      tabIndex={disableTabFocus ? -1 : undefined}
    >
      {preparing ? 'Preparing…' : 'Flight packet'}
    </Button>
  );
}
