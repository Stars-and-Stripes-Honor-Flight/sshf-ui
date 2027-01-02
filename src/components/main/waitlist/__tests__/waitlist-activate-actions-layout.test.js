import React from 'react';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { renderWithTheme } from '@/test/theme-render';

import { WaitlistFutureStatusActivate } from '@/components/main/waitlist/waitlist-future-status-activate';

/* eslint-disable testing-library/no-node-access -- layout checks walk parent/sibling structure */

jest.mock('@/lib/api', () => ({
  api: { activateFutureStatus: jest.fn() },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

const HELPER_COPY = 'Select a Future status to enable Activate.';

function closestSharedAncestor(first, second) {
  let node = first;
  while (node && !node.contains(second)) {
    node = node.parentElement;
  }
  return node;
}

function actionButtons(row) {
  return within(row)
    .getAllByRole('button')
    .filter((button) => button.textContent === 'Cancel' || button.textContent === 'Activate');
}

async function openActivateDialog() {
  const user = userEvent.setup();
  renderWithTheme(<WaitlistFutureStatusActivate />);
  await user.click(screen.getByRole('button', { name: 'Activate Future Status' }));
  const dialog = await screen.findByRole('dialog', { name: /activate future status/i });
  return { user, dialog };
}

describe('Activate Future Status dialog actions layout (Refs #324)', () => {
  test('places Cancel immediately left of Activate on one actions row', async () => {
    const { dialog } = await openActivateDialog();
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    const activate = within(dialog).getByRole('button', { name: 'Activate' });
    const helper = within(dialog).getByText(HELPER_COPY);
    const row = closestSharedAncestor(cancel, activate);

    expect(row).toBeTruthy();
    expect(row.contains(helper)).toBe(false);
    expect(cancel.parentElement).toBe(activate.parentElement);
    expect(actionButtons(row).map((button) => button.textContent)).toEqual(['Cancel', 'Activate']);
    expect(cancel.compareDocumentPosition(activate) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('keeps the disabled helper on its own line below the button row and tied to Activate', async () => {
    const { dialog } = await openActivateDialog();
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    const activate = within(dialog).getByRole('button', { name: 'Activate' });
    const helper = within(dialog).getByText(HELPER_COPY);
    const row = closestSharedAncestor(cancel, activate);

    expect(activate).toBeDisabled();
    expect(helper).toBeVisible();
    expect(row.contains(helper)).toBe(false);
    expect(row.compareDocumentPosition(helper) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const describedBy = activate.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy)).toHaveTextContent(HELPER_COPY);
  });

  test('keeps Cancel and Activate on the same row after a Future status is selected', async () => {
    const { user, dialog } = await openActivateDialog();
    fireEvent.mouseDown(within(dialog).getByRole('combobox', { name: /future status/i }));
    const listbox = await screen.findByRole('listbox');
    await user.click(within(listbox).getByRole('option', { name: 'Future-Spring' }));

    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    const activate = within(dialog).getByRole('button', { name: 'Activate' });
    const row = closestSharedAncestor(cancel, activate);

    expect(activate).toBeEnabled();
    expect(within(dialog).queryByText(HELPER_COPY)).not.toBeInTheDocument();
    expect(cancel.parentElement).toBe(activate.parentElement);
    expect(actionButtons(row).map((button) => button.textContent)).toEqual(['Cancel', 'Activate']);
  });
});
