import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ACTIVITY_PRESETS, COLUMN_CONFIGS } from '../column-configs';
import { FlightDetailsGrid } from '../flight-details-grid';
import { GuardianListDocument } from '../guardian-list-document';
import { renderSeeDocCell } from '../roster-cell-renderers';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }) => <a href={href}>{children}</a>,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getGuardian: jest.fn(),
    updateGuardian: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/components/main/flight/veteran-guardian-search-dialog', () => ({
  VeteranGuardianSearchDialog: () => null,
}));

jest.mock('@react-pdf/renderer', () => {
  const ReactPdf = require('react');
  const el = (tag) =>
    function PdfNode({ children, ...props }) {
      return ReactPdf.createElement(
        'div',
        { 'data-pdf': tag },
        children
      );
    };
  return {
    Document: el('Document'),
    Page: el('Page'),
    View: el('View'),
    Text: el('Text'),
    StyleSheet: { create: (styles) => styles },
    pdf: jest.fn(),
    Font: { register: jest.fn() },
  };
});

function MockTrainingCheckbox({ checked, onChange, ariaLabel, disabled }) {
  return (
    <input
      type="checkbox"
      aria-label={ariaLabel}
      checked={Boolean(checked)}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}

/**
 * Issue #274. Column id and the update payload stay flight_training_see_doc.
 * Visible copy becomes "See Medical" / "See medical".
 */
describe('Training see-medical labels (issue #274)', () => {
  test('keeps the training column id and renames its header to See Medical', () => {
    const column = COLUMN_CONFIGS[ACTIVITY_PRESETS.TRAINING].find(
      (item) => item.id === 'flight_training_see_doc'
    );

    expect(column).toEqual(expect.objectContaining({
      id: 'flight_training_see_doc',
      label: 'See Medical',
    }));
    expect(COLUMN_CONFIGS[ACTIVITY_PRESETS.TRAINING].map((item) => item.label)).not.toContain('See Doc');
  });

  test('prints See Medical on the guardian list, which uses that column label', () => {
    render(
      <GuardianListDocument
        rows={[{
          id: 'g1',
          name: 'Ng, Nina',
          middle: '',
          mobile: '',
          dob: '—',
          training: 'Main',
          trainingComplete: false,
          trainingNotes: '',
          waiver: false,
          seeDoc: true,
          mailCallReceived: false,
          mailCallAdopt: false,
        }]}
        flightName="May 2026"
        flightDate="May 01, 2026"
        from="M"
        to="T"
        printedAtLabel="Oct 23, 2026, 1:45 PM CDT"
      />
    );

    expect(screen.getByText('See Medical')).toBeInTheDocument();
    expect(screen.queryByText('See Doc')).not.toBeInTheDocument();
  });

  test('names the roster checkbox See medical and still writes flight_training_see_doc', async () => {
    const user = userEvent.setup();
    const handleTrainingSeeDocChange = jest.fn();

    render(
      renderSeeDocCell(
        { id: 'grd-1', flight_training_see_doc: false },
        'Guardian',
        {
          EditableCheckbox: MockTrainingCheckbox,
          handleTrainingSeeDocChange,
          readOnly: false,
        }
      )
    );

    expect(screen.queryByRole('checkbox', { name: 'See doc' })).not.toBeInTheDocument();
    const checkbox = screen.getByRole('checkbox', { name: 'See medical' });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(handleTrainingSeeDocChange).toHaveBeenCalledWith(true, 'grd-1');
  });

  test('shows See Medical on the flight details training layout and updates flight_training_see_doc', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);

    render(
      <FlightDetailsGrid
        pairs={[{
          pairId: 'train-1',
          busMismatch: false,
          missingPairedPerson: false,
          people: [
            {
              type: 'Veteran',
              id: 'vet-1',
              name_first: 'Daniel',
              name_last: 'Schneider',
              birth_date: '1945-01-02',
              confirmed: true,
              nofly: false,
            },
            {
              type: 'Guardian',
              id: 'guard-1',
              name_first: 'Tracy',
              name_last: 'Stouffer',
              birth_date: '1969-05-07',
              training: 'Web',
              training_complete: true,
              flight_training_notes: 'Virtual training',
              flight_waiver: true,
              flight_training_see_doc: false,
              confirmed: true,
              nofly: false,
            },
          ],
        }]}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        activityPreset={ACTIVITY_PRESETS.TRAINING}
        guardiansFocus={false}
      />
    );

    expect(screen.queryByRole('columnheader', { name: 'See Doc' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'See Medical' })).toBeInTheDocument();

    const guardianRow = screen.getByRole('link', { name: 'Tracy Stouffer' }).closest('tr');
    const checkbox = within(guardianRow).getByRole('checkbox', { name: 'See medical' });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);

    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { flight_training_see_doc: true });
  });
});
