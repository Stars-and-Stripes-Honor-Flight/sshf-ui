import React from 'react';
import { render, screen } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { EssentialInfoSection } from '../essential-info-section';
import {
  expectDesktopSpan,
  expectStackedFullWidth,
  field,
  generatedCssFor,
  inputRoot,
} from '@/components/main/shared/__tests__/grid-size';

function renderSection(mode = 'light') {
  function Harness() {
    const { control } = useForm({
      defaultValues: {
        name: { first: 'Riley', last: 'Sample' },
        service: { branch: 'Army', rank: 'E5', dates: '1968-1970', activity: '' },
        vet_type: 'Vietnam',
        medical: {
          level: '',
          alt_level: '',
          food_restriction: 'None',
          review: '',
          usesCane: false,
          examRequired: false,
          release: false,
          form: false,
        },
        call: { assigned_to: '', how_heard_about: 'Unknown', notes: '' },
        flight: { status: 'Active', status_note: '', mediaWaiver: false, waiver: false },
        shirt: { size: '' },
        birth_date: '1948-04-02',
        gender: 'F',
      },
    });
    return (
      <EssentialInfoSection
        control={control}
        errors={{}}
        veteran={{ call: { history: [] }, flight: { history: [] } }}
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

describe('Veteran essential section layout (#338)', () => {
  test('uses flat outlined section cards and 16px grid spacing', () => {
    const { container } = renderSection();
    const cards = container.querySelectorAll('.MuiCard-root');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card).toHaveClass('MuiPaper-outlined');
      expect(card.className).not.toMatch(/MuiPaper-elevation/);
    }

    const grids = container.querySelectorAll('.MuiGrid2-container');
    expect(grids.length).toBeGreaterThan(0);
    for (const grid of grids) {
      expect(grid.className).toMatch(/MuiGrid2-spacing-xs-2\b/);
    }
  });

  test('lays out service fields in the 3-band order with shared input height', () => {
    const { container } = renderSection();

    const branch = field(container, 'service.branch');
    const rank = field(container, 'service.rank');
    const notes = field(container, 'service.activity');

    expect(inputRoot(branch)).not.toHaveClass('MuiInputBase-sizeSmall');
    expect(inputRoot(rank)).not.toHaveClass('MuiInputBase-sizeSmall');

    expectStackedFullWidth(branch);
    expectDesktopSpan(branch, { min: 2, max: 3 });
    expectStackedFullWidth(rank);
    expectDesktopSpan(rank, { min: 4, max: 6 });

    expect(branch.compareDocumentPosition(notes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expectStackedFullWidth(notes);
    expectDesktopSpan(notes, { min: 12, max: 12 });
    expect(notes.tagName).toBe('TEXTAREA');
    expect(notes.rows).toBeGreaterThanOrEqual(3);
    expect(notes.rows).toBeLessThanOrEqual(4);
    expect(notes).toHaveStyle({ resize: 'vertical' });
    expect(notes).toHaveAttribute('placeholder', expect.stringMatching(/activit/i));

    const serviceCard = screen.getByText('Service Information').closest('.MuiCard-root');
    const divider = serviceCard.querySelector('.MuiDivider-root');
    expect(divider).not.toBeNull();
    expect(divider.compareDocumentPosition(notes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('groups medical toggles, keeps clearance checkboxes, and drops legacy waiver fields', () => {
    const { container } = renderSection();

    expect(screen.queryByText(/Medical Waiver Received/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Media Waiver/i)).not.toBeInTheDocument();

    const level = screen.getByRole('group', { name: 'Mobility Level' });
    const equipment = screen.getByText(/Mobility Equipment/i);
    const clearances = screen.getByText(/Forms & Clearances/i);
    const notes = field(container, 'medical.review');

    expect(level.compareDocumentPosition(equipment) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(equipment.compareDocumentPosition(clearances) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(clearances.compareDocumentPosition(notes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(screen.getByText('Cane')).toBeInTheDocument();
    expect(screen.getByText('Medical Exam Required')).toBeInTheDocument();
    expect(screen.getByText('Medical Form Received')).toBeInTheDocument();

    const well = screen.getByTestId('medical-toggle-well');
    expect(well).toContainElement(equipment);
    expect(well).toHaveStyle({ backgroundColor: '#f9fafb' });

    expect(notes.tagName).toBe('TEXTAREA');
    expect(notes.rows).toBeGreaterThanOrEqual(3);
    expect(notes).toHaveStyle({ resize: 'vertical' });
    expect(notes).toHaveAttribute('placeholder', expect.stringMatching(/medical notes/i));
    expectStackedFullWidth(notes);
    expect(inputRoot(field(container, 'medical.food_restriction'))).not.toHaveClass('MuiInputBase-sizeSmall');
    expectDesktopSpan(field(container, 'medical.food_restriction'), { min: 4, max: 6 });
  });

  test('uses dark-theme colors for checkbox wells', () => {
    renderSection('dark');
    const well = screen.getByTestId('medical-toggle-well');
    expect(getComputedStyle(well).backgroundColor).not.toBe('rgb(249, 250, 251)');
  });

  test('uses responsive checkbox tap targets and section jump margins', () => {
    const { container } = renderSection();
    const checkbox = screen.getByRole('checkbox', { name: 'Cane' });
    const checkboxCss = generatedCssFor(checkbox.closest('.MuiCheckbox-root'));
    expect(checkboxCss).toMatch(/min-height:\s*44px/);
    expect(checkboxCss).toMatch(/min-width:\s*44px/);
    expect(checkboxCss).toMatch(/min-height:\s*40px/);
    expect(checkboxCss).toMatch(/min-width:\s*40px/);

    for (const id of ['medical-section', 'flight-section']) {
      const css = generatedCssFor(container.querySelector(`#${id}`));
      expect(css).toMatch(/scroll-margin-top:\s*calc\(136px\s*\+\s*var\(--StickyHeaderBar-height,\s*0px\)\)/);
      expect(css).toMatch(/scroll-margin-top:\s*calc\(132px\s*\+\s*var\(--StickyHeaderBar-height,\s*0px\)\)/);
    }
  });
});
