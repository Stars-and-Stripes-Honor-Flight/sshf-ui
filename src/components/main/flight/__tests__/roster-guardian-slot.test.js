/**
 * Shared roster guardian slot.
 *
 * A veteran whose paired guardian is not on this flight (`missingPairedPerson`)
 * shows the Missing Person state and does not offer Add Guardian. A veteran
 * with no guardian at all still shows "No guardian assigned" and Add Guardian.
 * People in these fixtures are fictional.
 */
import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { emotionCss, renderWithTheme } from '@/test/theme-render';

import { compositeHex, contrastRatio, meetsWcagAa } from '@/lib/color-contrast';
import { rosterOutlinedSemanticChipSx } from '@/components/main/flight/roster-accessible-chips';
import { ROSTER_DARK_PRIMARY } from '@/components/main/flight/roster-accessible-primary';
import { honorFlightBlue, nevada, redOrange } from '@/styles/theme/colors';
import { createTheme } from '@/styles/theme/create-theme';

import { RosterGuardianSlot } from '../roster-guardian-slot';

function veteran(overrides = {}) {
  return {
    type: 'Veteran',
    id: 'vet-sage',
    name_first: 'Sage',
    name_last: 'Testerly',
    bus: 'Alpha4',
    seat: '05C',
    confirmed: true,
    nofly: false,
    ...overrides,
  };
}

function guardian(overrides = {}) {
  return {
    type: 'Guardian',
    id: 'grd-jamie',
    name_first: 'Jamie',
    name_last: 'Testcase',
    bus: 'Alpha4',
    seat: '04B',
    confirmed: true,
    nofly: false,
    ...overrides,
  };
}

function missingGuardianPair(overrides = {}) {
  return {
    pairId: 'pair-missing',
    busMismatch: false,
    missingPairedPerson: true,
    people: [veteran()],
    ...overrides,
  };
}

function unpairedPair(overrides = {}) {
  return {
    pairId: 'pair-unpaired',
    busMismatch: false,
    missingPairedPerson: false,
    people: [veteran({ id: 'vet-rowan', name_first: 'Rowan', name_last: 'Mockridge' })],
    ...overrides,
  };
}

function pairedPair() {
  return {
    pairId: 'pair-ready',
    busMismatch: false,
    missingPairedPerson: false,
    people: [veteran({ id: 'vet-finley', name_first: 'Finley', name_last: 'Demoson' }), guardian()],
  };
}

function chipCss(element) {
  return emotionCss(element)
    .map((rule) => rule.text)
    .join('\n');
}

