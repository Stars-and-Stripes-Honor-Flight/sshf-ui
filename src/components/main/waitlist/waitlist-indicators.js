import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';

import { paths } from '@/paths';
import { gridLinkSx } from '@/components/core/grid/grid-accent';

// Dark text on a tinted fill. Each pair is above 4.5:1 (teal 7.5, amber 6.9, red 6.9),
// in both themes, because the contrast is between the label and the chip.
const FUTURE_STATUS_CHIPS = {
  'Future-Spring': { bgcolor: '#99f6e4', color: '#134e4a' },
  'Future-Fall': { bgcolor: '#fed7aa', color: '#7c2d12' },
  'Future-PostRestriction': { bgcolor: '#fecaca', color: '#7f1d1d' },
};

// Soft color coding per conflict era; unlisted eras render neutral
const CONFLICT_CHIP_STYLES = {
  WWII: { bgcolor: '#fdf0c2', color: '#7a5d00' },
  Korea: { bgcolor: '#d6e4ff', color: '#1d4ed8' },
  Vietnam: { bgcolor: '#d8f3dc', color: '#1b6e3c' },
};

export function StatusChip({ status }) {
  if (!status || status === 'Active') {
    return null;
  }
  const tone = FUTURE_STATUS_CHIPS[status] || { bgcolor: 'action.selected', color: 'text.primary' };
  return (
    <Chip
      label={status}
      size="small"
      sx={{
        height: 'auto',
        maxWidth: 'none',
        fontWeight: 600,
        '&&': {
          bgcolor: tone.bgcolor,
          color: tone.color,
        },
        '& .MuiChip-label': {
          color: tone.color,
          whiteSpace: 'nowrap',
          overflow: 'visible',
          textOverflow: 'clip',
        },
      }}
    />
  );
}

export function ConflictChip({ vetType }) {
  if (!vetType) {
    return null;
  }
  const style = CONFLICT_CHIP_STYLES[vetType];
  return (
    <Chip
      label={vetType}
      size="small"
      sx={{
        fontWeight: 500,
        maxWidth: '100%',
        height: 'auto',
        ...(style || {}),
        '& .MuiChip-label': {
          whiteSpace: 'nowrap',
          overflow: 'visible',
          textOverflow: 'clip',
          overflowWrap: 'normal',
          wordBreak: 'normal',
        },
      }}
    />
  );
}

export function PairingLinks({ pairings, type, touchTarget = false }) {
  if (!pairings || pairings.length === 0) {
    return '—';
  }

  // Veterans pair with guardians and vice versa
  const detailPath = type === 'veterans' ? paths.main.guardians.details : paths.main.veterans.details;

  return pairings.map((pairing, index) => (
    <span key={`${pairing.id}-${index}`}>
      {index > 0 && ', '}
      {pairing.id ? (
        <Box
          component="a"
          href={detailPath(pairing.id)}
          sx={(theme) => ({
            ...gridLinkSx(theme),
            overflowWrap: 'normal',
            wordBreak: 'normal',
            whiteSpace: 'normal',
            ...(touchTarget
              ? {
                  minHeight: 44,
                  display: 'inline-flex',
                  alignItems: 'center',
                }
              : null),
          })}
        >
          {pairing.name}
        </Box>
      ) : (
        pairing.name
      )}
    </span>
  ));
}
