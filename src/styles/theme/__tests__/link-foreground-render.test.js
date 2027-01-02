import Link from '@mui/material/Link';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';

import { createTheme } from '../create-theme';

describe('rendered link foregrounds', () => {
  const theme = createTheme({ primaryColor: 'honorFlightBlue' });

  test.each([
    ['default color', undefined, 'var(--mui-palette-primary-text)'],
    ['primary', 'primary', 'var(--mui-palette-primary-text)'],
    ['inherit', 'inherit', 'inherit'],
    ['text.primary', 'text.primary', 'var(--mui-palette-text-primary)'],
    ['secondary', 'secondary', 'var(--mui-palette-secondary-main)'],
  ])('%s keeps its intended foreground', (_label, color, expected) => {
    render(
      <ThemeProvider theme={theme}>
        <div style={{ color: 'rgb(12, 34, 56)' }}>
          <Link href="/example" aria-label="test link" {...(color === undefined ? {} : { color })}>
            Example
          </Link>
        </div>
      </ThemeProvider>
    );

    expect(getComputedStyle(screen.getByRole('link', { name: 'test link' })).color).toBe(expected);
  });
});
