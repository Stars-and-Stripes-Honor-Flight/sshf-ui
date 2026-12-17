/**
 * Fake catalog, result rows, and the four seeded saved searches from the
 * approved sshf-ui #308 plan. Field names, operators, and option labels match
 * the deployed search catalog. No real people.
 */

export const FIXTURE_CATALOG_VERSION = 'fixture-catalog-version';

const TEXT_OPERATORS = ['equals', 'starts_with', 'contains', 'wildcard', 'is_empty', 'is_not_empty'];
const ENUM_OPERATORS = ['is', 'is_not', 'is_empty', 'is_not_empty'];
const RANGE_OPERATORS = ['equals', 'before', 'after', 'between', 'is_empty', 'is_not_empty'];
const BOOLEAN_OPERATORS = ['is', 'is_not', 'is_empty', 'is_not_empty'];

const VETERAN_STATUSES = [
  'Active',
  'Flown',
  'Deceased',
  'Removed',
  'Future-Spring',
  'Future-Fall',
  'Future-PostRestriction',
];

const GUARDIAN_STATUSES = [...VETERAN_STATUSES, 'Copied'];

const VET_TYPES = ['WWII', 'Korea', 'Vietnam', 'Cold War', 'Gulf War', 'Afghanistan', 'Iraq', 'Other'];

const TRAINING_TYPES = ['None', 'Main', 'Previous', 'Phone', 'Web', 'Make-up'];

const BUS_OPTIONS = [
  ['None', 'None'],
  ['Alpha1', 'Alpha Red'],
  ['Alpha2', 'Alpha White'],
  ['Alpha3', 'Alpha Blue'],
  ['Alpha4', 'Alpha Green'],
  ['Alpha5', 'Alpha Gold'],
  ['Bravo1', 'Bravo Red'],
  ['Bravo2', 'Bravo White'],
  ['Bravo3', 'Bravo Blue'],
  ['Bravo4', 'Bravo Green'],
  ['Bravo5', 'Bravo Gold'],
].map(([value, label]) => ({ value, label }));

function options(values) {
  return values.map((value) => ({ value, label: value }));
}

function field(entry) {
  return {
    optionsByRecordType: null,
    ...entry,
  };
}

const CATALOG = {
  version: FIXTURE_CATALOG_VERSION,
  operatorsByType: {
    text: TEXT_OPERATORS,
    number: RANGE_OPERATORS,
    date: RANGE_OPERATORS,
    enum: ENUM_OPERATORS,
    boolean: BOOLEAN_OPERATORS,
  },
  fields: [
    field({
      field: 'address.city',
      label: 'City',
      group: 'Address',
      type: 'text',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...TEXT_OPERATORS],
    }),
    field({
      field: 'address.phone_day',
      label: 'Phone day',
      group: 'Address',
      type: 'text',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...TEXT_OPERATORS],
    }),
    field({
      field: 'apparel.jacket_size',
      label: 'Jacket size',
      group: 'Apparel',
      type: 'enum',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...ENUM_OPERATORS],
      options: options(['S', 'M', 'L', 'XL', '2XL']),
    }),
    field({
      field: 'app_date',
      label: 'Application date',
      group: 'Application',
      type: 'date',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...RANGE_OPERATORS],
    }),
    field({
      field: 'flight.booksOrdered',
      label: 'Books ordered',
      group: 'Flight',
      type: 'number',
      recordTypes: ['Guardian'],
      operators: [...RANGE_OPERATORS],
    }),
    field({
      field: 'flight.bus',
      label: 'Bus',
      group: 'Flight',
      type: 'enum',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...ENUM_OPERATORS],
      options: BUS_OPTIONS.map((option) => ({ ...option })),
      optionsByRecordType: null,
    }),
    field({
      field: 'flight.id',
      label: 'Flight ID',
      group: 'Flight',
      type: 'text',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...TEXT_OPERATORS],
      caseSensitive: true,
    }),
    field({
      field: 'flight.status',
      label: 'Status',
      group: 'Flight',
      type: 'enum',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...ENUM_OPERATORS],
      options: options(GUARDIAN_STATUSES),
      optionsByRecordType: {
        Veteran: options(VETERAN_STATUSES),
        Guardian: options(GUARDIAN_STATUSES),
      },
    }),
    field({
      field: 'flight.training',
      label: 'Training',
      group: 'Flight',
      type: 'enum',
      recordTypes: ['Guardian'],
      operators: [...ENUM_OPERATORS],
      options: options(TRAINING_TYPES),
    }),
    field({
      field: 'flight.waiver',
      label: 'Waiver',
      group: 'Flight',
      type: 'boolean',
      recordTypes: ['Veteran', 'Guardian'],
      operators: [...BOOLEAN_OPERATORS],
    }),
    field({
      field: 'guardian.id',
      label: 'Paired guardian/veteran ID',
      group: 'Guardian',
      type: 'text',
      recordTypes: ['Veteran'],
      operators: [...TEXT_OPERATORS],
    }),
    field({
      field: 'vet_type',
      label: 'Veteran type',
      group: 'Veteran',
      type: 'enum',
      recordTypes: ['Veteran'],
      operators: [...ENUM_OPERATORS],
      options: options(VET_TYPES),
    }),
    field({
      field: 'veteran.pairings.id',
      label: 'Paired veteran ID',
      group: 'Veteran',
      type: 'text',
      recordTypes: ['Guardian'],
      operators: [...TEXT_OPERATORS],
    }),
  ],
};

