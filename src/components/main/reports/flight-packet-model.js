import { formatFlightDateLong } from '@/components/main/flight/guardian-list-range';

function sectionTitleMatches(title, expected) {
  return String(title || '').trim().toLowerCase() === expected.toLowerCase();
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
    const rosterColumns = rosterSection?.columns ?? [];
    const paired = (rosterSection?.rows ?? []).filter((row) => row.kind === 'pair');
    const unpaired = (rosterSection?.rows ?? []).filter((row) => row.kind === 'unpaired');
    const rosterRows =
      paired.length === 0 && unpaired.length === 0
        ? []
        : [...paired, ...(paired.length && unpaired.length ? [{ marker: 'gap' }] : []), ...unpaired];

    const busLabel = meta.busLabel ?? '';

    return {
      meta,
      dateLabel: formatFlightDateLong(meta.flightDate),
      cellBusLabel: String(busLabel).toUpperCase(),
      rosterColumns,
      rosterRows,
      crew: crewSection ? { rows: crewSection.rows } : null,
      cell: cellSection
        ? { columns: cellSection.columns ?? [], rows: cellSection.rows ?? [] }
        : { columns: [], rows: [] },
    };
  });

  return { banner, buses };
}