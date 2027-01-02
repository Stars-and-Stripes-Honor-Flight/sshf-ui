import React from 'react';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { renderWithTheme, responsiveToken } from '@/test/theme-render';

import { WaitlistFutureStatusActivate } from '@/components/main/waitlist/waitlist-future-status-activate';

/* eslint-disable testing-library/no-node-access -- layout checks walk parent/sibling structure */

jest.mock('@/lib/api', () => ({
  api: { activateFutureStatus: jest.fn() },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

const HELPER_COPY = 'Select a Future status to enable Activate.';
const RIGHT_JUSTIFY = ['flex-end', 'end', 'right'];

function closestSharedAncestor(first, second) {
  let node = first;
  while (node && !node.contains(second)) {
    node = node.parentElement;
  }
  return node;
}

function declaredOrComputed(element, name, computedValue) {
  const token = responsiveToken(element, name);
  return token.md ?? token.sm ?? token.xs ?? computedValue;
}

function isFlexSpacer(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) {
    return false;
  }
  if (within(node).queryAllByRole('button').length > 0) {
    return false;
  }
  if ((node.textContent ?? '').trim() !== '') {
    return false;
  }
  const grow = Number.parseFloat(declaredOrComputed(node, 'flexGrow', getComputedStyle(node).flexGrow));
  const flex = String(declaredOrComputed(node, 'flex', getComputedStyle(node).flex) ?? '');
  return (Number.isFinite(grow) && grow > 0) || /^(1|auto)\b/.test(flex.trim());
}

function isRightAlignedActions(row, cancel) {
  const justify = declaredOrComputed(row, 'justifyContent', getComputedStyle(row).justifyContent);
  if (RIGHT_JUSTIFY.includes(justify)) {
    return true;
  }
  const marginLeft = declaredOrComputed(cancel, 'marginLeft', getComputedStyle(cancel).marginLeft);
  if (marginLeft === 'auto') {
    return true;
  }
  let sibling = cancel.previousElementSibling;
  while (sibling) {
    if (isFlexSpacer(sibling)) {
      return true;
    }
    sibling = sibling.previousElementSibling;
  }
  return false;
}

function stacksVertically(node) {
  const display = declaredOrComputed(node, 'display', getComputedStyle(node).display);
  const direction = declaredOrComputed(node, 'flexDirection', getComputedStyle(node).flexDirection);
  if (!display || display === 'block' || display === 'flow-root') {
    return true;
  }
  return /flex/.test(display) && direction === 'column';
}

function disabledHelper(dialog) {
  const helperText = within(dialog).getByText(HELPER_COPY);
  const formHelper = helperText.closest('.MuiFormHelperText-root');
  return formHelper ?? helperText;
}

function assertCancelActivateRow(dialog) {
  const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
  const activate = within(dialog).getByRole('button', { name: 'Activate' });
  const row = closestSharedAncestor(cancel, activate);

  expect(row).toBeTruthy();
  expect(cancel.nextElementSibling).toBe(activate);
  expect(getComputedStyle(row).display).toMatch(/flex/);
  expect(['row', '']).toContain(getComputedStyle(row).flexDirection);
  expect(isRightAlignedActions(row, cancel)).toBe(true);

  return { cancel, activate, row };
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
    const { row } = assertCancelActivateRow(dialog);
    const helper = disabledHelper(dialog);

    expect(row.contains(helper)).toBe(false);
  });

  test('keeps the disabled helper on its own line below the button row and tied to Activate', async () => {
    const { dialog } = await openActivateDialog();
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    const activate = within(dialog).getByRole('button', { name: 'Activate' });
    const helper = disabledHelper(dialog);
    const row = closestSharedAncestor(cancel, activate);
    const helperStack = closestSharedAncestor(row, helper);

    expect(activate).toBeDisabled();
    expect(helper).toBeVisible();
    expect(helperStack).toBeTruthy();
    expect(stacksVertically(helperStack)).toBe(true);
    expect(row.contains(helper)).toBe(false);
    expect(row.compareDocumentPosition(helper) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const describedBy = activate.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const helperHost = helper.id ? helper : helper.closest('[id]');
    expect(describedBy.split(/\s+/)).toContain(helperHost.id);
    expect(document.getElementById(helperHost.id)).toHaveTextContent(HELPER_COPY);
  });

  test('keeps Cancel and Activate on the same row after a Future status is selected', async () => {
    const { user, dialog } = await openActivateDialog();
    fireEvent.mouseDown(within(dialog).getByRole('combobox', { name: /future status/i }));
    const listbox = await screen.findByRole('listbox');
    await user.click(within(listbox).getByRole('option', { name: 'Future-Spring' }));

    const { activate } = assertCancelActivateRow(dialog);

    expect(activate).toBeEnabled();
    expect(within(dialog).queryByText(HELPER_COPY)).not.toBeInTheDocument();
  });
});
