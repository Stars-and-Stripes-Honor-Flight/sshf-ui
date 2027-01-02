import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { WaitlistFutureStatusActivate } from '@/components/main/waitlist/waitlist-future-status-activate';
import { createTheme } from '@/styles/theme/create-theme';

jest.mock('@/lib/api', () => ({
  api: { activateFutureStatus: jest.fn() },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

function renderActivate(mode) {
  localStorage.clear();
  return render(
    <ThemeProvider theme={theme} defaultMode={mode} storageWindow={null}>
      <WaitlistFutureStatusActivate />
    </ThemeProvider>
  );
}

function expectDisabledSecondaryLabel(control, mode) {
  expect(control.disabled || control.getAttribute('aria-disabled') === 'true').toBeTruthy();
  const color = getComputedStyle(control).color.trim();
  const resolvedSecondary = getComputedStyle(document.documentElement)
    .getPropertyValue('--mui-palette-text-secondary')
    .trim();
  const resolvedRgb = mode === 'dark' ? 'rgb(159, 166, 173)' : 'rgb(102, 112, 133)';
  expect(resolvedSecondary).toBeTruthy();
  expect(['var(--mui-palette-text-secondary)', resolvedSecondary, resolvedRgb, theme.palette.text.secondary]).toContain(
    color
  );
}

describe('Disabled Activate contrast (#332)', () => {
  test.each(['light', 'dark'])(
    'uses text.secondary for the disabled Activate label in %s mode and keeps the button disabled',
    async (mode) => {
      const user = userEvent.setup();
      renderActivate(mode);

      await user.click(screen.getByRole('button', { name: 'Activate Future Status' }));
      const dialog = await screen.findByRole('dialog', { name: /activate future status/i });
      const activate = within(dialog).getByRole('button', { name: 'Activate' });

      expect(document.documentElement).toHaveClass(mode);
      expectDisabledSecondaryLabel(activate, mode);
    }
  );
});
