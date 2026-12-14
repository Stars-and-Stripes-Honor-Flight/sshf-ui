import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ACTIVITY_PRESETS, getColumnConfig } from '../column-configs';
import {
  renderSeatCell,
  renderBusCell,
  renderGroupCell,
  renderMedExprncCell,
  renderFltGrpMedExpCell,
  renderMedLvlCell,
  renderMedicalLevelCell,
  renderActivityCell,
  renderBirthDateCell,
  renderMiddleNameCell,
  renderMobilePhoneCell,
  renderPhoneCell,
  renderTrainingCell,
  renderTrainingNotesCell,
  renderNotesCell,
  renderShirtSizeCell,
  renderJacketSizeCell,
  renderWaiverCell,
  renderSeeDocCell,
} from '../roster-cell-renderers';

function MockEditableField({ value, onBlur, placeholder, maxWidth, minWidth, inputProps }) {
  return (
    <input
      data-testid="editable-seat"
      data-max-width={maxWidth}
      data-min-width={minWidth}
      aria-label={placeholder}
      defaultValue={value}
      onBlur={(e) => onBlur(e.target.value)}
      {...inputProps}
    />
  );
}

const baseHandlers = {
  EditableField: MockEditableField,
  handleSeatChange: jest.fn(),
  BusSelector: () => <div data-testid="bus-selector" />,
  handleBusChange: jest.fn(),
};

describe('renderSeatCell', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders editable seat field for veteran', () => {
    render(
      renderSeatCell(
        { id: 'vet-1', seat: '21F' },
        'Veteran',
        baseHandlers
      )
    );

    expect(screen.getByDisplayValue('21F')).toBeInTheDocument();
    expect(screen.getByTestId('editable-seat')).toHaveAttribute('data-min-width');
  });

  test('renders editable seat field for guardian (issue #158)', () => {
    render(
      renderSeatCell(
        { id: 'grd-1', seat: '25B' },
        'Guardian',
        baseHandlers
      )
    );

    expect(screen.getByDisplayValue('25B')).toBeInTheDocument();
    expect(screen.queryByText('25B')).not.toBeInTheDocument();
  });

  test('calls handleSeatChange with guardian id when guardian seat is edited', async () => {
    const user = userEvent.setup();
    const handleSeatChange = jest.fn();

    render(
      renderSeatCell(
        { id: 'grd-1', seat: '25B' },
        'Guardian',
        { ...baseHandlers, handleSeatChange }
      )
    );

    const input = screen.getByDisplayValue('25B');
    await user.clear(input);
    await user.type(input, '21F');
    await user.tab();

    expect(handleSeatChange).toHaveBeenCalledWith('21F', 'grd-1', 'Guardian');
  });
});

describe('renderBusCell', () => {
  test('guardian bus remains read-only display', () => {
    render(renderBusCell({ bus: 'Alpha3' }, 'Guardian', baseHandlers));

    expect(screen.queryByTestId('bus-selector')).not.toBeInTheDocument();
    expect(screen.getByText('Alpha Blue')).toBeInTheDocument();
  });
});

