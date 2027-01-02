'use client';

import { useWatch } from 'react-hook-form';

import { FormSelectField } from '@/components/main/shared/form-select-field';
import { FormTextField } from '@/components/main/shared/form-text-field';

const VETERAN_STATUSES = [
  'Active',
  'Flown',
  'Deceased',
  'Removed',
  'Future-Spring',
  'Future-Fall',
  'Future-PostRestriction',
];

const BUS_VALUES = [
  'Alpha1',
  'Alpha2',
  'Alpha3',
  'Alpha4',
  'Alpha5',
  'Bravo1',
  'Bravo2',
  'Bravo3',
  'Bravo4',
  'Bravo5',
];

/**
 * Flight status and assignment fields shared by the veteran and guardian
 * edit forms. The guardian list adds Copied. Bus and seat labels, the empty
 * bus value, the seat length, and status-note resizing stay with the caller
 * so each form keeps its current labels and order.
 */
export function FlightStatusSelect({ control, error, includeCopied = false }) {
  const statuses = includeCopied ? [...VETERAN_STATUSES, 'Copied'] : VETERAN_STATUSES;

  return (
    <FormSelectField
      control={control}
      name="flight.status"
      label="Status"
      error={error}
      required
      options={statuses.map((status) => ({ value: status, label: status }))}
      gridProps={false}
    />
  );
}

export function AssignedFlightSelect({ control, error, disabled = false, flightOptions = [] }) {
  const assignedFlightId = useWatch({ control, name: 'flight.id' });

  return (
    <FormSelectField
      control={control}
      name="flight.id"
      label="Assigned Flight"
      error={error}
      disabled={disabled}
      value={assignedFlightId ?? ''}
      options={flightOptions.map((option) => ({
        value: option.value,
        label: option.disabled ? `${option.label} (Completed)` : option.label,
        disabled: option.disabled,
        sx: option.disabled ? { opacity: 0.5, textDecoration: 'line-through' } : undefined,
      }))}
      gridProps={false}
    />
  );
}

export function FlightBusSelect({ control, error, disabled = false, label, emptyValue }) {
  return (
    <FormSelectField
      control={control}
      name="flight.bus"
      label={label}
      error={error}
      disabled={disabled}
      options={[
        { value: emptyValue, label: 'None' },
        ...BUS_VALUES.map((bus) => ({ value: bus, label: bus })),
      ]}
      gridProps={false}
    />
  );
}

export function FlightSeatField({ control, error, disabled = false, label, maxLength }) {
  return (
    <FormTextField
      control={control}
      name="flight.seat"
      label={label}
      error={error}
      disabled={disabled}
      inputProps={maxLength ? { maxLength } : undefined}
      gridProps={false}
    />
  );
}

export function FlightStatusNoteField({ control, error, disabled = false, resize = false }) {
  return (
    <FormTextField
      control={control}
      name="flight.status_note"
      label="Status Note"
      error={error}
      disabled={disabled}
      multiline
      rows={3}
      sx={resize ? { '& textarea': { resize: 'vertical' } } : undefined}
      gridProps={false}
    />
  );
}