export function catalogFixture(overrides = {}) {
  // JSON clone: Jest's jsdom global does not provide structuredClone.
  return {
    ...JSON.parse(JSON.stringify(CATALOG)),
    ...overrides,
  };
}

export function catalogField(name, catalog = CATALOG) {
  const match = catalog.fields.find((entry) => entry.field === name);
  if (!match) {
    throw new Error(`Fixture catalog has no field ${name}`);
  }
  return match;
}

const RESULT_ROWS = [
  {
    id: 'vet-100',
    type: 'Veteran',
    name: 'Alex Example',
    nickname: 'Al',
    phone: '414-555-0100',
    city: 'Sample City',
    appdate: '2024-03-01',
    flight: 'Nov-2026',
    status: 'Active',
    bus: 'Alpha Green',
    pairing: 'Blair Example',
    pairingId: 'gdn-200',
  },
  {
    id: 'gdn-200',
    type: 'Guardian',
    name: 'Blair Example',
    nickname: '',
    phone: '414-555-0199',
    city: 'Sample City',
    appdate: '2024-04-02',
    flight: 'Nov-2026',
    status: 'Active',
    bus: 'Bravo Gold',
    pairing: 'Alex Example',
    pairingId: 'vet-100',
  },
];

export function structuredResultsFixture(overrides = {}) {
  return {
    rows: RESULT_ROWS.map((row) => ({ ...row })),
    bookmark: null,
    selector: { type: { $in: ['Veteran', 'Guardian'] } },
    catalogVersion: FIXTURE_CATALOG_VERSION,
    ...overrides,
  };
}

export function interpretResultFixture(overrides = {}) {
  return {
    structured: {
      types: ['Veteran'],
      text: '',
      conditions: [
        { field: 'address.city', op: 'equals', value: 'Sample City' },
        { field: 'flight.id', op: 'equals', value: 'F23' },
        { field: 'apparel.jacket_size', op: 'is_empty' },
      ],
    },
    explanation: 'Veterans from Sample City on F23 whose jacket size is empty.',
    dropped: [],
    catalogVersion: FIXTURE_CATALOG_VERSION,
    ...overrides,
  };
}

/**
 * Exact request bodies from the approved plan. Stored seeds use these objects
 * as `query`, with text "", selector null, and catalogVersion null.
 */
export const SEEDED_SEARCHES = [
  {
    name: 'Active veterans without a flight',
    query: {
      types: ['Veteran'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'flight.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
  {
    name: 'Active WWII & Korea veterans without a flight',
    query: {
      types: ['Veteran'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'vet_type', op: 'is', value: ['WWII', 'Korea'] },
        { field: 'flight.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
  {
    name: 'Active veterans without a guardian',
    query: {
      types: ['Veteran'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'guardian.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
  {
    name: 'Active guardians not yet paired',
    query: {
      types: ['Guardian'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'veteran.pairings.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
];
