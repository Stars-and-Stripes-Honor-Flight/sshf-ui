export const CONTACT_COPY_ACTIONS = {
  VETERAN_TO_EMERGENCY: 'veteranToEmergency',
  VETERAN_TO_ALTERNATE: 'veteranToAlternate',
  EMERGENCY_TO_ALTERNATE: 'emergencyToAlternate',
};

const VETERAN_SOURCE_FIELDS = [
  { source: 'address.street', field: 'street', label: 'Street Address' },
  { source: 'address.city', field: 'city', label: 'City' },
  { source: 'address.state', field: 'state', label: 'State' },
  { source: 'address.zip', field: 'zip', label: 'ZIP Code' },
  { source: 'address.phone_day', field: 'phone', label: 'Day Phone' },
  { source: 'address.phone_mbl', field: 'phone_mbl', label: 'Mobile Phone' },
];

const EMERGENCY_SOURCE_FIELDS = [
  { source: 'emerg_contact.address.street', field: 'street', label: 'Street Address' },
  { source: 'emerg_contact.address.city', field: 'city', label: 'City' },
  { source: 'emerg_contact.address.state', field: 'state', label: 'State' },
  { source: 'emerg_contact.address.zip', field: 'zip', label: 'ZIP Code' },
  { source: 'emerg_contact.address.phone', field: 'phone', label: 'Day Phone' },
  { source: 'emerg_contact.address.phone_mbl', field: 'phone_mbl', label: 'Mobile Phone' },
  { source: 'emerg_contact.address.email', field: 'email', label: 'Email' },
];

const ACTION_MAPPINGS = {
  [CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY]: VETERAN_SOURCE_FIELDS.map((item) => ({
    source: item.source,
    target: `emerg_contact.address.${item.field}`,
    label: item.label,
  })),
  [CONTACT_COPY_ACTIONS.VETERAN_TO_ALTERNATE]: VETERAN_SOURCE_FIELDS.map((item) => ({
    source: item.source,
    target: `alt_contact.address.${item.field}`,
    label: item.label,
  })),
  [CONTACT_COPY_ACTIONS.EMERGENCY_TO_ALTERNATE]: EMERGENCY_SOURCE_FIELDS.map((item) => ({
    source: item.source,
    target: `alt_contact.address.${item.field}`,
    label: item.label,
  })),
};

function getByPath(obj, path) {
  return path.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), obj);
}

function isNonEmptyValue(value) {
  return value != null && String(value).trim() !== '';
}

/**
 * Plans a client-side contact address copy without mutating form values.
 */
export function planContactAddressCopy(actionKey, formValues) {
  const mappings = ACTION_MAPPINGS[actionKey];
  if (!mappings) {
    throw new Error(`Unknown contact copy action: ${actionKey}`);
  }

  let hasSourceValues = false;
  const updates = [];
  const overwrites = [];

  for (const { source, target, label } of mappings) {
    const sourceValue = getByPath(formValues, source);
    if (!isNonEmptyValue(sourceValue)) {
      continue;
    }

    hasSourceValues = true;
    const targetValue = getByPath(formValues, target);
    if (sourceValue === targetValue) {
      continue;
    }

    const willOverwrite = isNonEmptyValue(targetValue);
    const entry = {
      source,
      target,
      label,
      value: sourceValue,
      willOverwrite,
    };

    updates.push(entry);
    if (willOverwrite) {
      overwrites.push(entry);
    }
  }

  return {
    hasSourceValues,
    nothingToCopy: !hasSourceValues,
    updates,
    overwrites,
  };
}

/**
 * Formats the overwrite confirmation summary for fields that will change.
 */
export function formatOverwriteMessage(overwrites) {
  if (!overwrites || overwrites.length === 0) {
    return '';
  }

  return `This will replace: ${overwrites.map((item) => item.label).join(', ')}.`;
}
