import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { paths } from '@/paths';
import { dayjs } from '@/lib/dayjs';
import { DateTile } from '@/components/core/date-tile';
import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { PersonRoleMark } from '@/components/main/shared/person-role-mark';
import { ConflictChip, PairingLinks, StatusChip } from '@/components/main/waitlist/waitlist-indicators';

function DetailField({ label, children }) {
  return (
    <Stack spacing={0.25} sx={{ flex: 1 }}>
      <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="body2" component="div">
        {children}
      </Typography>
    </Stack>
  );
}

export function WaitlistMobileCard({ entry, type, position }) {
  const detailUrl =
    type === 'veterans' ? paths.main.veterans.details(entry.id) : paths.main.guardians.details(entry.id);

  const birthDate = entry.birth_date ? dayjs(entry.birth_date).format('MMM D, YYYY') : '—';

  return (
    <Card>
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Stack spacing={2}>
          {/* Header with position and name */}
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
            <Tooltip title={type === 'veterans' ? 'Veteran' : 'Guardian'} arrow placement="top">
              <Box
                sx={{
                  bgcolor: 'var(--mui-palette-background-level1)',
                  borderRadius: 1.5,
                  p: '4px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 40,
                  minHeight: 40,
                  fontWeight: 600,
                }}
              >
                {position}
              </Box>
            </Tooltip>
            <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                <PersonRoleMark personType={type === 'veterans' ? 'Veteran' : 'Guardian'} size="lg" />
                <Box
                  component="a"
                  href={detailUrl}
                  sx={(theme) => ({
                    ...gridLinkSx(theme),
                    fontSize: '0.95rem',
                    minHeight: 44,
                    display: 'inline-flex',
                    alignItems: 'center',
                    minWidth: 0,
                  })}
                >
                  {entry.name}
                </Box>
              </Stack>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {entry.city}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                <StatusChip status={entry.status} />
                {type === 'veterans' && <ConflictChip vetType={entry.vet_type} />}
              </Box>
            </Stack>
          </Box>

          <Divider />

          {/* Details rows */}
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <DetailField label="Age">{entry.age !== null ? entry.age : '—'}</DetailField>
              <DetailField label="Birth Date">{birthDate}</DetailField>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <DetailField label="Application Date">
                <DateTile value={entry.appdate} />
              </DetailField>
              {type === 'veterans' && <DetailField label="Group">{entry.group || '—'}</DetailField>}
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <DetailField label={type === 'veterans' ? 'Guardian' : 'Veteran(s)'}>
                <PairingLinks pairings={entry.pairings} type={type} touchTarget />
              </DetailField>
            </Box>
          </Stack>

          {/* Notes if present */}
          {entry.prefs && (
            <>
              <Divider />
              <Stack spacing={0.5}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  Notes
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontSize: '0.8125rem',
                    lineHeight: 1.45,
                    color: 'text.secondary',
                    overflowWrap: 'anywhere',
                    wordBreak: 'normal',
                    whiteSpace: 'normal',
                  }}
                >
                  {entry.prefs}
                </Typography>
              </Stack>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
