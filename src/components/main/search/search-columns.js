import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { AirplaneTilt as AirplaneTiltIcon } from '@phosphor-icons/react/dist/ssr/AirplaneTilt';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { XCircle as XCircleIcon } from '@phosphor-icons/react/dist/ssr/XCircle';

import { DateTile } from '@/components/core/date-tile';
import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { SearchMatchHighlight } from '@/components/main/search/search-match-highlight';
import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { getSearchResultName } from '@/lib/search-match';
import { paths } from '@/paths';

// Dark text on a tinted fill, same pairs as the waitlist future-status chips.
// Each pair is above 4.5:1 between the label and the chip, in both themes.
const SEARCH_STATUS_CHIPS = {
  Active: { bgcolor: '#dcfce7', color: '#14532d' },
  Flown: { bgcolor: '#dbeafe', color: '#1e3a8a' },
  Deceased: { bgcolor: '#e5e7eb', color: '#1f2937' },
  Removed: { bgcolor: '#fecaca', color: '#7f1d1d' },
  'Future-Spring': { bgcolor: '#99f6e4', color: '#134e4a' },
  'Future-Fall': { bgcolor: '#fed7aa', color: '#7c2d12' },
  'Future-PostRestriction': { bgcolor: '#fecaca', color: '#7f1d1d' },
  Copied: { bgcolor: '#e5e7eb', color: '#1f2937' },
};

const cellSx = {
  px: 1,
  py: 1.25,
  overflow: 'visible',
  minWidth: 0,
  maxWidth: 'none',
  whiteSpace: 'normal',
  overflowWrap: 'normal',
  wordBreak: 'normal',
  verticalAlign: 'middle',
};

const nameLinkSx = (theme) => ({
  ...gridLinkSx(theme),
  overflowWrap: 'normal',
  wordBreak: 'normal',
  whiteSpace: 'normal',
  minWidth: 0,
});

export function searchPersonName(row) {
  return getSearchResultName(row) || row?.name || '—';
}

export function searchDetailHref(row) {
  if (row?.type === 'Veteran') {
    return paths.main.veterans.details(row.id);
  }
  return paths.main.guardians.details(row.id);
}

export function searchFlightLabel(flight) {
  if (!flight || flight === 'None') {
    return 'Not assigned';
  }
  return formatFlightNameForDisplay(flight);
}

const searchFlightChipSx = {
  maxWidth: '100%',
  height: 'auto',
  '& .MuiChip-label': {
    fontSize: '0.75rem',
    lineHeight: 1.33,
    whiteSpace: 'normal',
    overflowWrap: 'normal',
    wordBreak: 'normal',
  },
  '& .MuiChip-icon': {
    marginLeft: '6px',
  },
};

export function SearchFlightChip({ flight }) {
  const hasFlight = Boolean(flight && flight !== 'None');
  const label = formatFlightNameForDisplay(flight);
  const icon = hasFlight ? (
    <AirplaneTiltIcon color="var(--mui-palette-success-main)" weight="fill" aria-hidden />
  ) : (
    <XCircleIcon color="var(--mui-palette-warning-main)" weight="fill" aria-hidden />
  );

  return <Chip icon={icon} label={label} size="small" variant="outlined" sx={searchFlightChipSx} />;
}

export function searchPairingLabel(row) {
  if (!row?.pairing || row.pairing === 'None') {
    return 'Unpaired';
  }
  return `Paired with ${row.pairing}`;
}

export function formatSearchAppDate(value) {
  if (!value) {
    return '—';
  }
  const parsed = dayjs(value);
  if (!parsed.isValid()) {
    return '—';
  }
  return parsed.format('MMM D, YYYY');
}

export function SearchAppDateTile({ value }) {
  return <DateTile value={value} />;
}

