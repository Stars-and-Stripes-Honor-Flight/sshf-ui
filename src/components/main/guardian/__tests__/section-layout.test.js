import React from 'react';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { field } from '@/components/main/shared/__tests__/grid-size';
import { EssentialInfoSection } from '../essential-info-section';

describe('Guardian essential section layout (#338)', () => {
  function renderSection() {
    function Harness() {
      const { control } = useForm({
        defaultValues: {
          name: { first: 'Jordan', last: 'Example' },
          birth_date: '1980-02-02',
          gender: 'M',
          medical: { level: '' },
          call: { how_heard_about: 'Unknown' },
          flight: {
            status: 'Active',
            training_see_doc: false,
            mediaWaiver: false,
            training_complete: false,
          },
        },
      });
      return (
        <EssentialInfoSection
          control={control}
          errors={{}}
          guardian={{ call: { history: [] }, flight: { history: [] } }}
          onOpenHistory={() => {}}
          flightOptions={[{ value: 'flight-sample', label: 'Spring 2027', disabled: false }]}
        />
      );
    }
    return render(<Harness />);
  }

  test('labels the training checkbox Training See Medical', () => {
    renderSection();
    expect(screen.getByRole('checkbox', { name: 'Training See Medical' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Training Complete' })).toBeInTheDocument();
  });

  test('does not render See Doc, Media Waiver, or the legacy medical waiver labels', () => {
    renderSection();
    expect(screen.queryByText(/Medical Release Signed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/See Doc/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Media Waiver/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Medical Waiver Received/i)).not.toBeInTheDocument();
  });

  test('lays out Medical, Call, and Flight cards as structured fields, a well, then notes', () => {
    const { container } = renderSection();

    const food = field(container, 'medical.food_restriction');
    const medicalWell = screen.getByTestId('medical-toggle-well');
    const limitations = field(container, 'medical.limitations');
    expect(food.compareDocumentPosition(medicalWell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(medicalWell.compareDocumentPosition(limitations) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(medicalWell).toHaveStyle({ backgroundColor: '#f9fafb' });

    const assigned = field(container, 'call.assigned_to');
    const callWell = screen.getByTestId('call-toggle-well');
    const callNotes = field(container, 'call.notes');
    expect(assigned.compareDocumentPosition(callWell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(callWell.compareDocumentPosition(callNotes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const status = field(container, 'flight.status');
    const flightWell = screen.getByTestId('flight-toggle-well');
    const trainingNotes = field(container, 'flight.training_notes');
    expect(status.compareDocumentPosition(flightWell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(flightWell.compareDocumentPosition(trainingNotes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('uses flat outlined cards instead of nested elevation', () => {
    const { container } = renderSection();
    const cards = container.querySelectorAll('.MuiCard-root');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card).toHaveClass('MuiPaper-outlined');
      expect(card.className).not.toMatch(/MuiPaper-elevation/);
    }
  });
});