describe('renderMedicalLevelCell', () => {
  test('shows veteran medical review notes', () => {
    render(
      renderMedicalLevelCell(
        { medical_review: 'Needs wheelchair assist at gate', medical_level: '2' },
        'Veteran'
      )
    );

    expect(screen.getByText('Needs wheelchair assist at gate')).toBeInTheDocument();
    expect(screen.queryByText('2')).not.toBeInTheDocument();
  });

  test('shows em dash when veteran has no medical review notes', () => {
    render(renderMedicalLevelCell({ medical_level: '2' }, 'Veteran'));

    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('shows guardian medical experience unchanged', () => {
    render(renderMedicalLevelCell({ med_exprnc: 'RN, ICU experience' }, 'Guardian'));

    expect(screen.getByText('RN, ICU experience')).toBeInTheDocument();
  });
});

describe('renderFltGrpMedExpCell', () => {
  test('shows veteran flight group', () => {
    render(renderFltGrpMedExpCell({ type: 'Veteran', group: 'Alpha' }, 'Veteran'));

    expect(screen.getByText('Alpha')).toBeInTheDocument();
  });

  test('shows guardian med experience', () => {
    render(renderFltGrpMedExpCell({ med_exprnc: 'RN' }, 'Guardian'));

    expect(screen.getByText('RN')).toBeInTheDocument();
  });

  test('shows em dash for empty guardian med experience', () => {
    render(renderFltGrpMedExpCell({ med_exprnc: 'false' }, 'Guardian'));

    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

describe('renderMedExprncCell', () => {
  test('shows guardian med experience', () => {
    render(renderMedExprncCell({ med_exprnc: 'RN, ICU' }, 'Guardian'));

    expect(screen.getByText('RN, ICU')).toBeInTheDocument();
  });

  test('shows em dash for veteran row', () => {
    render(renderMedExprncCell({ med_exprnc: 'RN' }, 'Veteran'));

    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('treats empty and false as em dash for guardian', () => {
    const { rerender } = render(renderMedExprncCell({ med_exprnc: '' }, 'Guardian'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedExprncCell({ med_exprnc: 'false' }, 'Guardian'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedExprncCell({ med_exprnc: ' FALSE ' }, 'Guardian'));
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

describe('renderMedLvlCell', () => {
  test('shows the veteran bracket and drops the limitations text', () => {
    render(renderMedLvlCell({ med_limits: '[2/3] Uses walker' }, 'Veteran'));

    expect(screen.getByText('[2/3]')).toBeInTheDocument();
    expect(screen.queryByText(/Uses walker/)).not.toBeInTheDocument();
  });

  test('trims whitespace around and inside the veteran bracket', () => {
    const { rerender } = render(
      renderMedLvlCell({ med_limits: '  [ 2 / 3 ]   Uses walker  ' }, 'Veteran')
    );
    expect(screen.getByText('[2/3]')).toBeInTheDocument();

    rerender(renderMedLvlCell({ med_limits: '[2/ ] walker' }, 'Veteran'));
    expect(screen.getByText('[2/]')).toBeInTheDocument();

    rerender(renderMedLvlCell({ med_limits: '[ /3]' }, 'Veteran'));
    expect(screen.getByText('[/3]')).toBeInTheDocument();
  });

  test('shows an em dash when the veteran level is blank or missing', () => {
    const { rerender } = render(renderMedLvlCell({ med_limits: '[ / ]' }, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ med_limits: '[/]' }, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ med_limits: '[   /   ] oxygen' }, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ med_limits: '' }, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ med_limits: '   ' }, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({}, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ med_limits: 'Uses walker' }, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ medical_level: '2', med_limits: '' }, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('2')).not.toBeInTheDocument();
  });

  test('shows the guardian medical level letter', () => {
    render(renderMedLvlCell({ medical_level: 'B' }, 'Guardian'));

    expect(screen.getByText('B')).toBeInTheDocument();
  });

  test('trims the guardian letter and shows an em dash when it is empty', () => {
    const { rerender } = render(renderMedLvlCell({ medical_level: '  D  ' }, 'Guardian'));
    expect(screen.getByText('D')).toBeInTheDocument();

    rerender(renderMedLvlCell({ medical_level: '' }, 'Guardian'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ medical_level: '   ' }, 'Guardian'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({}, 'Guardian'));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderMedLvlCell({ medical_level: '', med_limits: '[2/3] walker' }, 'Guardian'));
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('[2/3]')).not.toBeInTheDocument();
  });

  test('routes med_lvl through renderActivityCell', () => {
    render(
      renderActivityCell('med_lvl', { med_limits: '[1/2] cane' }, null, 'Veteran', {}, null, false)
    );

    expect(screen.getByText('[1/2]')).toBeInTheDocument();
  });
});

describe('crew column', () => {
  function renderCrewColumn(person, personType) {
    return render(<div>{renderActivityCell('crew', person, { people: [person] }, personType, {})}</div>);
  }

  test('shows the guardian crew position', () => {
    renderCrewColumn({ type: 'Guardian', crew: { crew_position: 'Tour Lead', comms_username: 'lead1' } }, 'Guardian');

    expect(screen.getByText('Tour Lead')).toBeInTheDocument();
    expect(screen.queryByText('lead1')).not.toBeInTheDocument();
  });

  test('wraps crew positions at word boundaries without ellipsis', () => {
    renderCrewColumn(
      { type: 'Guardian', crew: { crew_position: 'Photographer', comms_username: 'shutter' } },
      'Guardian'
    );

    const text = screen.getByText('Photographer');
    expect(text).not.toHaveClass('MuiTypography-noWrap');
    expect(text).toHaveStyle({ whiteSpace: 'normal', overflowWrap: 'normal', wordBreak: 'normal' });
  });

  test('shows an em dash for veterans, non-crew guardians, and blank positions', () => {
    const { rerender } = renderCrewColumn(
      { type: 'Veteran', crew: { crew_position: 'PR', comms_username: 'vet' } },
      'Veteran'
    );
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('PR')).not.toBeInTheDocument();

    rerender(<div>{renderActivityCell('crew', { type: 'Guardian' }, { people: [] }, 'Guardian', {})}</div>);
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(
      <div>
        {renderActivityCell(
          'crew',
          { type: 'Guardian', crew: { crew_position: '   ', comms_username: 'radio' } },
          { people: [] },
          'Guardian',
          {}
        )}
      </div>
    );
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('radio')).not.toBeInTheDocument();

    rerender(
      <div>
        {renderActivityCell(
          'crew',
          { type: 'Guardian', crew: { crew_position: '', comms_username: 'radio' } },
          { people: [] },
          'Guardian',
          {}
        )}
      </div>
    );
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

describe('renderGroupCell', () => {
  test('shows trimmed group for veteran', () => {
    render(renderGroupCell({ type: 'Veteran', group: '  Bravo  ' }, 'Veteran'));

    expect(screen.getByText('Bravo')).toBeInTheDocument();
  });

  test('shows em dash for empty veteran group', () => {
    render(renderGroupCell({ type: 'Veteran', group: ' ' }, 'Veteran'));

    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('shows em dash for guardian row', () => {
    render(renderGroupCell({ type: 'Guardian', group: 'Alpha' }, 'Guardian'));

    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

function MockTrainingField({ value, onBlur, multiline, inputProps }) {
  const shared = {
    'aria-label': inputProps?.['aria-label'],
    defaultValue: value,
    onBlur: (event) => onBlur(event.target.value),
  };

  if (multiline) {
    return <textarea data-testid="training-notes" {...shared} />;
  }

  return <input {...shared} />;
}

function MockTrainingCheckbox({ checked, onChange, ariaLabel, disabled, variant, label }) {
  if (variant === 'toggle') {
    return (
      <button
        type="button"
        aria-label={ariaLabel}
        aria-pressed={Boolean(checked)}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        {label}
      </button>
    );
  }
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

const trainingHandlers = {
  EditableField: MockTrainingField,
  EditableCheckbox: MockTrainingCheckbox,
  handleMiddleNameChange: jest.fn(),
  handleMobilePhoneChange: jest.fn(),
  handleTrainingCompleteChange: jest.fn(),
  handleTrainingNotesChange: jest.fn(),
  handleMailCallReceivedChange: jest.fn(),
  handleMailCallAdoptChange: jest.fn(),
  handleWaiverChange: jest.fn(),
  handleTrainingSeeDocChange: jest.fn(),
  readOnly: false,
};

const apparelHandlers = {
  EditableField: MockTrainingField,
  handleApparelNotesChange: jest.fn(),
};

function MockApparelSizeSelect({ value, onChange, personId, personType, disabled, ariaLabel }) {
  return (
    <select
      aria-label={ariaLabel}
      value={value || 'None'}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value, personId, personType)}
    >
      <option value="None">None</option>
      <option value="M">M</option>
      <option value="L">L</option>
    </select>
  );
}

const apparelSizeHandlers = {
  ApparelShirtSizeSelect: (props) => <MockApparelSizeSelect {...props} ariaLabel="Shirt size" />,
  ApparelJacketSizeSelect: (props) => <MockApparelSizeSelect {...props} ariaLabel="Jacket size" />,
  handleApparelShirtSizeChange: jest.fn(),
  handleApparelJacketSizeChange: jest.fn(),
};

describe('apparel size roster cells (issue #275)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('uses apparel_shirt_size only and ignores application shirt field', async () => {
    const user = userEvent.setup();
    render(
      renderShirtSizeCell(
        { id: 'vet-1', shirt: 'XL', apparel_shirt_size: 'M' },
        'Veteran',
        apparelSizeHandlers
      )
    );

    const shirt = screen.getByLabelText('Shirt size');
    expect(shirt).toHaveValue('M');
    await user.selectOptions(shirt, 'L');
    expect(apparelSizeHandlers.handleApparelShirtSizeChange).toHaveBeenCalledWith('L', 'vet-1', 'Veteran');
  });

  test('defaults empty apparel shirt size to None without using application shirt', () => {
    render(
      renderShirtSizeCell(
        { id: 'vet-2', shirt: 'XL' },
        'Veteran',
        apparelSizeHandlers
      )
    );

    expect(screen.getByLabelText('Shirt size')).toHaveValue('None');
  });

  test('saves jacket size on change for guardians', async () => {
    const user = userEvent.setup();
    render(
      renderJacketSizeCell(
        { id: 'grd-1', apparel_jacket_size: 'M' },
        'Guardian',
        apparelSizeHandlers
      )
    );

    const jacket = screen.getByLabelText('Jacket size');
    expect(jacket).toHaveValue('M');
    await user.selectOptions(jacket, 'L');
    expect(apparelSizeHandlers.handleApparelJacketSizeChange).toHaveBeenCalledWith('L', 'grd-1', 'Guardian');
  });
});

describe('apparel notes roster cell (issue #275)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('uses a multiline apparel notes field for veterans and guardians', async () => {
    const user = userEvent.setup();

    render(
      renderNotesCell(
        { id: 'vet-1', apparel_notes: 'Jacket exchange pending' },
        'Veteran',
        apparelHandlers
      )
    );

    const veteranNotes = screen.getByRole('textbox', { name: 'Apparel notes' });
    expect(veteranNotes.tagName).toBe('TEXTAREA');
    expect(veteranNotes).toHaveValue('Jacket exchange pending');
    await user.clear(veteranNotes);
    await user.type(veteranNotes, 'Ordered 10/21');
    await user.tab();
    expect(apparelHandlers.handleApparelNotesChange).toHaveBeenCalledWith('Ordered 10/21', 'vet-1', 'Veteran');
  });

  test('saves guardian apparel notes on blur', async () => {
    const user = userEvent.setup();
    render(
      renderNotesCell(
        { id: 'grd-1', apparel_notes: 'Needs XL shirt' },
        'Guardian',
        apparelHandlers
      )
    );

    const guardianNotes = screen.getByRole('textbox', { name: 'Apparel notes' });
    expect(guardianNotes).toHaveValue('Needs XL shirt');
    await user.clear(guardianNotes);
    await user.type(guardianNotes, 'Shipped');
    await user.tab();
    expect(apparelHandlers.handleApparelNotesChange).toHaveBeenCalledWith('Shipped', 'grd-1', 'Guardian');
  });
});

describe('training roster cells (issue #212)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('formats date of birth for both roles and leaves it read-only', () => {
    const { rerender } = render(
      renderBirthDateCell({ birth_date: '1969-05-07' }, 'Guardian')
    );
    expect(screen.getByText('05/07/1969')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    rerender(renderBirthDateCell({ birth_date: '1945-01-02' }, 'Veteran'));
    expect(screen.getByText('01/02/1945')).toBeInTheDocument();
  });

  test('shows an em dash when date of birth is missing', () => {
    render(renderBirthDateCell({}, 'Veteran'));
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('edits middle name for a guardian', async () => {
    const user = userEvent.setup();
    render(
      renderMiddleNameCell(
        { id: 'grd-1', name_middle: 'Marie' },
        'Guardian',
        trainingHandlers
      )
    );

    const input = screen.getByRole('textbox', { name: 'Middle name' });
    await user.clear(input);
    await user.type(input, 'Renee');
    await user.tab();

    expect(trainingHandlers.handleMiddleNameChange).toHaveBeenCalledWith('Renee', 'grd-1', 'Guardian');
  });

  test('edits mobile phone for a veteran', async () => {
    const user = userEvent.setup();
    render(
      renderMobilePhoneCell(
        { id: 'vet-1', phone_mbl: '414-111-0000' },
        'Veteran',
        trainingHandlers
      )
    );

    const input = screen.getByRole('textbox', { name: 'Mobile phone' });
    await user.clear(input);
    await user.type(input, '414-507-0565');
    await user.tab();

    expect(trainingHandlers.handleMobilePhoneChange).toHaveBeenCalledWith(
      '414-507-0565',
      'vet-1',
      'Veteran'
    );
  });

  test('shows training type and an editable complete checkbox for guardians', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      renderTrainingCell(
        { id: 'grd-1', training: 'Main', training_complete: false },
        'Guardian',
        trainingHandlers
      )
    );

    expect(screen.getByText('Main')).toBeInTheDocument();
    const checkbox = screen.getByRole('checkbox', { name: 'Training complete' });
    await user.click(checkbox);
    expect(trainingHandlers.handleTrainingCompleteChange).toHaveBeenCalledWith(true, 'grd-1');

    rerender(
      renderTrainingCell(
        { id: 'vet-1', training: 'Main', training_complete: true, mail_call_received: false },
        'Veteran',
        trainingHandlers
      )
    );
    expect(screen.queryByText('Main')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Training complete' })).not.toBeInTheDocument();
    const mailReceived = screen.getByRole('checkbox', { name: 'Mail call received' });
    expect(mailReceived).toBeEnabled();
    expect(mailReceived).not.toBeChecked();
    await user.click(mailReceived);
    expect(trainingHandlers.handleMailCallReceivedChange).toHaveBeenCalledWith(true, 'vet-1');
  });

  test('uses a multiline training notes field for guardians and a mail call checkbox for veterans', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      renderTrainingNotesCell(
        { id: 'grd-1', flight_training_notes: 'Passport later' },
        'Guardian',
        trainingHandlers
      )
    );

    const notes = screen.getByRole('textbox', { name: 'Training notes' });
    expect(notes.tagName).toBe('TEXTAREA');
    await user.clear(notes);
    await user.type(notes, 'Lives in MN');
    await user.tab();
    expect(trainingHandlers.handleTrainingNotesChange).toHaveBeenCalledWith('Lives in MN', 'grd-1');

    rerender(
      renderTrainingNotesCell(
        { id: 'vet-1', flight_training_notes: 'nope', mail_call_adopt: true },
        'Veteran',
        trainingHandlers
      )
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByText('nope')).not.toBeInTheDocument();
    const mailAdopt = screen.getByRole('checkbox', { name: 'Mail call adoption' });
    expect(mailAdopt).toBeEnabled();
    expect(mailAdopt).toBeChecked();
    await user.click(mailAdopt);
    expect(trainingHandlers.handleMailCallAdoptChange).toHaveBeenCalledWith(false, 'vet-1');
  });

  test('shows editable mail call received checkbox for veterans, checked and unchecked', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      renderTrainingCell({ id: 'vet-1', mail_call_received: true }, 'Veteran', trainingHandlers)
    );

    const checked = screen.getByRole('checkbox', { name: 'Mail call received' });
    expect(checked).toBeChecked();
    expect(checked).toBeEnabled();
    expect(screen.queryByText('Mail call received')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Training complete' })).not.toBeInTheDocument();

    rerender(renderTrainingCell({ id: 'vet-2', mail_call_received: false }, 'Veteran', trainingHandlers));
    const unchecked = screen.getByRole('checkbox', { name: 'Mail call received' });
    expect(unchecked).not.toBeChecked();
    expect(unchecked).toBeEnabled();
    await user.click(unchecked);
    expect(trainingHandlers.handleMailCallReceivedChange).toHaveBeenCalledWith(true, 'vet-2');
  });

  test('shows editable mail call adoption checkbox for veterans, checked and unchecked', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      renderTrainingNotesCell({ id: 'vet-1', mail_call_adopt: false }, 'Veteran', trainingHandlers)
    );

    const unchecked = screen.getByRole('checkbox', { name: 'Mail call adoption' });
    expect(unchecked).not.toBeChecked();
    expect(unchecked).toBeEnabled();
    expect(screen.queryByRole('textbox', { name: 'Training notes' })).not.toBeInTheDocument();

    rerender(renderTrainingNotesCell({ id: 'vet-2', mail_call_adopt: true }, 'Veteran', trainingHandlers));
    const checked = screen.getByRole('checkbox', { name: 'Mail call adoption' });
    expect(checked).toBeChecked();
    expect(checked).toBeEnabled();
    await user.click(checked);
    expect(trainingHandlers.handleMailCallAdoptChange).toHaveBeenCalledWith(false, 'vet-2');
  });

  test('disables training layout checkboxes when readOnly', () => {
    const readOnlyHandlers = { ...trainingHandlers, readOnly: true };
    render(
      <div>
        {renderTrainingCell({ id: 'vet-1', mail_call_received: true }, 'Veteran', readOnlyHandlers)}
        {renderTrainingNotesCell({ id: 'vet-1', mail_call_adopt: false }, 'Veteran', readOnlyHandlers)}
        {renderWaiverCell({ id: 'grd-1', flight_waiver: true }, 'Guardian', readOnlyHandlers)}
        {renderSeeDocCell({ id: 'grd-1', flight_training_see_doc: false }, 'Guardian', readOnlyHandlers)}
      </div>
    );

    expect(screen.getByRole('checkbox', { name: 'Mail call received' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Mail call adoption' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Waiver' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'See medical' })).toBeDisabled();
  });

  test('keeps guardian training controls when mail call flags are present', () => {
    const { rerender } = render(
      renderTrainingCell(
        {
          id: 'grd-1',
          training: 'Phone',
          training_complete: false,
          mail_call_received: true,
          mail_call_adopt: true,
        },
        'Guardian',
        trainingHandlers
      )
    );

    expect(screen.getByText('Phone')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Training complete' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Training complete' })).not.toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'Mail call received' })).not.toBeInTheDocument();

    rerender(
      renderTrainingNotesCell(
        { id: 'grd-1', flight_training_notes: 'Passport later', mail_call_adopt: true },
        'Guardian',
        trainingHandlers
      )
    );
    expect(screen.getByRole('textbox', { name: 'Training notes' })).toHaveValue('Passport later');
    expect(screen.queryByRole('checkbox', { name: 'Mail call adoption' })).not.toBeInTheDocument();
  });

  test('shows editable waiver and see doc checkboxes for guardians only', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <div>
        {renderWaiverCell({ id: 'grd-1', flight_waiver: true }, 'Guardian', trainingHandlers)}
        {renderSeeDocCell({ id: 'grd-1', flight_training_see_doc: false }, 'Guardian', trainingHandlers)}
      </div>
    );

    const waiver = screen.getByRole('checkbox', { name: 'Waiver' });
    expect(waiver).toBeEnabled();
    expect(waiver).toBeChecked();
    await user.click(waiver);
    expect(trainingHandlers.handleWaiverChange).toHaveBeenCalledWith(false, 'grd-1');

    const seeDoc = screen.getByRole('checkbox', { name: 'See medical' });
    expect(seeDoc).toBeEnabled();
    expect(seeDoc).not.toBeChecked();
    await user.click(seeDoc);
    expect(trainingHandlers.handleTrainingSeeDocChange).toHaveBeenCalledWith(true, 'grd-1');

    rerender(
      <div>
        {renderWaiverCell({ flight_waiver: true }, 'Veteran', trainingHandlers)}
        {renderSeeDocCell({ flight_training_see_doc: true }, 'Veteran', trainingHandlers)}
      </div>
    );
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
  });
});

