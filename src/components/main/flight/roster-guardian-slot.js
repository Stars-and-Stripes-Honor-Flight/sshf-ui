'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { Plus as PlusIcon } from '@phosphor-icons/react/dist/ssr/Plus';

import { rosterOutlinedSemanticChipSx } from '@/components/main/flight/roster-accessible-chips';
import { rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';
import { veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';
import { PairingNotPairedIndicator, PairingPartnerIndicator } from '@/components/main/shared/pairing-status-visual';

/**
 * Shared desktop/mobile guardian slot for a roster pair.
 * Missing paired guardian (`missingPairedPerson`) is distinct from a veteran
 * who has no guardian at all.
 *
 * @param {object} props
 * @param {object} props.pair
 * @param {boolean} [props.readOnly]
 * @param {(veteran: object) => void} [props.onAddGuardian]
 */
export function RosterGuardianSlot({ pair, readOnly = false, onAddGuardian }) {
  const theme = useTheme();
  const people = Array.isArray(pair?.people) ? pair.people : [];
  const veteran = people.find((person) => person?.type === 'Veteran');
  const guardian = people.find((person) => person?.type === 'Guardian');

  if (guardian || !veteran) {
    return null;
  }

  if (pair?.missingPairedPerson) {
    return (
      <Stack spacing={0.75} sx={{ alignItems: 'flex-start', minWidth: 0, width: '100%' }}>
        <PairingPartnerIndicator partnerName="Paired guardian" />
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
          <Chip
            size="small"
            label="Missing Person"
            variant="outlined"
            sx={rosterOutlinedSemanticChipSx(theme, 'error')}
          />
          <Typography variant="body2" color="text.secondary">
            Paired guardian is not on this flight
          </Typography>
        </Stack>
      </Stack>
    );
  }

  if (!veteranHasNoGuardian(pair)) {
    return null;
  }

  const showAddGuardian = !readOnly && typeof onAddGuardian === 'function';

  return (
    <Stack
      direction="row"
      spacing={1}
      useFlexGap
      sx={{
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1,
        width: '100%',
        minWidth: 0,
      }}
    >
      <PairingNotPairedIndicator label="No guardian assigned" />
      {showAddGuardian ? (
        <Button
          startIcon={<PlusIcon size={16} />}
          size="small"
          variant="outlined"
          onClick={() => onAddGuardian(veteran)}
          sx={{
            ...TOUCH_TARGET_SX,
            flexShrink: 0,
            ...rosterOutlinedPrimarySx(theme),
          }}
        >
          Add Guardian
        </Button>
      ) : null}
    </Stack>
  );
}