export function rememberGuardianPairing(row) {
  if (row?.type === 'Veteran' || typeof window === 'undefined') {
    return;
  }
  const veteranId = sessionStorage.getItem('pairingVeteranId');
  if (veteranId) {
    sessionStorage.setItem('pairingVeteranId', veteranId);
  }
}

export function SearchStatusChip({ status }) {
  const label = status || 'No status';
  const tone = SEARCH_STATUS_CHIPS[status] || { bgcolor: 'action.selected', color: 'text.primary' };
  return (
    <Chip
      label={label}
      size="small"
      sx={{
        height: 'auto',
        maxWidth: '100%',
        fontWeight: 600,
        '&&': {
          bgcolor: tone.bgcolor,
          color: tone.color,
        },
        '& .MuiChip-label': {
          color: tone.color,
          whiteSpace: 'normal',
          overflow: 'visible',
          textOverflow: 'clip',
          overflowWrap: 'normal',
          wordBreak: 'normal',
        },
      }}
    />
  );
}

function RoleMark({ type }) {
  const isVeteran = type === 'Veteran';
  const label = isVeteran ? 'Veteran' : 'Guardian';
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
          width: 32,
          height: 32,
          flex: '0 0 auto',
        }}
      >
        {isVeteran ? (
          <MedalMilitaryIcon size={20} color="#b5ccf6" weight="fill" aria-hidden />
        ) : (
          <UserIcon size={18} color="#ff9999" weight="regular" aria-hidden />
        )}
      </Box>
    </Tooltip>
  );
}

function NameCell({ row }) {
  const name = searchPersonName(row);
  const highlighted = row.searchMatch === 'exact';
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <RoleMark type={row.type} />
      <Stack spacing={0.25} sx={{ minWidth: 0, alignItems: 'flex-start' }}>
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
          <Box
            component="a"
            href={searchDetailHref(row)}
            onClick={() => rememberGuardianPairing(row)}
            sx={nameLinkSx}
          >
            {highlighted ? (
              <SearchMatchHighlight text={name} query={row.searchQuery} searchType={row.searchType} />
            ) : (
              name
            )}
          </Box>
          {row.searchMatch === 'similar' ? (
            <Chip
              label="Similar"
              size="small"
              variant="outlined"
              sx={{ color: 'text.secondary', borderColor: 'divider', fontWeight: 500 }}
            />
          ) : null}
        </Stack>
        <Typography
          variant="caption"
          sx={{ color: 'text.secondary', overflowWrap: 'normal', wordBreak: 'normal', whiteSpace: 'normal' }}
        >
          {searchPairingLabel(row)}
        </Typography>
      </Stack>
    </Stack>
  );
}

function PhoneCell({ row }) {
  const phone = row.phone || '—';
  const highlight = row.searchMatch === 'exact' && row.searchType === 'phone';
  return (
    <Typography variant="body2" sx={{ overflowWrap: 'normal', wordBreak: 'normal', whiteSpace: 'normal' }}>
      {highlight ? <SearchMatchHighlight text={phone} query={row.searchQuery} searchType="phone" /> : phone}
    </Typography>
  );
}

export const searchColumns = [
  {
    name: 'Name',
    width: '22%',
    cellSx,
    formatter: (row) => <NameCell row={row} />,
  },
  {
    name: 'Status',
    width: '17%',
    cellSx,
    formatter: (row) => <SearchStatusChip status={row.status} />,
  },
  {
    name: 'Flight',
    width: '14%',
    cellSx,
    formatter: (row) => <SearchFlightChip flight={row.flight} />,
  },
  {
    name: 'City',
    width: '12%',
    cellSx,
    formatter: (row) => row.city || '—',
  },
  {
    name: 'Phone',
    width: '18%',
    cellSx,
    formatter: (row) => <PhoneCell row={row} />,
  },
  {
    name: 'App date',
    width: '17%',
    cellSx: { ...cellSx, verticalAlign: 'middle' },
    formatter: (row) => <SearchAppDateTile value={row.appdate} />,
  },
];
