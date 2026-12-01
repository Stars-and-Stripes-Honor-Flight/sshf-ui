/**
 * Fake flight-packet payload shaped like ReportResult (issue #170 / #306).
 * Column ids match sshf-api reports/flight_packet.js. Names are invented.
 * Do not put real people in this fixture.
 */
const rosterColumns = (stopLabels) => [
  { id: 'conflict', label: 'Conflict', type: 'string' },
  { id: 'branch', label: 'Branch', type: 'string' },
  { id: 'seat', label: 'Seat', type: 'string' },
  { id: 'medLevel', label: 'Med Level', type: 'string' },
  { id: 'veteranLast', label: 'Veteran Last', type: 'string' },
  { id: 'veteranFirst', label: 'Veteran First', type: 'string' },
  { id: 'guardianLast', label: 'Guardian Last', type: 'string' },
  { id: 'guardianFirst', label: 'Guardian First', type: 'string' },
  { id: 'tip', label: '$', type: 'string' },
  ...stopLabels.map((label, index) => ({ id: `stop_${index + 1}`, label, type: 'string' })),
  { id: 'warning', label: 'Warning', type: 'string' },
];

const cellColumns = [
  { id: 'seat', label: 'Seat', type: 'string' },
  { id: 'last', label: 'Guardian Last', type: 'string' },
  { id: 'first', label: 'Guardian First', type: 'string' },
  { id: 'cellPhone', label: 'Cell number', type: 'string' },
  { id: 'notes', label: 'Notes', type: 'string' },
];

function busMeta(overrides) {
  return {
    flightDate: '2026-05-01',
    flightName: 'May 2026',
    company: 'North Bus Co',
    busDriver: '',
    returnTime: '',
    ...overrides,
  };
}

export const flightPacketFixture = {
  report: { id: 'flight-packet', title: 'Flight Packet' },
  params: { flightId: 'flight-214' },
  warnings: ['Alex Example is paired on two buses'],
  sections: [
    {
      id: 'bravo1-roster',
      title: 'Roster',
      group: 'Bravo1',
      meta: busMeta({
        bus: 'Bravo1',
        busLabel: 'Bravo Red',
        color: 'Red',
        stops: ['911'],
        busCaptain: 'Casey Example',
      }),
      columns: rosterColumns(['911']),
      rows: [
        {
          kind: 'pair',
          conflict: '',
          branch: 'Army',
          seat: '1',
          medLevel: '1',
          veteranLast: 'Rivera',
          veteranFirst: 'Alex',
          guardianLast: 'Nguyen',
          guardianFirst: 'Blair',
          tip: '',
          stop_1: '',
          warning: '',
        },
        {
          kind: 'unpaired',
          conflict: '',
          branch: '',
          seat: '',
          medLevel: '',
          veteranLast: '',
          veteranFirst: '',
          guardianLast: 'Quinn',
          guardianFirst: 'Drew',
          tip: '',
          stop_1: '',
          warning: 'Rivera is on Alpha Green but paired guardian Quinn is on Bravo Red.',
        },
      ],
    },
    {
      id: 'bravo1-cell',
      title: 'Cell list',
      group: 'Bravo1',
      meta: busMeta({
        bus: 'Bravo1',
        busLabel: 'Bravo Red',
        color: 'Red',
        stops: ['911'],
        busCaptain: 'Casey Example',
      }),
      columns: cellColumns,
      rows: [
        {
          seat: '1',
          last: 'Nguyen',
          first: 'Blair',
          cellPhone: '555-0100',
          notes: '',
        },
      ],
    },
    {
      id: 'bravo1-crew',
      title: 'Crew',
      group: 'Bravo1',
      meta: busMeta({
        bus: 'Bravo1',
        busLabel: 'Bravo Red',
        color: 'Red',
        stops: ['911'],
        busCaptain: 'Casey Example',
      }),
      columns: [
        { id: 'position', label: 'Position', type: 'string' },
        { id: 'last', label: 'Last', type: 'string' },
        { id: 'first', label: 'First', type: 'string' },
      ],
      rows: [{ position: 'Medical Team', last: 'Example', first: 'Pat' }],
    },
    {
      id: 'alpha4-roster',
      title: 'Roster',
      group: 'Alpha4',
      meta: busMeta({
        bus: 'Alpha4',
        busLabel: 'Alpha Green',
        color: 'Green',
        stops: ['IAD', 'ANC'],
        busCaptain: 'Jordan Example',
      }),
      columns: rosterColumns(['IAD', 'ANC']),
      rows: [
        {
          kind: 'pair',
          conflict: '',
          branch: 'Navy',
          seat: '2',
          medLevel: '2',
          veteranLast: 'Stone',
          veteranFirst: 'Riley',
          guardianLast: 'Park',
          guardianFirst: 'Avery',
          tip: '',
          stop_1: '',
          stop_2: '',
          warning: '',
        },
      ],
    },
    {
      id: 'alpha4-cell',
      title: 'Cell list',
      group: 'Alpha4',
      meta: busMeta({
        bus: 'Alpha4',
        busLabel: 'Alpha Green',
        color: 'Green',
        stops: ['IAD', 'ANC'],
        busCaptain: 'Jordan Example',
      }),
      columns: cellColumns,
      rows: [
        {
          seat: '2',
          last: 'Park',
          first: 'Avery',
          cellPhone: '555-0101',
          notes: '',
        },
      ],
    },
  ],
};

export const reportCatalogFixture = {
  reports: [
    {
      id: 'flight-packet',
      title: 'Flight Packet',
      params: [{ name: 'flightId', type: 'string', required: true }],
    },
    {
      id: 'meal-needs',
      title: 'Meal Needs',
      params: [{ name: 'flightId', type: 'string', required: true }],
    },
    {
      id: 'future-tour',
      title: 'Future Tour',
      params: [{ name: 'tourId', type: 'string', required: true }],
    },
  ],
};
