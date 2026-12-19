import React from 'react';
import { screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { createTheme } from '@/styles/theme/create-theme';
import { PersonRoleMark } from '../person-role-mark';
import { renderWithTheme } from '@/test/theme-render';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

describe('PersonRoleMark', () => {
  test('paints veteran and guardian icons from theme person tokens', () => {
    renderWithTheme(<PersonRoleMark personType="Veteran" />);

    const veteran = screen.getByRole('img', { name: 'Veteran' }).querySelector('svg');
    expect(veteran.getAttribute('color') || veteran.getAttribute('fill') || veteran.style.color).toContain(
      theme.palette.person.veteran
    );
  });

  test('paints the guardian icon from the guardian person token', () => {
    renderWithTheme(<PersonRoleMark personType="Guardian" />);
    const guardian = screen.getByRole('img', { name: 'Guardian' }).querySelector('svg');
    expect(guardian.getAttribute('color') || guardian.getAttribute('fill') || guardian.style.color).toContain(
      theme.palette.person.guardian
    );
  });
});
