/**
 * Per-column edit descriptors shared by the desktop roster and the mobile edit
 * sheet. The sheet derives its field list from getColumnConfig(view) plus this
 * map, so a column that becomes editable on desktop shows up on mobile too.
 *
 * Each column id maps to { Veteran?, Guardian? } descriptors:
 *   kind:      'text' | 'multiline' | 'phone' | 'bus' | 'select' | 'checkbox' | 'readonly'
 *   label:     visible label in the sheet (also the accessible name)
 *   read:      (person) => current value
 *   toPayload: (value) => onUpdate payload (same shape the desktop handlers send)
 *   cascadeToGuardian: veteran edits are also written to the paired guardian
 *   context:   (person) => read-only helper text under the control
 * A column with no descriptor for a role is display-only for that role.
 */
import {
  APPAREL_JACKET_SIZE_VALUES,
  APPAREL_SHIRT_SIZE_VALUES,
  normalizeApparelSizeValue,
} from '@/constants/apparel-size-options';
import { formatBusDisplay } from '@/lib/bus-display';
import { formatPhoneNumber } from '@/lib/format-phone-number';

import { getColumnConfig } from './column-configs';
import { formatRosterBirthDate } from './roster-format';
import { getAssignedTo } from './roster-helpers';

const text = (label, read, toPayload, extra = {}) => ({ kind: 'text', label, read, toPayload, ...extra });
const multiline = (label, read, toPayload) => ({ kind: 'multiline', label, read, toPayload });
const checkbox = (label, read, toPayload, extra = {}) => ({
  kind: 'checkbox',
  label,
  read: (p) => Boolean(read(p)),
  toPayload,
  ...extra,
});
const dash = (v) => (v == null || v === '' ? '—' : String(v));
const readonly = (label, read, format = dash) => ({ kind: 'readonly', label, read, format });

const seat = text('Seat', (p) => p.seat ?? '', (v) => ({ flight: { seat: v } }));
const bus = {
  kind: 'bus',
  label: 'Bus',
  read: (p) => (p.bus && p.bus !== 'None' ? p.bus : 'None'),
  toPayload: (v) => ({ flight: { bus: v } }),
};
const shirt = {
  kind: 'select',
  label: 'Shirt size',
  options: APPAREL_SHIRT_SIZE_VALUES,
  read: (p) => normalizeApparelSizeValue(p.apparel_shirt_size),
  toPayload: (v) => ({ apparel_shirt_size: normalizeApparelSizeValue(v) }),
};
const jacket = {
  kind: 'select',
  label: 'Jacket size',
  options: APPAREL_JACKET_SIZE_VALUES,
  read: (p) => normalizeApparelSizeValue(p.apparel_jacket_size),
  toPayload: (v) => ({ apparel_jacket_size: normalizeApparelSizeValue(v) }),
};
const apparelNotes = multiline('Apparel notes', (p) => p.apparel_notes ?? '', (v) => ({ apparel_notes: v }));
const middle = text('Middle name', (p) => p.name_middle ?? '', (v) => ({ name: { middle: v } }));
const mobile = {
  kind: 'phone',
  label: 'Mobile phone',
  read: (p) => formatPhoneNumber(p.phone_mbl ?? ''),
  toPayload: (v) => ({ address: { phone_mbl: formatPhoneNumber(v) } }),
};
const mailReceived = checkbox('Mail call received', (p) => p.mail_call_received, (v) => ({ mail_call_received: v }));
const mailAdopt = checkbox('Mail call adoption', (p) => p.mail_call_adopt, (v) => ({ mail_call_adopt: v }));
const readBus = (p) => (p.bus && p.bus !== 'None' ? p.bus : 'None');
const formatBusReadonly = (v) => (v === 'None' ? 'None' : formatBusDisplay(v));

