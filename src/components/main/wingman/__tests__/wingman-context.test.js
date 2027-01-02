import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { useWingman, WingmanProvider } from '@/components/main/wingman/wingman-context';

function ContextProbe() {
  const value = useWingman();
  const closed = !value || value.open !== true;
  return <p>{closed ? 'Wingman closed' : 'Wingman open'}</p>;
}

function OpenFlagProbe() {
  const value = useWingman();
  return <p>{value?.open === false ? 'open is false' : 'open is not false'}</p>;
}

describe('Wingman context', () => {
  test('useWingman does not throw when no provider is mounted', () => {
    expect(() => render(<ContextProbe />)).not.toThrow();
    expect(screen.getByText('Wingman closed')).toBeInTheDocument();
  });

  test('WingmanProvider supplies a closed assistant by default', () => {
    render(
      <WingmanProvider>
        <OpenFlagProbe />
      </WingmanProvider>
    );

    expect(screen.getByText('open is false')).toBeInTheDocument();
  });
});
