import * as React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { SplitLayout } from '../split-layout';

describe('SplitLayout', () => {
  test('fills the viewport height on desktop', () => {
    render(
      <SplitLayout>
        <div>Sign-in content</div>
      </SplitLayout>
    );

    expect(screen.getByTestId('split-layout')).toHaveStyle({ minHeight: '100vh' });
  });

  test('shows the SSHF brand hero and service emblems', () => {
    render(
      <SplitLayout>
        <div>Sign-in content</div>
      </SplitLayout>
    );

    expect(screen.getByText('Honoring all who served')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Serving those who served' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Air Force Logo' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Army Logo' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Coast Guard Logo' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Marines Logo' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Navy Logo' })).toBeInTheDocument();
  });
});