function MockMailCallField({ value, onBlur, multiline, minRows, maxRows, disabled, inputProps }) {
  const shared = {
    'aria-label': inputProps?.['aria-label'],
    defaultValue: value,
    disabled,
    'data-min-rows': minRows,
    'data-max-rows': maxRows,
    onBlur: (event) => onBlur(event.target.value),
  };

  if (multiline) {
    return <textarea {...shared} />;
  }

  return <input {...shared} />;
}

function mailCallColumnId(label) {
  const columns = ACTIVITY_PRESETS.MAIL_CALL ? getColumnConfig(ACTIVITY_PRESETS.MAIL_CALL) : [];
  const column = columns.find((item) => item.label === label);
  if (!column) {
    throw new Error(`Mail Call column "${label}" is not configured`);
  }
  return column.id;
}

describe('mail call roster cells (issue #284)', () => {
  const mailCallHandlers = {
    ...trainingHandlers,
    EditableField: MockMailCallField,
    handleMailCallNotesChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function renderColumn(label, person, personType, handlers = mailCallHandlers) {
    return render(
      <div>{renderActivityCell(mailCallColumnId(label), person, { people: [person] }, personType, handlers)}</div>
    );
  }

  test('renders an editable mail received checkbox for veterans and an em dash for guardians', async () => {
    const user = userEvent.setup();
    const { rerender } = renderColumn('Mail Rcvd', { id: 'vet-1', mail_call_received: false }, 'Veteran');

    const received = screen.getByRole('button', { name: 'Mail call received' });
    expect(received).toBeEnabled();
    expect(received).toHaveAttribute('aria-pressed', 'false');
    await user.click(received);
    expect(mailCallHandlers.handleMailCallReceivedChange).toHaveBeenCalledWith(true, 'vet-1');

    rerender(
      <div>
        {renderActivityCell(
          mailCallColumnId('Mail Rcvd'),
          { id: 'vet-2', mail_call_received: true },
          { people: [] },
          'Veteran',
          mailCallHandlers
        )}
      </div>
    );
    expect(screen.getByRole('button', { name: 'Mail call received' })).toHaveAttribute('aria-pressed', 'true');

    rerender(
      <div>
        {renderActivityCell(
          mailCallColumnId('Mail Rcvd'),
          { id: 'grd-1', mail_call_received: true, training_complete: true },
          { people: [] },
          'Guardian',
          mailCallHandlers
        )}
      </div>
    );
    expect(screen.queryByRole('button', { name: 'Mail call received' })).not.toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('renders an editable mail adopt checkbox for veterans and an em dash for guardians', async () => {
    const user = userEvent.setup();
    const view = renderColumn('Mail Adopt', { id: 'vet-1', mail_call_adopt: true }, 'Veteran');

    const adopt = screen.getByRole('button', { name: 'Mail call adopt' });
    expect(adopt).toBeEnabled();
    expect(adopt).toHaveAttribute('aria-pressed', 'true');
    await user.click(adopt);
    expect(mailCallHandlers.handleMailCallAdoptChange).toHaveBeenCalledWith(false, 'vet-1');

    view.rerender(
      <div>
        {renderActivityCell(
          mailCallColumnId('Mail Adopt'),
          { id: 'grd-1', mail_call_adopt: true },
          { people: [] },
          'Guardian',
          mailCallHandlers
        )}
      </div>
    );
    expect(screen.queryByRole('button', { name: 'Mail call adopt' })).not.toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('renders mail call notes as a 2 to 4 row multiline field for veterans only', async () => {
    const user = userEvent.setup();
    const { rerender } = renderColumn('Mail Call Notes', { id: 'vet-1', mail_call_notes: 'Call Tuesday' }, 'Veteran');

    const notes = screen.getByRole('textbox', { name: 'Mail call notes' });
    expect(notes.tagName).toBe('TEXTAREA');
    expect(notes).toHaveAttribute('data-min-rows', '2');
    expect(notes).toHaveAttribute('data-max-rows', '4');
    expect(notes).toHaveValue('Call Tuesday');
    await user.clear(notes);
    await user.type(notes, 'Left at desk');
    await user.tab();
    expect(mailCallHandlers.handleMailCallNotesChange).toHaveBeenCalledWith('Left at desk', 'vet-1');

    rerender(
      <div>
        {renderActivityCell(
          mailCallColumnId('Mail Call Notes'),
          { id: 'grd-1', mail_call_notes: 'ignored' },
          { people: [] },
          'Guardian',
          mailCallHandlers
        )}
      </div>
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('disables mail call received, adopt, and notes when readOnly', () => {
    const readOnlyHandlers = { ...mailCallHandlers, readOnly: true };
    render(
      <div>
        {renderActivityCell(
          mailCallColumnId('Mail Rcvd'),
          { id: 'vet-1', mail_call_received: true },
          { people: [] },
          'Veteran',
          readOnlyHandlers
        )}
        {renderActivityCell(
          mailCallColumnId('Mail Adopt'),
          { id: 'vet-1', mail_call_adopt: false },
          { people: [] },
          'Veteran',
          readOnlyHandlers
        )}
        {renderActivityCell(
          mailCallColumnId('Mail Call Notes'),
          { id: 'vet-1', mail_call_notes: 'Call Tuesday' },
          { people: [] },
          'Veteran',
          readOnlyHandlers
        )}
      </div>
    );

    expect(screen.getByRole('button', { name: 'Mail call received' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mail call adopt' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Mail call notes' })).toBeDisabled();
  });
});

describe('renderPhoneCell display formatting', () => {
  test.each([
    ['4145551212', '414-555-1212'],
    ['0414555121', '041-455-5121'],
    ['1414555121', '141-455-5121'],
  ])('formats legacy 10-digit value %s as %s', (stored, shown) => {
    render(renderPhoneCell({ phone_mbl: stored }));
    expect(screen.getByText(shown)).toBeInTheDocument();
  });

  test('shows any other stored value unchanged', () => {
    const unchanged = [
      '414-555-1212',
      '555-1234',
      '(414) 555-1212',
      '414.555.1212',
      '414 555 1212',
      '14145551212',
      '414555121',
      '41455512123',
      ' 4145551212',
      'abc',
    ];

    for (const stored of unchanged) {
      const { container, unmount } = render(renderPhoneCell({ phone_mbl: stored }));
      // eslint-disable-next-line jest-dom/prefer-to-have-text-content -- empty container; exact stored string match
      expect(container.textContent).toBe(stored);
      unmount();
    }
  });

  test('shows an em dash when the mobile number is empty', () => {
    const { rerender } = render(renderPhoneCell({ phone_mbl: '' }));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderPhoneCell({}));
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(renderPhoneCell({ phone_mbl: null }));
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

describe('renderMobilePhoneCell phone mask', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test.each(['Veteran', 'Guardian'])(
    'formats digits typed for a %s and saves them via handleMobilePhoneChange',
    async (personType) => {
      const user = userEvent.setup();
      const id = personType === 'Veteran' ? 'vet-1' : 'grd-1';

      render(renderMobilePhoneCell({ id, phone_mbl: '' }, personType, trainingHandlers));

      const input = screen.getByRole('textbox', { name: 'Mobile phone' });
      await user.type(input, '4145551212');

      expect(input).toHaveValue('414-555-1212');
      await user.tab();
      expect(trainingHandlers.handleMobilePhoneChange).toHaveBeenCalledWith('414-555-1212', id, personType);
    }
  );

  test('pasting a punctuated number saves the formatted value', async () => {
    const user = userEvent.setup();
    render(renderMobilePhoneCell({ id: 'vet-1', phone_mbl: '' }, 'Veteran', trainingHandlers));

    const input = screen.getByRole('textbox', { name: 'Mobile phone' });
    await user.click(input);
    await user.paste('(414) 555-1212');

    expect(input).toHaveValue('414-555-1212');
    await user.tab();
    expect(trainingHandlers.handleMobilePhoneChange).toHaveBeenCalledWith('414-555-1212', 'vet-1', 'Veteran');
  });

  test('ignores digits beyond 10 when saving the roster cell', async () => {
    const user = userEvent.setup();
    render(renderMobilePhoneCell({ id: 'vet-1', phone_mbl: '' }, 'Veteran', trainingHandlers));

    const input = screen.getByRole('textbox', { name: 'Mobile phone' });
    await user.type(input, '41455512123');

    expect(input).toHaveValue('414-555-1212');
    await user.tab();
    expect(trainingHandlers.handleMobilePhoneChange).toHaveBeenCalledWith('414-555-1212', 'vet-1', 'Veteran');
  });

  test('disables the mobile phone input when readOnly', () => {
    render(
      renderMobilePhoneCell({ id: 'vet-1', phone_mbl: '414-555-1212' }, 'Veteran', {
        ...trainingHandlers,
        readOnly: true,
      })
    );

    expect(screen.getByRole('textbox', { name: 'Mobile phone' })).toBeDisabled();
  });

  test('clearing the mobile phone saves an empty string', async () => {
    const user = userEvent.setup();
    render(renderMobilePhoneCell({ id: 'vet-1', phone_mbl: '414-555-1212' }, 'Veteran', trainingHandlers));

    const input = screen.getByRole('textbox', { name: 'Mobile phone' });
    expect(input).toHaveValue('414-555-1212');
    await user.clear(input);
    await user.tab();

    expect(trainingHandlers.handleMobilePhoneChange).toHaveBeenCalledWith('', 'vet-1', 'Veteran');
  });
});
