'use client';

import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import { Controller } from 'react-hook-form';

import { Option } from '@/components/core/option';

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
    <Controller
      control={control}
      name="flight.status"
      rules={{ required: 'Status is required' }}
      render={({ field }) => (
        <FormControl error={Boolean(error)} fullWidth>
          <InputLabel required>Status</InputLabel>
          <Select {...field} SelectDisplayProps={{ 'data-form-field-name': 'flight.status' }}>
            {statuses.map((status) => (
              <Option key={status} value={status}>
                {status}
              </Option>
            ))}
          </Select>
          {error ? <FormHelperText>{error.message}</FormHelperText> : null}
        </FormControl>
      )}
    />
  );
}

export function AssignedFlightSelect({ control, error, disabled = false, flightOptions = [] }) {
  return (
    <Controller
      control={control}
      name="flight.id"
      render={({ field }) => (
        <FormControl error={Boolean(error)} fullWidth disabled={disabled}>
          <InputLabel>Assigned Flight</InputLabel>
          <Select {...field} value={field.value || ''}>
            {flightOptions.map((option) => (
              <Option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                sx={option.disabled ? { opacity: 0.5, textDecoration: 'line-through' } : {}}
              >
                {option.disabled ? `${option.label} (Completed)` : option.label}
              </Option>
            ))}
          </Select>
          {error ? <FormHelperText>{error.message}</FormHelperText> : null}
        </FormControl>
      )}
    />
  );
}

export function FlightBusSelect({ control, error, disabled = false, label, emptyValue }) {
  return (
    <Controller
      control={control}
      name="flight.bus"
      render={({ field }) => (
        <FormControl error={Boolean(error)} fullWidth disabled={disabled}>
          <InputLabel>{label}</InputLabel>
          <Select {...field}>
            <Option value={emptyValue}>None</Option>
            {BUS_VALUES.map((bus) => (
              <Option key={bus} value={bus}>
                {bus}
              </Option>
            ))}
          </Select>
          {error ? <FormHelperText>{error.message}</FormHelperText> : null}
        </FormControl>
      )}
    />
  );
}

export function FlightSeatField({ control, error, disabled = false, label, maxLength }) {
  return (
    <Controller
      control={control}
      name="flight.seat"
      render={({ field }) => (
        <FormControl error={Boolean(error)} fullWidth disabled={disabled}>
          <InputLabel>{label}</InputLabel>
          <OutlinedInput {...field} inputProps={maxLength ? { maxLength } : undefined} />
          {error ? <FormHelperText>{error.message}</FormHelperText> : null}
        </FormControl>
      )}
    />
  );
}

export function FlightStatusNoteField({ control, error, disabled = false, resize = false }) {
  return (
    <Controller
      control={control}
      name="flight.status_note"
      render={({ field }) => (
        <FormControl error={Boolean(error)} fullWidth disabled={disabled}>
          <InputLabel>Status Note</InputLabel>
          <OutlinedInput
            {...field}
            multiline
            rows={3}
            sx={resize ? { '& textarea': { resize: 'vertical' } } : undefined}
          />
          {error ? <FormHelperText>{error.message}</FormHelperText> : null}
        </FormControl>
      )}
    />
  );
}
