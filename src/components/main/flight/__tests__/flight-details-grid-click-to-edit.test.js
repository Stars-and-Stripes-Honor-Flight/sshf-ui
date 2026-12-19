import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { toast } from '@/components/core/toaster';
import { mockViewport } from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';

import { ACTIVITY_PRESETS } from '../column-configs';
import { FlightDetailsGrid } from '../flight-details-grid';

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
    search: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

function buildPair() {
  return {
    pairId: 'pair-1',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      {
        type: 'Veteran',
        id: 'vet-1',
        name_first: 'Ada',
        name_last: 'Example',
        name_middle: 'Lee',
        phone_mbl: '4141110000',
        bus: 'Alpha4',
        seat: '09E',
        assigned_to: 'Pat Caller',
        apparel_shirt_size: 'L',
        apparel_jacket_size: 'M',
        apparel_notes: 'Needs tall sizes',
        mail_call_notes: 'Call Tuesday',
        mail_call_received: false,
        mail_call_adopt: false,
        confirmed: true,
        medical_form: true,
        nofly: false,
      },
      {
        type: 'Guardian',
        id: 'guard-1',
        name_first: 'Gus',
        name_last: 'Example',
        name_middle: 'Ray',
        phone_mbl: '4142220000',
        bus: 'Alpha4',
        seat: '09F',
        assigned_to: 'Pat Caller',
        apparel_shirt_size: 'M',
        apparel_jacket_size: 'L',
        apparel_notes: 'Exchange jacket',
        training: 'Web',
        training_complete: false,
        flight_training_notes: 'Virtual training',
        confirmed: true,
        medical_form: true,
        nofly: false,
      },
    ],
  };
}

function renderGrid(extra = {}) {
  const onUpdate = extra.onUpdate || jest.fn().mockResolvedValue(undefined);
  render(
    <FlightDetailsGrid
      pairs={[buildPair()]}
      onUpdate={onUpdate}
      flightName="Test Flight"
      {...extra}
    />
  );
  return { onUpdate };
}

