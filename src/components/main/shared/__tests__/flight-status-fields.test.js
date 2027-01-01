import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';

import '@testing-library/jest-dom';

import { renderWithTheme } from '@/test/theme-render';

import {
  AssignedFlightSelect,
  FlightBusSelect,
  FlightSeatField,
  FlightStatusNoteField,
  FlightStatusSelect,
} from '../flight-status-fields';

const flightOptions = [
  { value: 'SSHF-May', label: 'May 2026', disabled: false },
  { value: 'SSHF-Old', label: 'April 2024', disabled: true },
];

function Fields({ includeCopied = false, busLabel = 'Assigned Bus', emptyBusValue = '', seatLabel = 'Assigned Seat', maxLength = 10, resizeNote = false }) {
  const { control } = useForm({
    defaultValues: {
      flight: { status: 'Active', id: '', bus: emptyBusValue, seat: '', status_note: '' },
    },
  });

  return (
    <>
      <FlightStatusSelect control={control} includeCopied={includeCopied} />
      <AssignedFlightSelect control={control} disabled={false} flightOptions={flightOptions} />
      <FlightBusSelect control={control} disabled={false} label={busLabel} emptyValue={emptyBusValue} />
      <FlightSeatField control={control} disabled={false} label={seatLabel} maxLength={maxLength} />
      <FlightStatusNoteField control={control} disabled={false} resize={resizeNote} />
    </>
  );
}

describe('flight status fields', () => {
  test('uses the veteran status list, seat label, and bus label', async () => {
    const user = userEvent.setup();
    renderWithTheme(<Fields />);

    expect(screen.getByText('Assigned Seat')).toBeInTheDocument();
    expect(screen.getByText('Assigned Bus')).toBeInTheDocument();
    expect(screen.getByText('Assigned Flight')).toBeInTheDocument();
    expect(screen.getByText('Status Note')).toBeInTheDocument();

    await user.click(screen.getAllByRole('combobox')[0]);
    expect(screen.getByRole('option', { name: 'Future-PostRestriction' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Copied' })).not.toBeInTheDocument();
  });

  test('adds Copied and the guardian seat and bus labels', async () => {
    const user = userEvent.setup();
    renderWithTheme(
      <Fields
        includeCopied
        busLabel="Bus Assignment"
        emptyBusValue="None"
        seatLabel="Seat Assignment"
        maxLength={undefined}
        resizeNote
      />
    );

    expect(screen.getByText('Seat Assignment')).toBeInTheDocument();
    expect(screen.getByText('Bus Assignment')).toBeInTheDocument();

    await user.click(screen.getAllByRole('combobox')[0]);
    expect(screen.getByRole('option', { name: 'Copied' })).toBeInTheDocument();
  });

  test('marks a completed flight in the assigned flight list', async () => {
    const user = userEvent.setup();
    renderWithTheme(<Fields />);

    await user.click(screen.getAllByRole('combobox')[1]);
    expect(screen.getByRole('option', { name: 'May 2026' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'April 2024 (Completed)' })).toBeInTheDocument();
  });

  test('associates each flight status label with its control (#324)', async () => {
    const user = userEvent.setup();
    renderWithTheme(<Fields />);

    expect(screen.getByRole('combobox', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Assigned Flight' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Assigned Bus' })).toBeInTheDocument();
    expect(screen.getByLabelText('Assigned Seat')).toHaveAttribute('name', 'flight.seat');
    expect(screen.getByLabelText('Status Note')).toHaveAttribute('name', 'flight.status_note');

    await user.click(screen.getByText('Assigned Seat'));
    expect(screen.getByLabelText('Assigned Seat')).toHaveFocus();
  });

  test('treats a null Assigned Flight as an empty controlled value', () => {
    const messages = [];
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation((...args) => {
      messages.push(args.map(String).join(' '));
    });
    const errorSpy = jest.spyOn(console, 'error').mockImplementation((...args) => {
      messages.push(args.map(String).join(' '));
    });

    function NullFlight() {
      const { control } = useForm({
        defaultValues: {
          flight: { status: 'Active', id: null, bus: '', seat: '', status_note: '' },
        },
      });
      return <AssignedFlightSelect control={control} disabled={false} flightOptions={flightOptions} />;
    }

    renderWithTheme(<NullFlight />);

    expect(document.querySelector('input[name="flight.id"]')).toHaveValue('');
    expect(messages.join('\n')).not.toMatch(/out-of-range value `null`/);
    expect(messages.join('\n')).not.toMatch(/value` prop on `%s` should not be null/);
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
