'use client';

import RouterLink from 'next/link';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';

import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { SearchMatchHighlight } from '@/components/main/search/search-match-highlight';
import { DateTile } from '@/components/core/date-tile';
import { personIconColor } from '@/lib/person-icon-color';
import { useTheme } from '@mui/material/styles';
import {
  SearchFlightChip,
  SearchStatusChip,
  rememberGuardianPairing,
  searchDetailHref,
  searchPersonName,
} from '@/components/main/search/search-columns';
import { SearchPairingStatus } from '@/components/main/shared/pairing-status-visual';

function DetailField({ label, children }) {
  return (
    <Stack spacing={0.25} sx={{ minWidth: 0 }}>
      <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', letterSpacing: '0.04em' }}>
        {label}
      </Typography>
      <Typography variant="body2" component="div" sx={{ overflowWrap: 'normal', wordBreak: 'normal' }}>
        {children}
      </Typography>
    </Stack>
  );
}

export function SearchSimilarDivider({ count }) {
  return (
    <Box
      sx={(theme) => ({
        px: 1.5,
        py: 1,
        borderTop: 1,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: theme.palette.mode === 'dark' ? 'background.level1' : 'action.hover',
      })}
    >
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        Similar matches ({count})
      </Typography>
      <Typography variant="caption" color="text.secondary">
        Close spelling or phonetic matches
      </Typography>
    </Box>
  );
}

export function SearchResultCard({ row }) {
  const theme = useTheme();
  const isVeteran = row.type === 'Veteran';
  const name = searchPersonName(row);
  const highlighted = row.searchMatch === 'exact';
  const phone = row.phone || '—';
  const highlightPhone = row.searchMatch === 'exact' && row.searchType === 'phone';
  return (
    <Card
      component={RouterLink}
      href={searchDetailHref(row)}
      onClick={() => rememberGuardianPairing(row)}
      variant="outlined"
      sx={{
        minWidth: 0,
        cursor: 'pointer',
        textDecoration: 'none',
        color: 'inherit',
        transition: 'box-shadow 0.2s',
        '&:hover': {
          boxShadow: 3,
        },
      }}
    >
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
            <Box
              component="span"
              role="img"
              aria-label={isVeteran ? 'Veteran' : 'Guardian'}
              sx={{
                bgcolor: 'var(--mui-palette-background-level1)',
                borderRadius: 1.5,
                width: 40,
                height: 40,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flex: '0 0 auto',
              }}
            >
              {isVeteran ? (
                <MedalMilitaryIcon size={22} color={personIconColor(theme, 'veteran')} weight="fill" aria-hidden />
              ) : (
                <UserIcon size={20} color={personIconColor(theme, 'guardian')} weight="regular" aria-hidden />
              )}
            </Box>
            <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between', minWidth: 0 }}>
                <Typography
                  component="span"
                  sx={(theme) => ({
                    ...gridLinkSx(theme),
                    fontSize: '1rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    overflowWrap: 'normal',
                    wordBreak: 'normal',
                    whiteSpace: 'normal',
                  })}
                >
                  {highlighted ? (
                    <SearchMatchHighlight text={name} query={row.searchQuery} searchType={row.searchType} />
                  ) : (
                    name
                  )}
                </Typography>
                <SearchStatusChip status={row.status} />
              </Stack>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="body2" color="text.secondary">
                  {row.type || '—'}
                </Typography>
                <SearchPairingStatus row={row} />
                {row.searchMatch === 'similar' ? (
                  <Chip
                    label="Similar"
                    size="small"
                    variant="outlined"
                    sx={{ color: 'text.secondary', borderColor: 'divider', fontWeight: 500 }}
                  />
                ) : null}
              </Stack>
            </Stack>
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, minWidth: 0 }}>
            <DetailField label="Flight">
              <SearchFlightChip flight={row.flight} />
            </DetailField>
            <DetailField label="City">{row.city || '—'}</DetailField>
            <DetailField label="Phone">
              {highlightPhone ? (
                <SearchMatchHighlight text={phone} query={row.searchQuery} searchType="phone" />
              ) : (
                phone
              )}
            </DetailField>
            <DetailField label="App date">
              <DateTile value={row.appdate} />
            </DetailField>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