describe('FlightDetailsGrid click-to-edit desktop roster (#462)', () => {
  beforeEach(() => {
    mockViewport(1280);
    jest.clearAllMocks();
  });

  test('renders read-mode buttons instead of mounted editors on Ops', () => {
    renderGrid();

    expect(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seat for Gus Example: 09F' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Bus for Ada Example' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Alpha Green').length).toBeGreaterThan(0);
  });

  test('opens a Select already expanded on one click and saves the pick', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderGrid();

    await user.click(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' }));

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'Alpha1' }));

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { flight: { bus: 'Alpha1' } }, { refresh: false });
    });
    expect(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Red' })).toBeInTheDocument();
  });

  test('focuses a Seat field on click and auto-selects the short code', async () => {
    const user = userEvent.setup();
    renderGrid();

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));

    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    expect(seat).toHaveFocus();
    expect(seat).toHaveValue('09E');
    expect(seat.selectionStart).toBe(0);
    expect(seat.selectionEnd).toBe(3);
  });

  test('commits cell A and activates cell B on the same click', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderGrid();

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));
    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    await user.clear(seat);
    await user.type(seat, '12A');

    await user.click(screen.getByRole('button', { name: 'Seat for Gus Example: 09F' }));

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { flight: { seat: '12A' } });
    });
    expect(screen.getByRole('textbox', { name: 'Guardian seat assignment' })).toHaveFocus();
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
  });

  test('tabs across read-mode buttons without opening a Select', async () => {
    const user = userEvent.setup();
    renderGrid();

    screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }).focus();
    await user.tab();

    expect(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' })).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Bus for Ada Example' })).not.toBeInTheDocument();
  });

  test('activates a focused Select with Enter and restores focus after Escape', async () => {
    const user = userEvent.setup();
    renderGrid();

    const busButton = screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' });
    busButton.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' })).toHaveFocus();
    });
  });

  test('saves a single-line field on Enter and restores focus to the cell button', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderGrid();

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));
    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    await user.clear(seat);
    await user.type(seat, '14C');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { flight: { seat: '14C' } });
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Seat for Ada Example: 14C' })).toHaveFocus();
    });
  });

  test('cancels a text edit on Escape and restores the previous value', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderGrid();

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));
    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    await user.clear(seat);
    await user.type(seat, '99Z');
    await user.keyboard('{Escape}');

    expect(onUpdate).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' })).toHaveFocus();
    });
  });

  test('saves multiline notes with Ctrl+Enter and inserts a newline on plain Enter', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderGrid({ activityPreset: ACTIVITY_PRESETS.APPAREL });

    await user.click(screen.getByRole('button', { name: 'Apparel notes for Ada Example: Needs tall sizes' }));
    const notes = screen.getByRole('textbox', { name: 'Apparel notes' });
    expect(notes).toHaveFocus();
    expect(notes.selectionStart).toBe('Needs tall sizes'.length);

    await user.keyboard('{Enter}');
    expect(notes).toHaveValue('Needs tall sizes\n');
    expect(onUpdate).not.toHaveBeenCalled();

    await user.keyboard('{Control>}{Enter}{/Control}');

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { apparel_notes: 'Needs tall sizes\n' });
    });
  });

  test('shows the new value immediately while saving and reverts on error', async () => {
    const user = userEvent.setup();
    let rejectSave;
    const onUpdate = jest.fn(
      () =>
        new Promise((_, reject) => {
          rejectSave = reject;
        })
    );
    renderGrid({ onUpdate });

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));
    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    await user.clear(seat);
    await user.type(seat, '18B');
    await user.tab();

    expect(await screen.findByRole('button', { name: 'Seat for Ada Example: 18B' })).toBeInTheDocument();
    expect(screen.getByLabelText('Saving Seat for Ada Example')).toBeInTheDocument();

    rejectSave(new Error('nope'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' })).toBeInTheDocument();
    });
    expect(toast.error).toHaveBeenCalled();
  });

  test('keeps Training and Mail Call checkboxes always live', () => {
    const { rerender } = render(
      <FlightDetailsGrid
        pairs={[buildPair()]}
        onUpdate={jest.fn()}
        flightName="Test Flight"
        activityPreset={ACTIVITY_PRESETS.TRAINING}
      />
    );

    const veteranRow = screen.getByRole('row', { name: 'Ada Example' });
    expect(within(veteranRow).getByRole('checkbox', { name: 'Mail call received' })).toBeEnabled();
    expect(within(veteranRow).getByRole('checkbox', { name: 'Mail call adoption' })).toBeEnabled();

    rerender(
      <FlightDetailsGrid
        pairs={[buildPair()]}
        onUpdate={jest.fn()}
        flightName="Test Flight"
        activityPreset={ACTIVITY_PRESETS.MAIL_CALL}
      />
    );

    expect(screen.getByRole('button', { name: 'Mail call received' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Mail call adopt' })).toBeEnabled();
  });

  test('leaves mobile pair cards and the edit sheet entry point unchanged', () => {
    mockViewport(390);
    renderGrid();

    expect(screen.getByRole('list', { name: 'Roster' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Ada Example' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Seat for Ada Example: 09E' })).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  test('renders apparel selects as read-mode buttons and does not mount MenuItems until open', async () => {
    const user = userEvent.setup();
    renderGrid({ activityPreset: ACTIVITY_PRESETS.APPAREL });

    expect(screen.getByRole('button', { name: 'Shirt size for Ada Example: L' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Shirt size' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'XL' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Shirt size for Ada Example: L' }));
    expect(await screen.findByRole('option', { name: 'XL' })).toBeInTheDocument();
  });

  test('tabs from a middle editor to the next cell and shift-tabs to the previous cell', async () => {
    const user = userEvent.setup();
    renderGrid();

    await user.click(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' }));
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' })).toHaveFocus();
    });

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));
    await user.tab();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' })).toHaveFocus();
    });

    await user.click(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' }));
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    await user.tab({ shift: true });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' })).toHaveFocus();
    });
  });

  test('tabs from the last veteran editor to the next editable cell', async () => {
    const user = userEvent.setup();
    renderGrid();

    await user.click(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' }));
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    await user.tab();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Seat for Gus Example: 09F' })).toHaveFocus();
    });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('activates a text cell in one click while a Select menu is open', async () => {
    const user = userEvent.setup();
    renderGrid();

    await user.click(screen.getByRole('button', { name: 'Bus for Ada Example: Alpha Green' }));
    expect(await screen.findByRole('listbox')).toBeInTheDocument();

    const seatButton = screen.getByRole('button', { name: 'Seat for Ada Example: 09E', hidden: true });
    document.elementsFromPoint = () => [seatButton];
    await user.click(seatButton);

    expect(screen.getByRole('textbox', { name: 'Veteran seat assignment' })).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('activates another Select in one click while a Select menu is open', async () => {
    const user = userEvent.setup();
    renderGrid({ activityPreset: ACTIVITY_PRESETS.APPAREL });

    await user.click(screen.getByRole('button', { name: 'Shirt size for Ada Example: L' }));
    expect(await screen.findByRole('listbox')).toBeInTheDocument();

    const jacketButton = screen.getByRole('button', { name: 'Jacket size for Ada Example: M', hidden: true });
    document.elementsFromPoint = () => [jacketButton];
    await user.click(jacketButton);

    expect(await screen.findByRole('combobox', { name: 'Jacket size', hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  test('clears a successful optimistic seat after the roster prop updates', async () => {
    const user = userEvent.setup();
    const pair = buildPair();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <FlightDetailsGrid pairs={[pair]} onUpdate={onUpdate} flightName="Test Flight" />
    );

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));
    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    await user.clear(seat);
    await user.type(seat, '18B');
    await user.tab();

    expect(await screen.findByRole('button', { name: 'Seat for Ada Example: 18B' })).toBeInTheDocument();

    const updated = buildPair();
    updated.people[0] = { ...updated.people[0], seat: '22C' };
    rerender(<FlightDetailsGrid pairs={[updated]} onUpdate={onUpdate} flightName="Test Flight" />);

    expect(await screen.findByRole('button', { name: 'Seat for Ada Example: 22C' })).toBeInTheDocument();
  });

  test('keeps a desktop EditableField open under React Strict Mode and commits on Enter', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    render(
      <React.StrictMode>
        <FlightDetailsGrid pairs={[buildPair()]} onUpdate={onUpdate} flightName="Test Flight" />
      </React.StrictMode>
    );

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));

    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    expect(seat).toHaveFocus();
    expect(seat).toHaveValue('09E');

    await user.clear(seat);
    await user.type(seat, '11A');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { flight: { seat: '11A' } });
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Seat for Ada Example: 11A' })).toHaveFocus();
    });
  });

  test('commits a Strict Mode EditableField on blur', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    render(
      <React.StrictMode>
        <FlightDetailsGrid pairs={[buildPair()]} onUpdate={onUpdate} flightName="Test Flight" />
      </React.StrictMode>
    );

    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));
    const seat = screen.getByRole('textbox', { name: 'Veteran seat assignment' });
    expect(seat).toHaveFocus();

    await user.clear(seat);
    await user.type(seat, '15D');
    await user.tab();

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { flight: { seat: '15D' } });
    });
  });

  test('keeps read-only Ops cells as plain text', () => {
    renderGrid({ readOnly: true });

    expect(screen.getByText('09E')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Seat for Ada Example/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Bus for Ada Example' })).not.toBeInTheDocument();
  });
});
