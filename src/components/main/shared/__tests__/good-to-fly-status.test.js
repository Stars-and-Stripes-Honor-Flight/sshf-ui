import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { GoodToFlyStatus } from '@/components/main/shared/good-to-fly-status';

const incompleteVeteran = {
  medical: {},
  address: {},
  emergency_contact: {},
  guardian: {},
};

describe('GoodToFlyStatus rows', () => {
  test('a missing requirement with a section is a button that scrolls there', async () => {
    const user = userEvent.setup();
    const onScrollToSection = jest.fn();

    render(<GoodToFlyStatus data={incompleteVeteran} onScrollToSection={onScrollToSection} />);

    const medical = screen.getByRole('button', { name: /medical form not completed/i });
    await user.click(medical);

    expect(onScrollToSection).toHaveBeenCalledWith('medical-section');
  });
});
