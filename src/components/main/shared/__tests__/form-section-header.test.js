import React from 'react';
import { screen } from '@testing-library/react';
import Button from '@mui/material/Button';
import { Phone } from '@phosphor-icons/react/dist/ssr/Phone';
import '@testing-library/jest-dom';

import { FormSectionHeader } from '../form-section-header';
import { renderWithTheme, responsiveToken } from '@/test/theme-render';

describe('FormSectionHeader (#351)', () => {
  test('renders icon and title without actions', () => {
    renderWithTheme(<FormSectionHeader icon={Phone} title="Emergency Contact" />);

    expect(screen.getByRole('heading', { name: 'Emergency Contact' })).toBeInTheDocument();
  });

  test('renders optional actions slot when provided', () => {
    renderWithTheme(
      <FormSectionHeader
        icon={Phone}
        title="Emergency Contact"
        actions={
          <Button type="button" variant="outlined" size="small">
            Copy Veteran Address
          </Button>
        }
      />
    );

    expect(screen.getByRole('heading', { name: 'Emergency Contact' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy Veteran Address' })).toBeInTheDocument();
  });

  test('wraps header actions cleanly on narrow mobile viewports', () => {
    const { container } = renderWithTheme(
      <FormSectionHeader
        icon={Phone}
        title="Alternate Contact"
        actions={
          <Button type="button" variant="outlined" size="small">
            Copy Veteran Address
          </Button>
        }
      />
    );

    const headerRow = container.firstChild;
    const flexWrap = responsiveToken(headerRow, 'flexWrap').xs;
    const flexDirection = responsiveToken(headerRow, 'flexDirection').xs;

    expect(flexWrap === 'wrap' || flexDirection === 'column').toBe(true);
  });
});
