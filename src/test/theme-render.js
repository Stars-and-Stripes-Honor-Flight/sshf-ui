import React from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';

import { createTheme } from '@/styles/theme/create-theme';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

export function renderWithTheme(ui) {
  return render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
}

/** Read an sx / theme CSS variable. This is the declared token, not a laid-out pixel size. */
export function cssToken(element, name) {
  return element.ownerDocument.defaultView.getComputedStyle(element).getPropertyValue(name).trim();
}
