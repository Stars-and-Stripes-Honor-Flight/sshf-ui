'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { AirplaneTilt as AirplaneTiltIcon } from '@phosphor-icons/react/dist/ssr/AirplaneTilt';
import { LinkBreak } from '@phosphor-icons/react/dist/ssr/LinkBreak';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';

import { paths } from '@/paths';
import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { getSearchResultName } from '@/lib/search-match';
import { SearchMatchHighlight } from '@/components/main/search/search-match-highlight';

// Navigate to details page
const handleCardClick = (isVeteran, detailUrl, veteranId) => {
  if (typeof window !== 'undefined') {
    // If veteranId is present and clicking on a guardian, store it in session storage
    if (!isVeteran && veteranId) {
      sessionStorage.setItem('pairingVeteranId', veteranId);
    }
  }
};

// Status color mapping to match edit screens
const getStatusColor = (status) => {
  const colors = {
    'Active': 'success',
    'Flown': 'info',
    'Deceased': 'default',
    'Removed': 'error',
    'Future-Spring': 'warning',
    'Future-Fall': 'warning',
    'Future-PostRestriction': 'warning',
    'Copied': 'default'
  };
  return colors[status] || 'default';
};

export function SearchCardView({ rows }) {
  // Get veteranId from session storage if present (for pairing flow)
  const [veteranId, setVeteranId] = React.useState(null);
  
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedVeteranId = sessionStorage.getItem('pairingVeteranId');
      setVeteranId(storedVeteranId);
    }
  }, []);

  if (!rows || rows.length === 0) {
    return null;
  }

  return (
    <Stack spacing={2} sx={{ p: 2 }}>
      {rows.map((row) => {
        if (row.searchSectionDivider) {
          return (
            <Box
              key={row.id}
              sx={{
                width: '100%',
                px: 1.5,
                py: 1,
                backgroundColor: '#f8fafc',
                '.dark &': { backgroundColor: 'background.level1' },
                borderTop: 1,
                borderBottom: 1,
                borderColor: 'divider',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Similar matches ({row.similarCount})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Close spelling or phonetic matches
              </Typography>
            </Box>
          );
        }

        const isVeteran = row.type === "Veteran";
        const detailUrl = isVeteran
          ? paths.main.veterans.details(row.id)
          : paths.main.guardians.details(row.id);
        const name = row.searchQuery ? getSearchResultName(row) : `${row.name} ${row.lastname || ''}`.trim();
        
        // If veteranId is present and clicking on a guardian, it's already in session storage
        // (stored when navigating from veteran page or from search with veteranId)

        return (
          <Card 
            key={row.id}
            sx={{ 
              cursor: 'pointer',
              transition: 'box-shadow 0.2s',
              textDecoration: 'none',
              '&:hover': {
                boxShadow: 3
              }
            }}
            component={RouterLink}
            href={detailUrl}
            onClick={() => handleCardClick(isVeteran, detailUrl, veteranId)}
          >
            <CardContent sx={{ 
              pt: 2, 
              px: 2, 
              pb: '12px !important',
              '&:last-child': { 
                paddingBottom: '12px !important' 
              }
            }}>
              <Stack spacing={2}>
                {/* Header: Type Icon and Name */}
                <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
                  <Box
                    sx={{
                      bgcolor: 'var(--mui-palette-background-level1)',
                      borderRadius: 1.5,
                      p: '8px 12px',
                      textAlign: 'center',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {isVeteran ? (
                      <MedalMilitaryIcon size="40" color="#b5ccf6" weight="fill" />
                    ) : (
                      <UserIcon size="32" color="#ff9999" weight="regular" />
                    )}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 600, 
                        color: 'primary.main',
                        textDecoration: 'none',
                        overflowWrap: 'anywhere',
                        '.dark &': { color: 'primary.300' },
                      }}
                    >
                      {row.searchMatch === 'exact' ? (
                        <SearchMatchHighlight
                          text={name}
                          query={row.searchQuery}
                          searchType={row.searchType}
                        />
                      ) : name}
                      {row.searchMatch === 'similar' ? (
                        <Chip
                          label="Similar"
                          size="small"
                          variant="outlined"
                          sx={{ ml: 1, color: 'text.secondary', borderColor: 'divider', fontWeight: 500 }}
                        />
                      ) : null}
                    </Typography>
                    {row.phone ? (
                      <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                        {row.searchMatch === 'exact' && row.searchType === 'phone' ? (
                          <SearchMatchHighlight
                            text={row.phone}
                            query={row.searchQuery}
                            searchType="phone"
                          />
                        ) : row.phone}
                      </Typography>
                    ) : null}
                  </Box>
                </Stack>

                {/* Status, Flight, Pairing, and App Date */}
                <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 0 }}>
                  {/* Left Column: Status, Flight and Pairing */}
                  <Stack spacing={1} sx={{ flex: 1 }}>
                    {/* Status Chip */}
                    <Chip
                      label={row.status || 'No Status'}
                      color={getStatusColor(row.status)}
                      size="small"
                      sx={{
                        borderRadius: 1,
                        fontWeight: 'medium',
                        alignSelf: 'flex-start'
                      }}
                    />
                    {/* Flight Chip */}
                    <Chip 
                      icon={
                        <AirplaneTiltIcon 
                          color={row.flight !== "None" ? "var(--mui-palette-success-main)" : "var(--mui-palette-warning-main)"} 
                          weight="fill" 
                        />
                      }
                      label={formatFlightNameForDisplay(row.flight)}
                      size="small"
                      variant="outlined"
                      sx={{ alignSelf: 'flex-start' }}
                    />
                    {/* Pairing */}
                    {row.pairing === "None" || !row.pairing ? (
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <LinkBreak color="var(--mui-palette-warning-main)" weight="regular" size={18} />
                        <Typography variant='body2'>
                          {row.type === "Veteran" ? "No Guardian Paired" : "No Veterans Paired"}
                        </Typography>
                      </Stack>
                    ) : (
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Users color="var(--mui-palette-success-main)" weight="fill" size={18} />
                        <Typography variant='body2'>{row.pairing}</Typography>
                      </Stack>
                    )}
                  </Stack>

                  {/* Right Column: Application Date */}
                  {row.appdate && (
                    <Box
                      sx={{
                        bgcolor: 'var(--mui-palette-background-level1)',
                        borderRadius: 1.5,
                        flex: '0 0 auto',
                        p: '2px 12px',
                        textAlign: 'center',
                      }}
                    >
                      <Typography variant="body2">{dayjs(row.appdate).format('MMM').toUpperCase()}</Typography>
                      <Typography variant="h6">{dayjs(row.appdate).format('DD')} </Typography>
                      <Typography variant="caption">{dayjs(row.appdate).format('YY')}</Typography>
                    </Box>
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        );
      })}
    </Stack>
  );
}