describe('RosterGuardianSlot (#376)', () => {
  test('shows the Missing Person state when the paired guardian is not on this flight', () => {
    render(<RosterGuardianSlot pair={missingGuardianPair()} onAddGuardian={jest.fn()} />);

    expect(screen.getByText('Paired guardian')).toBeInTheDocument();
    expect(screen.getByText('Missing Person')).toBeInTheDocument();
    expect(screen.getByText('Paired guardian is not on this flight')).toBeInTheDocument();
    expect(screen.queryByText('No guardian assigned')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('does not offer Add Guardian or a move action for a missing paired guardian', () => {
    render(<RosterGuardianSlot pair={missingGuardianPair()} onAddGuardian={jest.fn()} />);

    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Move guardian/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /View veteran/i })).not.toBeInTheDocument();
  });

  test('shows No guardian assigned and Add Guardian when the veteran has no guardian', async () => {
    const user = userEvent.setup();
    const onAddGuardian = jest.fn();
    const pair = unpairedPair();

    render(<RosterGuardianSlot pair={pair} onAddGuardian={onAddGuardian} />);

    expect(screen.getByText('No guardian assigned')).toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
    expect(screen.queryByText('Missing Person')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Guardian' }));
    expect(onAddGuardian).toHaveBeenCalledTimes(1);
    expect(onAddGuardian).toHaveBeenCalledWith(pair.people[0]);
  });

  test('hides Add Guardian in read-only mode but still shows No guardian assigned', () => {
    render(<RosterGuardianSlot pair={unpairedPair()} readOnly onAddGuardian={jest.fn()} />);

    expect(screen.getByText('No guardian assigned')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('renders nothing when the guardian is on this flight', () => {
    const { container } = render(<RosterGuardianSlot pair={pairedPair()} onAddGuardian={jest.fn()} />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText('No guardian assigned')).not.toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
  });

  test('renders nothing for a guardian-only crew row', () => {
    const { container } = render(
      <RosterGuardianSlot
        pair={{
          pairId: 'crew-1',
          busMismatch: false,
          missingPairedPerson: false,
          people: [guardian({ id: 'grd-crew', name_first: 'Casey', name_last: 'Crew' })],
        }}
        onAddGuardian={jest.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  test('does not invent a reverse missing-veteran slot when only the guardian is on the flight', () => {
    const { container } = render(
      <RosterGuardianSlot
        pair={{
          pairId: 'pair-missing-vet',
          busMismatch: false,
          missingPairedPerson: true,
          people: [guardian()],
        }}
        onAddGuardian={jest.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
  });

  test('renders nothing when both the veteran and the guardian are missing', () => {
    const { container } = render(
      <RosterGuardianSlot
        pair={{
          pairId: 'pair-both-missing',
          busMismatch: false,
          missingPairedPerson: true,
          people: [],
        }}
        onAddGuardian={jest.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText('Missing Person')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('renders nothing for a null pair or a pair with missing people', () => {
    const { container: nullContainer } = render(<RosterGuardianSlot pair={null} onAddGuardian={jest.fn()} />);
    expect(nullContainer).toBeEmptyDOMElement();

    const { container: missingPeople } = render(
      <RosterGuardianSlot
        pair={{
          pairId: 'pair-no-people',
          busMismatch: false,
          missingPairedPerson: true,
        }}
        onAddGuardian={jest.fn()}
      />
    );
    expect(missingPeople).toBeEmptyDOMElement();
  });

  test('Missing Person chip meets 4.5:1 light-mode contrast with the roster semantic error color', () => {
    const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });
    renderWithTheme(<RosterGuardianSlot pair={missingGuardianPair()} onAddGuardian={jest.fn()} />);

    const chip = screen.getByText('Missing Person').closest('.MuiChip-root');
    const expected = rosterOutlinedSemanticChipSx(theme, 'error').color;
    const chipFill = compositeHex(theme.palette.error.main, '#ffffff', 0.1);
    const tintedRow = compositeHex(theme.palette.error.main, '#ffffff', 0.06);
    const css = chipCss(chip);

    expect(expected).toBe(redOrange[700]);
    expect(css).toContain(redOrange[700]);
    expect(meetsWcagAa(contrastRatio(expected, '#ffffff'))).toBe(true);
    expect(meetsWcagAa(contrastRatio(expected, chipFill))).toBe(true);
    expect(meetsWcagAa(contrastRatio(expected, tintedRow))).toBe(true);
  });

  test('Add Guardian uses a visible dark-mode focus outline', () => {
    const darkTheme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });
    localStorage.clear();
    render(
      <ThemeProvider theme={darkTheme} defaultMode="dark" storageWindow={null}>
        <RosterGuardianSlot pair={unpairedPair()} onAddGuardian={jest.fn()} />
      </ThemeProvider>
    );

    const button = screen.getByRole('button', { name: 'Add Guardian' });
    const focusCss = emotionCss(button)
      .map((rule) => rule.text)
      .filter((text) => text.includes('focus-visible'))
      .join('\n');

    expect(contrastRatio(honorFlightBlue[600], nevada[900])).toBeLessThan(3);
    expect(focusCss).toContain('focus-visible');
    expect(focusCss).toContain(ROSTER_DARK_PRIMARY);
    expect(focusCss).not.toContain('var(--mui-palette-primary-main)');
    expect(meetsWcagAa(contrastRatio(ROSTER_DARK_PRIMARY, nevada[900]), { largeText: true })).toBe(true);
  });
});
