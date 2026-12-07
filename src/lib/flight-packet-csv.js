/**
 * Flatten a flight-packet ReportResult into a single CSV string (client-side).
 */

function sanitizeCellValue(field) {
  return String(field ?? '').replace(/[\r\n]+/g, ' ');
}

function escapeField(field, delimiter = ',') {
  const str = sanitizeCellValue(field);
  const needsQuote = str.includes(delimiter) || str.includes('"');
  if (needsQuote) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowToLine(row, columns, delimiter) {
  const values = columns.map((column) => escapeField(row[column.id], delimiter));
  return values.join(delimiter);
}

/**
 * @param {import('@/schemas/generated/reportResult').ReportResult | { sections?: unknown[] }} result
 * @param {{ delimiter?: string }} [options]
 * @returns {string}
 */
export function flightPacketResultToCsv(result, options = {}) {
  const delimiter = options.delimiter ?? ',';
  const sections = result?.sections ?? [];
  const lines = [];

  for (const section of sections) {
    const columns = section?.columns ?? [];
    if (!columns.length) {
      continue;
    }
    const header = columns.map((column) => escapeField(column.label, delimiter)).join(delimiter);
    lines.push(header);
    for (const row of section?.rows ?? []) {
      if (row?.marker === 'gap') {
        continue;
      }
      lines.push(rowToLine(row, columns, delimiter));
    }
  }

  return `${lines.join('\n')}\n`;
}

function packetCsvFileName(flightName) {
  const safe = String(flightName || 'flight')
    .replace(/[^\w.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${safe || 'flight'}-flight-packet.csv`;
}

/**
 * Build CSV from a packet result and trigger a browser download.
 * @param {import('@/schemas/generated/reportResult').ReportResult} result
 */
export function downloadFlightPacketCsv(result) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }

  const flightName =
    result?.sections?.find((section) => section?.meta?.flightName)?.meta?.flightName ?? 'flight';
  const csv = flightPacketResultToCsv(result);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = packetCsvFileName(flightName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
}