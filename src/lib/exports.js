/**
 * Export utilities for downloading CSV files from API endpoints
 */

import { api } from '@/lib/api';
import { friendlyForbiddenMessage } from '@/lib/auth/permissions';
import { notifyPermissionsStale } from '@/lib/auth/permissions-refresh';

/**
 * Download CSV file from an API response
 * @param {Response} response - The fetch response object
 * @param {string} filename - Filename for the downloaded file
 */
async function downloadFromResponse(response, filename = 'export.csv') {
  try {
    // Get the blob from response
    const blob = await response.blob();

    // Create a temporary URL for the blob
    const blobUrl = window.URL.createObjectURL(blob);

    // Create a temporary anchor element and trigger download
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();

    // Clean up
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Error downloading CSV:', error);
    throw error;
  }
}

/**
 * Download flight roster CSV
 * @param {Object} options - Export options
 * @param {string} options.flightName - Optional flight name to filter
 * @param {string} options.filter - Optional filter (All, Veterans, Guardians) - defaults to 'All'
 */
export async function downloadFlightRosterCSV(options = {}) {
  try {
    const filename = options.flightName 
      ? `flight-roster-${options.flightName}.csv`
      : 'flight-roster.csv';

    const response = await api.exportFlightRoster(
      options.flightName,
      options.filter || 'All'
    );

    return downloadFromResponse(response, filename);
  } catch (error) {
    console.error('Error downloading flight roster:', error);
    throw error;
  }
}

/**
 * Download call center follow-up CSV
 * @param {Object} options - Export options
 * @param {string} options.flightName - Optional flight name to filter
 */
export async function downloadCallCenterFollowupCSV(options = {}) {
  try {
    const filename = options.flightName
      ? `call-center-followup-${options.flightName}.csv`
      : 'call-center-followup.csv';

    const response = await api.exportCallCenterFollowup(options.flightName);

    return downloadFromResponse(response, filename);
  } catch (error) {
    console.error('Error downloading call center follow-up:', error);
    throw error;
  }
}

/**
 * Download tour lead CSV
 * @param {Object} options - Export options
 * @param {string} options.flightName - Optional flight name to filter
 */
export async function downloadTourLeadCSV(options = {}) {
  try {
    const filename = options.flightName
      ? `tour-lead-${options.flightName}.csv`
      : 'tour-lead.csv';

    const response = await api.exportTourLead(options.flightName);

    return downloadFromResponse(response, filename);
  } catch (error) {
    console.error('Error downloading tour lead:', error);
    throw error;
  }
}

function buildFullExportFallbackFilename(now = new Date()) {
  const iso = now.toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/:/g, '-');
  return `sshf-data-export-${iso}.zip`;
}

function isSafeDownloadFilename(candidate) {
  if (typeof candidate !== 'string') {
    return false;
  }
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) {
    return false;
  }
  // Reject ASCII control characters.
  for (let index = 0; index < trimmed.length; index += 1) {
    const code = trimmed.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) {
      return false;
    }
  }
  return true;
}

/**
 * Extract a safe ZIP download filename from Content-Disposition, falling back
 * to a UTC timestamped archive name when missing or unsafe.
 * @param {string | null | undefined} contentDisposition
 * @param {Date} [now]
 * @returns {string}
 */
export function getFullExportFilename(contentDisposition, now = new Date()) {
  const fallback = buildFullExportFallbackFilename(now);
  if (typeof contentDisposition !== 'string' || !contentDisposition.trim()) {
    return fallback;
  }

  let candidate = null;

  const rfc5987Match = contentDisposition.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/);
  if (rfc5987Match?.[1]) {
    try {
      candidate = decodeURIComponent(rfc5987Match[1].trim().replace(/^"(.*)"$/, '$1'));
    } catch {
      candidate = null;
    }
  }

  if (!candidate) {
    const quotedMatch = contentDisposition.match(/filename\s*=\s*"([^"]+)"/i);
    if (quotedMatch?.[1]) {
      candidate = quotedMatch[1];
    } else {
      const unquotedMatch = contentDisposition.match(/filename\s*=\s*([^;\s]+)/i);
      if (unquotedMatch?.[1]) {
        candidate = unquotedMatch[1];
      }
    }
  }

  if (!isSafeDownloadFilename(candidate)) {
    return fallback;
  }

  return candidate.trim();
}

/**
 * Stream and save the full data portability ZIP archive.
 * @param {Object} [options]
 * @param {string} [options.reason]
 * @returns {Promise<{ filename: string, exportId: string | null }>}
 */
export async function downloadFullDataExport({ reason } = {}) {
  const trimmedReason = typeof reason === 'string' ? reason.trim() : '';

  let response;
  try {
    response = await api.exportFullData({ reason: trimmedReason });
  } catch (error) {
    if (error?.status === 403) {
      notifyPermissionsStale();
    }
    throw error;
  }

  const contentDisposition = response.headers?.get?.('Content-Disposition') ?? null;
  const exportId = response.headers?.get?.('X-Export-Id') || null;
  const filename = getFullExportFilename(contentDisposition);

  let blob;
  try {
    blob = await response.blob();
  } catch (error) {
    console.error('Error streaming full data export:', error);
    const interrupted = new Error('The download was interrupted before completing.', { cause: error });
    interrupted.code = 'DOWNLOAD_INTERRUPTED';
    throw interrupted;
  }

  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  try {
    document.body.appendChild(link);
    link.click();
  } finally {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
    window.URL.revokeObjectURL(blobUrl);
  }

  return { filename, exportId };
}

/**
 * Map a full data export failure to a safe, user-facing message.
 * Never exposes permission names, hostnames, or configurable rate-limit windows.
 * @param {unknown} error
 * @returns {string}
 */
export function formatFullExportError(error) {
  const status = error?.status;

  if (status === 400) {
    return 'The export request was invalid. Please check your reason and try again.';
  }

  if (status === 403) {
    return friendlyForbiddenMessage();
  }

  if (status === 429) {
    const message = String(error?.message || '').toLowerCase();
    if (message.includes('in progress')) {
      const retrySeconds = Number(error?.retryAfter);
      const waitText =
        Number.isFinite(retrySeconds) && retrySeconds >= 90
          ? `about ${Math.ceil(retrySeconds / 60)} minutes`
          : 'about a minute';
      return `A full data export is already in progress. Please wait ${waitText} and try again.`;
    }
    return 'Too many export requests. Please wait and try again.';
  }

  if (status === 500) {
    return 'The server could not build the full data export. Please try again later.';
  }

  if (status === 503) {
    return 'The export service is temporarily unavailable. Please try again shortly.';
  }

  if (error?.code === 'DOWNLOAD_INTERRUPTED' || error instanceof TypeError || status === undefined) {
    return 'The download was interrupted before completing. Please try again.';
  }

  return 'Something went wrong while generating the export. Please try again.';
}
