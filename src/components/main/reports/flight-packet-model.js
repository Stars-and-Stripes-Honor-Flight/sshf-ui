import { formatFlightDateLong } from '@/components/main/flight/guardian-list-range';

function sectionTitleMatches(title, expected) {
  return String(title || '').trim().toLowerCase() === expected.toLowerCase();
}

export function isPrintableRosterColumn(column) {
  return column?.id !== 'warning' && column?.label !== 'Warning';
}

export function printableRosterColumns(columns) {
  return (columns ?? []).filter(isPrintableRosterColumn);
}

function rowHasMismatch(row) {
  const text = String(row?.warning ?? '').trim();
  return text.length > 0;
}

function decorateRosterRow(row) {
  if (row?.marker === 'gap') {
    return row;
  }
  const mismatch = rowHasMismatch(row);
  return { ...row, mismatch: mismatch ? true : false };
}

/**
 * Group ReportResult sections into one view-model object per bus, in API order.
 * @param {import('@/schemas/generated/reportResult').ReportResult} result
 */
export function buildFlightPacketModel(result) {
  const sections = result?.sections ?? [];
  const banner = [...(result?.warnings ?? [])];

  if (sections.length === 0) {
    return { banner, buses: [] };
  }

  const busOrder = [];
  for (const section of sections) {
    const bus = section.group;
    if (bus && !busOrder.includes(bus)) {
      busOrder.push(bus);
    }
  }

  const buses = busOrder.map((busId) => {
    const groupSections = sections.filter((s) => s.group === busId);
    const rosterSection = groupSections.find((s) => sectionTitleMatches(s.title, 'Roster'));
    const cellSection = groupSections.find((s) => sectionTitleMatches(s.title, 'Cell list'));
    const crewSection = groupSections.find(
      (s) => sectionTitleMatches(s.title, 'Crew') && Array.isArray(s.rows) && s.rows.length > 0
    );

    const meta = rosterSection?.meta ?? cellSection?.meta ?? {};
    const rosterColumns = (rosterSection?.columns ?? []).filter(isPrintableRosterColumn);
    const paired = (rosterSection?.rows ?? []).filter((row) => row.kind === 'pair');
    const unpaired = (rosterSection?.rows ?? []).filter((row) => row.kind === 'unpaired');
    const rosterRowOrder =
      paired.length === 0 && unpaired.length === 0
        ? []
        : [...paired, ...(paired.length && unpaired.length ? [{ marker: 'gap' }] : []), ...unpaired];
    const rosterRows = rosterRowOrder.map(decorateRosterRow);
    const hasMismatch = rosterRows.some((row) => row.mismatch === true);

    const busLabel = meta.busLabel ?? '';

    return {
      meta,
      dateLabel: formatFlightDateLong(meta.flightDate),
      cellBusLabel: String(busLabel).toUpperCase(),
      rosterColumns,
      rosterRows,
      mismatchLegend: hasMismatch ? '* Bus mismatch' : '',
      crew: crewSection ? { rows: crewSection.rows } : null,
      cell: cellSection
        ? { columns: cellSection.columns ?? [], rows: cellSection.rows ?? [] }
        : { columns: [], rows: [] },
    };
  });

  return { banner, buses };
}