import { dayjs } from '@/lib/dayjs';

export function formatFlightRoute(flightDocument) {
  const alpha = flightDocument?.stops?.alpha?.filter((label) => label && String(label).trim()) ?? [];
  const bravo = flightDocument?.stops?.bravo?.filter((label) => label && String(label).trim()) ?? [];
  const labels = [...alpha, ...bravo];
  if (labels.length === 0) {
    return 'Route TBD';
  }
  if (labels.length === 1) {
    return labels[0];
  }
  return `${labels[0]} → ${labels[labels.length - 1]}`;
}

export function countFlightBuses(stats) {
  const buses = stats?.buses;
  if (!buses || typeof buses !== 'object') {
    return 0;
  }
  return Object.keys(buses).filter((key) => key !== 'None').length;
}

export function formatFlightSubtitle({ flightDate, flightDocument, stats }) {
  const parts = [];
  if (flightDate != null && flightDate !== '') {
    const parsed = dayjs(flightDate);
    if (parsed.isValid()) {
      parts.push(parsed.format('ddd, MMM D, YYYY'));
    }
  }
  parts.push(formatFlightRoute(flightDocument));
  const busCount = countFlightBuses(stats);
  if (busCount > 0) {
    parts.push(`${busCount} ${busCount === 1 ? 'bus' : 'buses'}`);
  }
  return parts.join(' · ');
}

export function buildCompleteFlightHelp({
  flightDateForComplete,
  stopsDirty,
  completeFlightDateHelpId,
}) {
  if (stopsDirty) {
    return {
      completeFlightEnabled: false,
      completeFlightHelp: 'Save or discard your Stops changes first.',
      completeFlightDateHelpId,
    };
  }

  if (flightDateForComplete == null || flightDateForComplete === '') {
    return {
      completeFlightEnabled: false,
      completeFlightHelp: 'Flight date is missing, so Complete Flight is not available yet.',
      completeFlightDateHelpId,
    };
  }

  const parsedFlightDate = dayjs(flightDateForComplete);
  if (!parsedFlightDate.isValid()) {
    return {
      completeFlightEnabled: false,
      completeFlightHelp: 'Flight date is invalid, so Complete Flight is not available yet.',
      completeFlightDateHelpId,
    };
  }

  const today = dayjs().startOf('day');
  const flightDay = parsedFlightDate.startOf('day');
  const completeFlightEnabled = today.isAfter(flightDay);
  let completeFlightHelp = '';
  if (!completeFlightEnabled) {
    completeFlightHelp = `Available after the flight date (${parsedFlightDate.format('MMM D, YYYY')}).`;
  }

  return {
    completeFlightEnabled,
    completeFlightHelp,
    completeFlightDateHelpId,
  };
}