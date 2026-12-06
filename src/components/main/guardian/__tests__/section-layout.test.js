import React from 'react';
import { render, screen } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { field, generatedCssFor } from '@/components/main/shared/__tests__/grid-size';
import { EssentialInfoSection } from '../essential-info-section';

describe('Guardian essential section layout (#338)', () => {
  function renderSection(mode = 'light') {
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
    return render(
      <ThemeProvider theme={createTheme({ palette: { mode } })}>
        <Harness />
      </ThemeProvider>
    );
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

  test('uses dark-theme colors for checkbox wells', () => {
    renderSection('dark');
    const well = screen.getByTestId('medical-toggle-well');
    expect(getComputedStyle(well).backgroundColor).not.toBe('rgb(249, 250, 251)');
  });

  test('wraps physical-capability checkbox rows', () => {
    renderSection();
    const row = screen.getByText('Can Push Wheelchair').closest('.MuiStack-root');
    expect(row).toHaveStyle({ flexWrap: 'wrap' });
  });

  test('uses responsive checkbox tap targets', () => {
    renderSection();
    const checkbox = screen.getByRole('checkbox', { name: 'Can Push Wheelchair' });
    const css = generatedCssFor(checkbox.closest('.MuiCheckbox-root'));
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/min-width:\s*44px/);
    expect(css).toMatch(/min-height:\s*40px/);
    expect(css).toMatch(/min-width:\s*40px/);
  });

  test('gives section jump targets responsive scroll margins', () => {
    const { container } = renderSection();

    for (const id of ['medical-section', 'flight-section']) {
      const css = generatedCssFor(container.querySelector(`#${id}`));
      expect(css).toMatch(/scroll-margin-top:\s*136px/);
      expect(css).toMatch(/scroll-margin-top:\s*132px/);
    }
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
