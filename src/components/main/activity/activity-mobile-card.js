'use client';

import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';

import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { ActivityChangeDisplay } from '@/components/main/activity/activity-change-display';
import { dayjs } from '@/lib/dayjs';
import { paths } from '@/paths';

function RoleMark({ personType }) {
  const isVeteran = personType === 'Veteran';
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
          width: 40,
          height: 40,
          flex: '0 0 auto',
        }}
      >
        {isVeteran ? (
          <MedalMilitaryIcon size={24} color="#b5ccf6" weight="fill" aria-hidden />
        ) : (
          <UserIcon size={22} color="#ff9999" weight="regular" aria-hidden />
        )}
      </Box>
    </Tooltip>
  );
}

export function ActivityMobileCard({ activity, viewType }) {
  const formattedDate = dayjs(activity.recdate).format('MMM D, YYYY h:mm A');
  const detailUrl =
    activity.type === 'Veteran' ? paths.main.veterans.details(activity.id) : paths.main.guardians.details(activity.id);

  return (
    <Card>
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.5}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, minWidth: 0 }}>
            <RoleMark personType={activity.type} />
            <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
              <Box
                component="a"
                href={detailUrl}
                sx={(theme) => ({
                  ...gridLinkSx(theme),
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  overflowWrap: 'anywhere',
                })}
              >
                {activity.name}
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                {activity.recby}
                {' · '}
                <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                  {formattedDate}
                </Box>
              </Typography>
            </Stack>
          </Box>
          <Stack spacing={0.5} sx={{ minWidth: 0 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
              Change
            </Typography>
            <ActivityChangeDisplay change={activity.change} viewType={viewType} />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}