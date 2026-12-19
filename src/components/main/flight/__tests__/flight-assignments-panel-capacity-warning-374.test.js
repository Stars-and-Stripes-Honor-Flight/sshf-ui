import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { FlightAssignmentsPanel } from '../flight-assignments-panel';
import { toast } from '@/components/core/toaster';

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

const baseProps = {
  assignmentData: {
    counts: {
      veterans: 20,
      guardians: 18,
      veteransConfirmed: 10,
      guardiansConfirmed: 8,
      remaining: 10,
    },
  },
  pairs: [],
  canManageFlights: true,
  canWriteRecords: true,
  isCompleted: false,
  showAddAssignmentDialog: true,
  onOpenAddAssignment: jest.fn(),
  onCloseAddAssignment: jest.fn(),
  assignmentCount: '3',
  onAssignmentCountChange: jest.fn(),
  addingAssignments: false,
  onAddAssignments: jest.fn(),
  showBusMismatchDialog: false,
  onPreviewBusMismatchFixes: jest.fn(),
  onCloseBusMismatchDialog: jest.fn(),
  busMismatchFixes: [],
  onApplyBusMismatchFixes: jest.fn(),
  fixingBusMismatches: false,
};

describe('FlightAssignmentsPanel capacity warning (#374)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('adds veterans immediately when the load is at most half of remaining capacity', async () => {
    const user = userEvent.setup();
    const onAddAssignments = jest.fn();

    render(
      <FlightAssignmentsPanel
        {...baseProps}
        assignmentCount="5"
        onAddAssignments={onAddAssignments}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(onAddAssignments).toHaveBeenCalledWith(5);
    expect(screen.queryByRole('dialog', { name: 'Large waitlist load' })).not.toBeInTheDocument();
  });

  test('shows a warning dialog when the load exceeds half of remaining capacity', async () => {
    const user = userEvent.setup();
    const onAddAssignments = jest.fn();

    render(
      <FlightAssignmentsPanel
        {...baseProps}
        assignmentCount="6"
        onAddAssignments={onAddAssignments}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(onAddAssignments).not.toHaveBeenCalled();
    const warning = await screen.findByRole('dialog', { name: 'Large waitlist load' });
    expect(warning).toHaveTextContent('add 6 veterans');
    expect(warning).toHaveTextContent('10 open seats');
    expect(screen.getByRole('button', { name: 'Continue anyway' })).toBeInTheDocument();
  });

  test('Continue anyway proceeds with the pending count', async () => {
    const user = userEvent.setup();
    const onAddAssignments = jest.fn();

    render(
      <FlightAssignmentsPanel
        {...baseProps}
        assignmentCount="6"
        onAddAssignments={onAddAssignments}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.click(await screen.findByRole('button', { name: 'Continue anyway' }));

    expect(onAddAssignments).toHaveBeenCalledWith(6);
  });

  test('Cancel closes the warning without calling the API handler', async () => {
    const user = userEvent.setup();
    const onAddAssignments = jest.fn();

    render(
      <FlightAssignmentsPanel
        {...baseProps}
        assignmentCount="6"
        onAddAssignments={onAddAssignments}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add' }));
    const warning = await screen.findByRole('dialog', { name: 'Large waitlist load' });
    await user.click(within(warning).getByRole('button', { name: 'Cancel' }));

    expect(onAddAssignments).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Large waitlist load' })).not.toBeInTheDocument();
  });

  test('warns when remaining capacity is zero and the user attempts any load', async () => {
    const user = userEvent.setup();
    const onAddAssignments = jest.fn();

    render(
      <FlightAssignmentsPanel
        {...baseProps}
        assignmentData={{
          counts: {
            ...baseProps.assignmentData.counts,
            remaining: 0,
          },
        }}
        assignmentCount="1"
        onAddAssignments={onAddAssignments}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(onAddAssignments).not.toHaveBeenCalled();
    expect(await screen.findByRole('dialog', { name: 'Large waitlist load' })).toBeInTheDocument();
  });

  test('shows a toast for invalid counts without opening the warning dialog', async () => {
    const user = userEvent.setup();
    const onAddAssignments = jest.fn();

    render(
      <FlightAssignmentsPanel
        {...baseProps}
        assignmentCount="0"
        onAddAssignments={onAddAssignments}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(toast.error).toHaveBeenCalledWith('Please enter a valid number between 1 and 100');
    expect(onAddAssignments).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Large waitlist load' })).not.toBeInTheDocument();
  });
});