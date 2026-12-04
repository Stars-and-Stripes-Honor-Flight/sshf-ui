/**
 * Phase 1 report picker catalog (issue #341). Static list; not fetched from GET /reports.
 */

export const REPORT_DESCRIPTIONS = {
  'flight-packet':
    'Printable packet with the roster, cell list, and crew for one flight.',
  'tour-lead': 'Tour lead sheet for one flight. Export is CSV only.',
  'flight-roster': 'Complete roster data for one flight. Export is CSV only.',
  'call-center-follow-up': 'Call center follow-up list for one flight. Export is CSV only.',
};

/** @type {{ group: string; reports: { id: string; title: string; formats: ('pdf' | 'csv')[] }[] }[]} */
export const REPORT_GROUPS = [
  {
    group: 'Flight Day',
    reports: [
      { id: 'flight-packet', title: 'Flight Packet', formats: ['pdf', 'csv'] },
      { id: 'tour-lead', title: 'Tour Lead', formats: ['csv'] },
    ],
  },
  {
    group: 'Rosters',
    reports: [{ id: 'flight-roster', title: 'Flight Roster', formats: ['csv'] }],
  },
  {
    group: 'Call Center',
    reports: [
      { id: 'call-center-follow-up', title: 'Call Center Follow-up', formats: ['csv'] },
    ],
  },
];

export const ALL_REPORT_IDS = REPORT_GROUPS.flatMap((entry) =>
  entry.reports.map((report) => report.id)
);

export function findReportDefinition(reportId) {
  for (const entry of REPORT_GROUPS) {
    const match = entry.reports.find((report) => report.id === reportId);
    if (match) {
      return { ...match, group: entry.group };
    }
  }
  return null;
}