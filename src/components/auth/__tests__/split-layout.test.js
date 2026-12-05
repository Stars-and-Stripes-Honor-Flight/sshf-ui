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

    const content = screen.getByText('Sign-in content');
    const layout = content.parentElement?.parentElement?.parentElement?.parentElement;
    expect(layout).toBeInTheDocument();
    expect(layout).toHaveStyle({ minHeight: '100vh' });
  });
});
