import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';

const SIZES = {
  md: { box: 32, veteran: 20, guardian: 18 },
  lg: { box: 40, veteran: 24, guardian: 22 },
};

/**
 * Veteran / Guardian role icon used on Search, Waitlist, and Activity grids.
 */
export function PersonRoleMark({ personType, size = 'md' }) {
  const isVeteran = personType === 'Veteran' || personType === 'veterans';
  const label = isVeteran ? 'Veteran' : 'Guardian';
  const dims = SIZES[size] ?? SIZES.md;

  return (
    <Tooltip title={label} arrow placement="top">
      <Box
        component="span"
        role="img"
        aria-label={label}
        sx={{
          bgcolor: 'var(--mui-palette-background-level1)',
          borderRadius: 1.5,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: dims.box,
          height: dims.box,
          flex: '0 0 auto',
        }}
      >
        {isVeteran ? (
          <MedalMilitaryIcon size={dims.veteran} color="#b5ccf6" weight="fill" aria-hidden />
        ) : (
          <UserIcon size={dims.guardian} color="#ff9999" weight="regular" aria-hidden />
        )}
      </Box>
    </Tooltip>
  );
}