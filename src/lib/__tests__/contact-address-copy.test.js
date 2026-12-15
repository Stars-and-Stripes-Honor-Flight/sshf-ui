/** @jest-environment node */

import {
  CONTACT_COPY_ACTIONS,
  formatOverwriteMessage,
  planContactAddressCopy,
} from '@/lib/contact-address-copy';

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    Object.values(obj).forEach((value) => deepFreeze(value));
  }
  return obj;
}

describe('contact-address-copy helper (#351)', () => {
  test('exposes the three expected copy action keys', () => {
    expect(CONTACT_COPY_ACTIONS).toEqual({
      VETERAN_TO_EMERGENCY: 'veteranToEmergency',
      VETERAN_TO_ALTERNATE: 'veteranToAlternate',
      EMERGENCY_TO_ALTERNATE: 'emergencyToAlternate',
    });
  });

  test('V1 maps veteran address and day/mobile phones to emergency contact without email, county, or phone_eve', () => {
    const formValues = {
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        county: 'Dane',
        phone_day: '555-555-0100',
        phone_mbl: '555-555-0101',
        phone_eve: '555-555-0102',
        email: 'vet@example.com',
      },
      emerg_contact: {
        name: 'Pat Sample',
        relation: 'Spouse',
        address: {
          street: '',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: '',
        },
      },
    };

    const plan = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY, formValues);

    expect(plan.hasSourceValues).toBe(true);
    expect(plan.nothingToCopy).toBe(false);
    expect(plan.overwrites).toEqual([]);
    expect(plan.updates).toEqual([
      {
        source: 'address.street',
        target: 'emerg_contact.address.street',
        label: 'Street Address',
        value: '123 Main St',
        willOverwrite: false,
      },
      {
        source: 'address.city',
        target: 'emerg_contact.address.city',
        label: 'City',
        value: 'Anytown',
        willOverwrite: false,
      },
      {
        source: 'address.state',
        target: 'emerg_contact.address.state',
        label: 'State',
        value: 'WI',
        willOverwrite: false,
      },
      {
        source: 'address.zip',
        target: 'emerg_contact.address.zip',
        label: 'ZIP Code',
        value: '53703',
        willOverwrite: false,
      },
      {
        source: 'address.phone_day',
        target: 'emerg_contact.address.phone',
        label: 'Day Phone',
        value: '555-555-0100',
        willOverwrite: false,
      },
      {
        source: 'address.phone_mbl',
        target: 'emerg_contact.address.phone_mbl',
        label: 'Mobile Phone',
        value: '555-555-0101',
        willOverwrite: false,
      },
    ]);

    const targets = plan.updates.map((u) => u.target);
    expect(targets).not.toContain('emerg_contact.name');
    expect(targets).not.toContain('emerg_contact.relation');
    expect(targets).not.toContain('emerg_contact.address.county');
    expect(targets).not.toContain('emerg_contact.address.phone_eve');
    expect(targets).not.toContain('emerg_contact.address.email');
  });

  test('V2 maps veteran address and day/mobile phones to alternate contact without email, county, or phone_eve', () => {
    const formValues = {
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        county: 'Dane',
        phone_day: '555-555-0100',
        phone_mbl: '555-555-0101',
        phone_eve: '555-555-0102',
        email: 'vet@example.com',
      },
      alt_contact: {
        name: 'Alex Sample',
        relation: 'Sibling',
        address: {
          street: '',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: '',
        },
      },
    };

    const plan = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_ALTERNATE, formValues);

    expect(plan.hasSourceValues).toBe(true);
    expect(plan.nothingToCopy).toBe(false);
    expect(plan.overwrites).toEqual([]);
    expect(plan.updates).toEqual([
      {
        source: 'address.street',
        target: 'alt_contact.address.street',
        label: 'Street Address',
        value: '123 Main St',
        willOverwrite: false,
      },
      {
        source: 'address.city',
        target: 'alt_contact.address.city',
        label: 'City',
        value: 'Anytown',
        willOverwrite: false,
      },
      {
        source: 'address.state',
        target: 'alt_contact.address.state',
        label: 'State',
        value: 'WI',
        willOverwrite: false,
      },
      {
        source: 'address.zip',
        target: 'alt_contact.address.zip',
        label: 'ZIP Code',
        value: '53703',
        willOverwrite: false,
      },
      {
        source: 'address.phone_day',
        target: 'alt_contact.address.phone',
        label: 'Day Phone',
        value: '555-555-0100',
        willOverwrite: false,
      },
      {
        source: 'address.phone_mbl',
        target: 'alt_contact.address.phone_mbl',
        label: 'Mobile Phone',
        value: '555-555-0101',
        willOverwrite: false,
      },
    ]);

    const targets = plan.updates.map((u) => u.target);
    expect(targets).not.toContain('alt_contact.name');
    expect(targets).not.toContain('alt_contact.relation');
    expect(targets).not.toContain('alt_contact.address.county');
    expect(targets).not.toContain('alt_contact.address.phone_eve');
    expect(targets).not.toContain('alt_contact.address.email');
  });

  test('V3 maps emergency contact address, day/mobile phones, and email to alternate contact without name/relation/phone_eve', () => {
    const formValues = {
      emerg_contact: {
        name: 'Pat Sample',
        relation: 'Spouse',
        address: {
          street: '200 Oak Ave',
          city: 'Sampleville',
          state: 'WI',
          zip: '53704',
          county: 'Example',
          phone: '555-555-0110',
          phone_mbl: '555-555-0111',
          phone_eve: '555-555-0112',
          email: 'pat.sample@example.com',
        },
      },
      alt_contact: {
        name: 'Alex Sample',
        relation: 'Sibling',
        address: {
          street: '',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: '',
        },
      },
    };

    const plan = planContactAddressCopy(CONTACT_COPY_ACTIONS.EMERGENCY_TO_ALTERNATE, formValues);

    expect(plan.hasSourceValues).toBe(true);
    expect(plan.nothingToCopy).toBe(false);
    expect(plan.overwrites).toEqual([]);
    expect(plan.updates).toEqual([
      {
        source: 'emerg_contact.address.street',
        target: 'alt_contact.address.street',
        label: 'Street Address',
        value: '200 Oak Ave',
        willOverwrite: false,
      },
      {
        source: 'emerg_contact.address.city',
        target: 'alt_contact.address.city',
        label: 'City',
        value: 'Sampleville',
        willOverwrite: false,
      },
      {
        source: 'emerg_contact.address.state',
        target: 'alt_contact.address.state',
        label: 'State',
        value: 'WI',
        willOverwrite: false,
      },
      {
        source: 'emerg_contact.address.zip',
        target: 'alt_contact.address.zip',
        label: 'ZIP Code',
        value: '53704',
        willOverwrite: false,
      },
      {
        source: 'emerg_contact.address.phone',
        target: 'alt_contact.address.phone',
        label: 'Day Phone',
        value: '555-555-0110',
        willOverwrite: false,
      },
      {
        source: 'emerg_contact.address.phone_mbl',
        target: 'alt_contact.address.phone_mbl',
        label: 'Mobile Phone',
        value: '555-555-0111',
        willOverwrite: false,
      },
      {
        source: 'emerg_contact.address.email',
        target: 'alt_contact.address.email',
        label: 'Email',
        value: 'pat.sample@example.com',
        willOverwrite: false,
      },
    ]);

    const targets = plan.updates.map((u) => u.target);
    expect(targets).not.toContain('alt_contact.name');
    expect(targets).not.toContain('alt_contact.relation');
    expect(targets).not.toContain('alt_contact.address.county');
    expect(targets).not.toContain('alt_contact.address.phone_eve');
  });

  test('skips empty and whitespace-only source fields so existing targets are never cleared', () => {
    const formValues = {
      address: {
        street: '123 Main St',
        city: '   ',
        state: '',
        zip: undefined,
        phone_day: null,
        phone_mbl: '',
      },
      emerg_contact: {
        address: {
          street: '',
          city: 'Existing City',
          state: 'WI',
          zip: '53703',
          phone: '555-555-0199',
          phone_mbl: '555-555-0188',
        },
      },
    };

    const plan = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY, formValues);

    expect(plan.hasSourceValues).toBe(true);
    expect(plan.nothingToCopy).toBe(false);
    expect(plan.overwrites).toEqual([]);
    expect(plan.updates).toEqual([
      {
        source: 'address.street',
        target: 'emerg_contact.address.street',
        label: 'Street Address',
        value: '123 Main St',
        willOverwrite: false,
      },
    ]);
  });

  test('identifies only target fields that would be overwritten with a different non-empty value', () => {
    const formValues = {
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        phone_day: '555-555-0100',
        phone_mbl: '',
      },
      emerg_contact: {
        address: {
          street: '999 Old Rd', // different -> overwrite
          city: 'Oldtown', // different -> overwrite
          state: 'WI', // identical -> omitted from updates & overwrites
          zip: '', // empty target -> update only, not overwrite
          phone: '555-555-0100', // identical -> omitted
          phone_mbl: '555-555-0155', // empty source -> skipped
        },
      },
    };

    const plan = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY, formValues);

    expect(plan.overwrites).toEqual([
      {
        source: 'address.street',
        target: 'emerg_contact.address.street',
        label: 'Street Address',
        value: '123 Main St',
        willOverwrite: true,
      },
      {
        source: 'address.city',
        target: 'emerg_contact.address.city',
        label: 'City',
        value: 'Anytown',
        willOverwrite: true,
      },
    ]);

    expect(plan.updates).toEqual([
      ...plan.overwrites,
      {
        source: 'address.zip',
        target: 'emerg_contact.address.zip',
        label: 'ZIP Code',
        value: '53703',
        willOverwrite: false,
      },
    ]);

    expect(formatOverwriteMessage(plan.overwrites)).toBe('This will replace: Street Address, City.');
  });

  test('returns empty updates and overwrites when all non-empty source fields already equal target values', () => {
    const formValues = {
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        phone_day: '555-555-0100',
        phone_mbl: '',
      },
      emerg_contact: {
        address: {
          street: '123 Main St',
          city: 'Anytown',
          state: 'WI',
          zip: '53703',
          phone: '555-555-0100',
          phone_mbl: '555-555-0199',
        },
      },
    };

    const plan = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY, formValues);

    expect(plan.hasSourceValues).toBe(true);
    expect(plan.nothingToCopy).toBe(false);
    expect(plan.updates).toEqual([]);
    expect(plan.overwrites).toEqual([]);
    expect(formatOverwriteMessage(plan.overwrites)).toBe('');
  });

  test('reports nothingToCopy when every mapped source field is empty, even if unmapped fields are set', () => {
    const formValues = {
      address: {
        street: '',
        city: ' ',
        state: '',
        zip: '',
        county: 'Dane',
        phone_day: '',
        phone_mbl: '',
        phone_eve: '555-555-0102',
        email: 'vet@example.com',
      },
      emerg_contact: {
        name: 'Pat Sample',
        relation: 'Spouse',
        address: {
          street: '',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: '',
        },
      },
    };

    const v1 = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY, formValues);
    const v2 = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_ALTERNATE, formValues);
    const v3 = planContactAddressCopy(CONTACT_COPY_ACTIONS.EMERGENCY_TO_ALTERNATE, formValues);

    expect(v1).toEqual({
      hasSourceValues: false,
      nothingToCopy: true,
      updates: [],
      overwrites: [],
    });
    expect(v2).toEqual({
      hasSourceValues: false,
      nothingToCopy: true,
      updates: [],
      overwrites: [],
    });
    expect(v3).toEqual({
      hasSourceValues: false,
      nothingToCopy: true,
      updates: [],
      overwrites: [],
    });
  });

  test('does not mutate its input formValues object', () => {
    const formValues = {
      address: {
        street: '123 Main St',
        city: 'Anytown',
        state: 'WI',
        zip: '53703',
        phone_day: '555-555-0100',
        phone_mbl: '555-555-0101',
      },
      emerg_contact: {
        address: {
          street: '999 Old Rd',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: 'pat@example.com',
        },
      },
      alt_contact: {
        address: {
          street: '',
          city: '',
          state: '',
          zip: '',
          phone: '',
          phone_mbl: '',
          email: '',
        },
      },
    };

    const snapshot = JSON.parse(JSON.stringify(formValues));
    deepFreeze(formValues);

    const plan1 = planContactAddressCopy(CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY, formValues);
    const plan3 = planContactAddressCopy(CONTACT_COPY_ACTIONS.EMERGENCY_TO_ALTERNATE, formValues);

    expect(formValues).toEqual(snapshot);
    expect(plan1.updates.length).toBeGreaterThan(0);
    expect(plan3.updates.length).toBeGreaterThan(0);
  });
});
