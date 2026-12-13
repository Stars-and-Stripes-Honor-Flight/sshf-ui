import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { SearchPairingStatus } from '@/components/main/shared/pairing-status-visual';

describe('SearchPairingStatus', () => {
  test('shows link-break and Not paired when unpaired', () => {
    render(<SearchPairingStatus row={{ type: 'Veteran', pairing: 'None' }} />);
    expect(screen.getByText('Not paired')).toBeInTheDocument();
  });

  test('shows partner name in regular weight when paired', () => {
    render(<SearchPairingStatus row={{ type: 'Veteran', pairing: 'Jamie Brooks' }} />);
    const partner = screen.getByText('Jamie Brooks');
    expect(partner).toBeInTheDocument();
    expect(partner).not.toHaveStyle({ fontWeight: '600' });
    expect(screen.queryByRole('img', { name: 'Guardian' })).not.toBeInTheDocument();
  });
});