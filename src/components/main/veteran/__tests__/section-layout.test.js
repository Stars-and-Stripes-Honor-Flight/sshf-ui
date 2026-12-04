import React from 'react';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';

import { EssentialInfoSection } from '../essential-info-section';
import { expectDesktopSpan, expectStackedFullWidth, field, inputRoot } from '@/components/main/shared/__tests__/grid-size';

function renderSection() {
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

  return render(<Harness />);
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

    expect(inputRoot(branch)).toHaveClass('MuiInputBase-sizeSmall');
    expect(inputRoot(rank)).toHaveClass('MuiInputBase-sizeSmall');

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

    const level = field(container, 'medical.level');
    const equipment = screen.getByText(/Mobility Equipment/i);
    const clearances = screen.getByText(/Forms & Clearances/i);
    const notes = field(container, 'medical.review');

    expect(level.compareDocumentPosition(equipment) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(equipment.compareDocumentPosition(clearances) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(clearances.compareDocumentPosition(notes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(screen.getByText('Cane')).toBeInTheDocument();
    expect(screen.getByText('Medical Exam Required')).toBeInTheDocument();
    expect(screen.getByText('Medical Form Received')).toBeInTheDocument();

    const well = equipment.closest('div');
    const styles = [...document.querySelectorAll('style')].map((node) => node.textContent).join('\n');
    const wellClass = [...well.classList].find((name) => styles.includes(`.${name}`));
    expect(wellClass).toBeTruthy();
    expect(styles).toMatch(/#f9fafb|249,\s*250,\s*251/i);

    expect(notes.tagName).toBe('TEXTAREA');
    expect(notes.rows).toBeGreaterThanOrEqual(3);
    expect(notes).toHaveStyle({ resize: 'vertical' });
    expect(notes).toHaveAttribute('placeholder', expect.stringMatching(/medical notes/i));
    expectStackedFullWidth(notes);
    expect(inputRoot(level)).toHaveClass('MuiInputBase-sizeSmall');
    expect(inputRoot(field(container, 'medical.food_restriction'))).toHaveClass('MuiInputBase-sizeSmall');
    expectDesktopSpan(field(container, 'medical.food_restriction'), { min: 2, max: 3 });
  });
});
