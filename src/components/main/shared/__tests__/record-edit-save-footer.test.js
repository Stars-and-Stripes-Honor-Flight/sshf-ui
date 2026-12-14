import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { renderWithTheme } from '@/test/theme-render';

import { RecordEditSaveFooter } from '../record-edit-save-footer';

function renderFooter(props = {}) {
  return renderWithTheme(
    <RecordEditSaveFooter onCancel={jest.fn()} saveDisabledReason="" {...props} />
  );
}

describe('RecordEditSaveFooter', () => {
  test('keeps Cancel and Save Changes in a fixed bar', () => {
    renderFooter();

    const bar = screen.getByRole('region', { name: 'Save changes' });
    expect(getComputedStyle(bar).position).toMatch(/^(fixed|sticky)$/);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Back to Top' })).not.toBeInTheDocument();
  });

  test('shows Saving... and disables Save when a save is in progress', () => {
    renderFooter({ saving: true, saveDisabled: true });

    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });

  test('calls onCancel from Cancel', async () => {
    const user = userEvent.setup();
    const onCancel = jest.fn();
    renderFooter({ onCancel });

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  test('scrolls to the top from Back to Top', async () => {
    const user = userEvent.setup();
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    renderFooter({ showBackToTop: true });

    await user.click(screen.getByRole('button', { name: 'Back to Top' }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollTo.mockRestore();
  });

  test('renders a leading action, such as copy, on the left of the bar', () => {
    renderFooter({
      leading: <button type="button">Copy to New Guardian</button>,
    });

    const bar = screen.getByRole('region', { name: 'Save changes' });
    expect(bar).toHaveTextContent('Copy to New Guardian');
    expect(screen.getByRole('button', { name: 'Copy to New Guardian' })).toBeEnabled();
  });
});
