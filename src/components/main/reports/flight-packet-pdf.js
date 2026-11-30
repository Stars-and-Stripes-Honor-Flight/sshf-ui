import * as React from 'react';
import { pdf } from '@react-pdf/renderer';

import { FlightPacketDocument } from '@/components/main/reports/flight-packet-document';
import { buildFlightPacketModel } from '@/components/main/reports/flight-packet-model';

function fileName(flightName, busLabel) {
  const safe = String(flightName || 'flight')
    .replace(/[^\w.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const bus = String(busLabel || 'packet')
    .replace(/[^\w.-]+/g, '-')
    .replace(/-+/g, '-');
  return `${safe || 'flight'}-${bus || 'packet'}.pdf`;
}

export function downloadPdfBlob(blob, { fileName: name, targetWindow } = {}) {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return;
  }

  const url = URL.createObjectURL(blob);

  if (targetWindow && !targetWindow.closed) {
    targetWindow.location.href = url;
  } else if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  if (typeof window !== 'undefined') {
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

/**
 * Build the flight-packet PDF and download it (or open in targetWindow when provided).
 */
export async function openFlightPacketPdf({ result, targetWindow }) {
  const model = buildFlightPacketModel(result);
  if (!model.buses.length) {
    return;
  }

  const blob = await pdf(<FlightPacketDocument model={model} />).toBlob();
  const firstBus = model.buses[0]?.meta ?? {};
  const name = fileName(firstBus.flightName, 'flight-packet');
  downloadPdfBlob(blob, { fileName: name, targetWindow });
}