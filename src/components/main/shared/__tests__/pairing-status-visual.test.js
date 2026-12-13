import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { SearchPairingStatus } from '@/components/main/shared/pairing-status-visual';

describe('SearchPairingStatus', () => {
  test('shows link-break and Not paired when unpaired', () => {
    render(<SearchPairingStatus row={{ type: 'Veteran', pairing: 'None' }} />);
    expect(screen.getByText('Not paired')).toBeInTheDocument();
  });

  test('shows partner name when paired', () => {
    render(<SearchPairingStatus row={{ type: 'Veteran', pairing: 'Jamie Brooks' }} />);
    expect(screen.getByText('Jamie Brooks')).toBeInTheDocument();
  });
});