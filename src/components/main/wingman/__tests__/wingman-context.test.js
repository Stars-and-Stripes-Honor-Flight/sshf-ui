import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { useWingman, WingmanProvider } from '@/components/main/wingman/wingman-context';

function ContextProbe() {
  const value = useWingman();
  if (!value) {
    return <p>Wingman context unavailable</p>;
  }
  return <p>{value.open ? 'Wingman open' : 'Wingman closed'}</p>;
}

describe('Wingman context', () => {
  test('useWingman does not throw when no provider is mounted', () => {
    expect(() => render(<ContextProbe />)).not.toThrow();
    expect(screen.getByText('Wingman context unavailable')).toBeInTheDocument();
  });

  test('WingmanProvider supplies a closed assistant by default', () => {
    render(
      <WingmanProvider>
        <ContextProbe />
      </WingmanProvider>
    );

    expect(screen.getByText('Wingman closed')).toBeInTheDocument();
  });
});