export const ROSTER_EDIT_FIELDS = {
  seat: { Veteran: seat, Guardian: seat },
  bus: {
    Veteran: { ...bus, cascadeToGuardian: true },
    Guardian: readonly('Bus', readBus, formatBusReadonly),
  },
  assigned_to: {
    Veteran: text('Assigned to', (p) => getAssignedTo(p) ?? '', (v) => ({ call: { assigned_to: v } }), {
      cascadeToGuardian: true,
      placeholder: 'Assign to call',
    }),
  },
  shirt_size: { Veteran: shirt, Guardian: shirt },
  jacket_size: { Veteran: jacket, Guardian: jacket },
  notes: { Veteran: apparelNotes, Guardian: apparelNotes },
  name_middle: { Veteran: middle, Guardian: middle },
  phone_mbl: { Veteran: mobile, Guardian: mobile },
  training: {
    Veteran: mailReceived,
    Guardian: checkbox('Training complete', (p) => p.training_complete, (v) => ({ flight: { training_complete: v } }), {
      context: (p) => ((p.training || '').trim() ? `Training type: ${p.training.trim()}` : undefined),
    }),
  },
  training_notes: {
    Veteran: mailAdopt,
    Guardian: multiline('Training notes', (p) => p.flight_training_notes ?? '', (v) => ({ flight: { training_notes: v } })),
  },
  flight_waiver: { Guardian: checkbox('Waiver', (p) => p.flight_waiver, (v) => ({ flight_waiver: v })) },
  flight_training_see_doc: {
    Guardian: checkbox('See medical', (p) => p.flight_training_see_doc, (v) => ({ flight_training_see_doc: v })),
  },
  mail_call_received: { Veteran: mailReceived },
  mail_call_adopt: { Veteran: mailAdopt },
  mail_call_notes: {
    Veteran: multiline('Mail call notes', (p) => p.mail_call_notes ?? '', (v) => ({ mail_call_notes: v })),
  },
};

const phoneFmt = (v) => (v ? formatPhoneNumber(v) : '—');
const yesNo = (v) => (v ? 'Yes' : 'No');
const both = (d) => ({ Veteran: d, Guardian: d });

/** Read-only facts shown in the sheet only where they help the task in that view. */
export const ROSTER_SHEET_CONTEXT = {
  phone: both(readonly('Phone', (p) => p.phone_mbl, phoneFmt)),
  confirmed: both(readonly('Confirmed', (p) => p.confirmed, yesNo)),
  birth_date: both(readonly('DOB', (p) => p.birth_date, formatRosterBirthDate)),
  medical_level: {
    Veteran: readonly('Med notes', (p) => p.medical_review),
    Guardian: readonly('Med experience', (p) => p.med_exprnc),
  },
  medical_form: both(readonly('Medical form', (p) => p.medical_form, (v) => (v ? 'Complete' : 'Not complete'))),
  limitations: {
    Veteran: readonly('Limitations / No-Fly', (p) => [p.med_limits, p.nofly ? 'No Fly' : null].filter(Boolean).join(' · ')),
    Guardian: readonly('No-Fly', (p) => p.nofly, yesNo),
  },
};

function sharedEditableLabel(edit, role) {
  const veteran = edit?.Veteran;
  const guardian = edit?.Guardian;
  return Boolean(veteran && guardian && veteran.label === guardian.label);
}

/**
 * The sheet's sections for a view: one per person, fields in the view's desktop
 * column order. Guardians focus (Training) hides the veteran section when a
 * guardian exists, matching the grid.
 */
export function getSheetSections(pair, preset, guardiansFocus = false, veteransFocus = false) {
  const columns = getColumnConfig(preset, guardiansFocus);
  const veteran = pair.people.find((p) => p.type === 'Veteran');
  const guardian = pair.people.find((p) => p.type === 'Guardian');
  const showVeteran = Boolean(veteran) && (!guardiansFocus || !guardian);
  const showGuardian = Boolean(guardian) && !(veteransFocus && veteran);
  const sections = [];
  for (const [role, person, show] of [
    ['Veteran', veteran, showVeteran],
    ['Guardian', guardian, showGuardian],
  ]) {
    if (!show || !person) continue;
    const fields = [];
    for (const column of columns) {
      const edit = ROSTER_EDIT_FIELDS[column.id];
      const d = edit?.[role] || ROSTER_SHEET_CONTEXT[column.id]?.[role];
      if (!d) continue;
      const label =
        sharedEditableLabel(edit, role) && d.kind !== 'readonly' ? `${role} ${d.label}` : d.label;
      fields.push({ ...d, label, key: `${role}.${column.id}`, columnId: column.id, role, personId: person.id });
    }
    if (fields.length > 0) sections.push({ role, person, fields });
  }
  return sections;
}

export function sheetHasEditableFields(pair, preset, guardiansFocus = false, veteransFocus = false) {
  return getSheetSections(pair, preset, guardiansFocus, veteransFocus).some((s) =>
    s.fields.some((f) => f.kind !== 'readonly')
  );
}