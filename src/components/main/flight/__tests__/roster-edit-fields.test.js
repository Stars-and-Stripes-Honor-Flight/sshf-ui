/** @jest-environment node */

/**
 * Drift guard for the mobile roster sheet (#362).
 * Every desktop column is either editable in the sheet or explicitly read-only,
 * and each editable payload matches the desktop roster handlers.
 */
import { ACTIVITY_PRESETS, COLUMN_CONFIGS } from '@/components/main/flight/column-configs';

/** Column ids the sheet must not turn into inputs. */
const READ_ONLY_COLUMN_IDS = [
  'group',
  'crew',
  'med_lvl',
  'status',
  'readiness',
  'confirmed',
  'phone',
  'fm_number',
  'medical_level',
  'medical_form',
  'limitations',
  'birth_date',
];

/** Same objects the desktop grid passes to onUpdate for one changed value. */
const PAYLOADS = {
  seat: { flight: { seat: '9Z' } },
  bus: { flight: { bus: 'Alpha1' } },
  assigned_to: { call: { assigned_to: 'Sam Caller' } },
  shirt_size: { apparel_shirt_size: 'M' },
  jacket_size: { apparel_jacket_size: 'M' },
  notes: { apparel_notes: 'Blue jacket' },
  name_middle: { name: { middle: 'Lou' } },
  phone_mbl: { address: { phone_mbl: '555-010-0199' } },
  mail_call_received: { mail_call_received: false },
  mail_call_adopt: { mail_call_adopt: true },
  mail_call_notes: { mail_call_notes: 'Left at the desk' },
  flight_waiver: { flight_waiver: false },
  flight_training_see_doc: { flight_training_see_doc: true },
  training_complete: { flight: { training_complete: false } },
  training_notes: { flight: { training_notes: 'Finished the Oct 1 session' } },
};

async function loadSheetFields() {
  try {
    return await import('@/components/main/flight/roster-edit-fields');
  } catch {
    return null;
  }
}

describe('roster sheet field map (#362)', () => {
  test('lists every column as editable or read-only and matches desktop payloads', async () => {
    const mod = await loadSheetFields();
    const fields = mod?.ROSTER_EDIT_FIELDS;
    const readOnly = mod?.ROSTER_SHEET_CONTEXT;

    expect(fields).toEqual(expect.any(Object));
    if (!fields) {
      return;
    }

    const context = readOnly ?? {};
    const declaredReadOnly = mod?.READ_ONLY_COLUMN_IDS ?? READ_ONLY_COLUMN_IDS;

    for (const columns of Object.values(COLUMN_CONFIGS)) {
      for (const column of columns) {
        const editable = fields[column.id];
        const covered = Boolean(editable)
          || Boolean(context[column.id])
          || declaredReadOnly.includes(column.id)
          || READ_ONLY_COLUMN_IDS.includes(column.id);
        expect(covered).toBe(true);
      }
    }

    expect(fields.seat.Veteran.toPayload('9Z')).toEqual(PAYLOADS.seat);
    expect(fields.seat.Guardian.toPayload('9Z')).toEqual(PAYLOADS.seat);
    expect(fields.bus.Veteran.toPayload('Alpha1')).toEqual(PAYLOADS.bus);
    expect(fields.bus.Veteran.cascadeToGuardian).toBe(true);
    expect(fields.bus.Veteran.kind).toBe('bus');
    // Guardian bus matches the desktop read-only chip. Caller sync stays outside this map.
    expect(fields.bus.Guardian.kind).toBe('readonly');
    expect(fields.assigned_to.Veteran.toPayload('Sam Caller')).toEqual(PAYLOADS.assigned_to);
    expect(fields.assigned_to.Veteran.cascadeToGuardian).toBe(true);
    expect(fields.assigned_to.Guardian).toBeUndefined();
    expect(fields.shirt_size.Guardian.toPayload('M')).toEqual(PAYLOADS.shirt_size);
    expect(fields.jacket_size.Guardian.toPayload('M')).toEqual(PAYLOADS.jacket_size);
    expect(fields.notes.Veteran.toPayload('Blue jacket')).toEqual(PAYLOADS.notes);
    expect(fields.name_middle.Veteran.toPayload('Lou')).toEqual(PAYLOADS.name_middle);
    expect(fields.phone_mbl.Guardian.toPayload('5550100199')).toEqual(PAYLOADS.phone_mbl);
    expect(fields.training.Veteran.toPayload(false)).toEqual(PAYLOADS.mail_call_received);
    expect(fields.training.Guardian.toPayload(false)).toEqual(PAYLOADS.training_complete);
    expect(fields.training_notes.Veteran.toPayload(true)).toEqual(PAYLOADS.mail_call_adopt);
    expect(fields.training_notes.Guardian.toPayload('Finished the Oct 1 session')).toEqual(PAYLOADS.training_notes);
    expect(fields.flight_waiver.Guardian.toPayload(false)).toEqual(PAYLOADS.flight_waiver);
    expect(fields.flight_training_see_doc.Guardian.toPayload(true)).toEqual(PAYLOADS.flight_training_see_doc);
    expect(fields.mail_call_received.Veteran.toPayload(false)).toEqual(PAYLOADS.mail_call_received);
    expect(fields.mail_call_adopt.Veteran.toPayload(true)).toEqual(PAYLOADS.mail_call_adopt);
    expect(fields.mail_call_notes.Veteran.toPayload('Left at the desk')).toEqual(PAYLOADS.mail_call_notes);
    expect(fields.mail_call_notes.Guardian).toBeUndefined();
  });

  test('hides the veteran section in Training when Guardians focus is on', async () => {
    const mod = await loadSheetFields();
    const pair = {
      pairId: 'pair-1',
      people: [
        { id: 'vet-1', type: 'Veteran', name_first: 'Ada', name_last: 'Example' },
        { id: 'grd-1', type: 'Guardian', name_first: 'Gus', name_last: 'Example' },
      ],
    };
    const sections = mod.getSheetSections(pair, ACTIVITY_PRESETS.TRAINING, true);
    expect(sections.map((section) => section.role)).toEqual(['Guardian']);
    const both = mod.getSheetSections(pair, ACTIVITY_PRESETS.TRAINING, false);
    expect(both.map((section) => section.role)).toEqual(['Veteran', 'Guardian']);
  });

  test('uses the desktop wording for mail call and see medical labels', async () => {
    const mod = await loadSheetFields();
    const fields = mod.ROSTER_EDIT_FIELDS;
    expect(fields.training.Veteran.label).toBe('Mail call received');
    expect(fields.mail_call_received.Veteran.label).toBe('Mail call received');
    expect(fields.training_notes.Veteran.label).toBe('Mail call adoption');
    expect(fields.mail_call_adopt.Veteran.label).toBe('Mail call adoption');
    expect(fields.flight_training_see_doc.Guardian.label).toBe('See medical');
  });
});
