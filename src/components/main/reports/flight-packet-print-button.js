'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import { File as FileIcon } from '@phosphor-icons/react/dist/ssr/File';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

export function FlightPacketPrintButton({ flightId }) {
  const [preparing, setPreparing] = React.useState(false);

  const handleClick = async () => {
    if (!flightId || preparing) {
      return;
    }

    const targetWindow = window.open('', '_blank');
    setPreparing(true);
    try {
      const result = await api.runReport('flight-packet', { flightId });

      if (!(result?.sections ?? []).length) {
        if (targetWindow && !targetWindow.closed) targetWindow.close();
        return;
      }

      for (const line of result.warnings ?? []) {
        if (String(line).trim()) {
          toast.warning(line);
        }
      }
      const { openFlightPacketPdf } = await import('@/components/main/reports/flight-packet-pdf');
      await openFlightPacketPdf({ result, targetWindow });
    } catch (error) {
      if (targetWindow && !targetWindow.closed) targetWindow.close();
      console.error('Failed to prepare flight packet PDF:', error);
      toast.error('Could not prepare the flight packet. Please try again.');
    } finally {
      setPreparing(false);
    }
  };

  return (
    <Button
      variant="outlined"
      size="small"
      onClick={handleClick}
      disabled={preparing}
      startIcon={<FileIcon size={16} />}
    >
      {preparing ? 'Preparing…' : 'Flight packet'}
    </Button>
  );
}