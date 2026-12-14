'use client';

import Link from 'next/link';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import MuiLink from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { PersonRoleMark } from '@/components/main/shared/person-role-mark';

import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { ActivityChangeDisplay } from '@/components/main/activity/activity-change-display';
import { dayjs } from '@/lib/dayjs';
import { paths } from '@/paths';

export function ActivityMobileCard({ activity, viewType }) {
  const formattedDate = dayjs(activity.recdate).format('MMM D, YYYY h:mm A');
  const detailUrl =
    activity.type === 'Veteran' ? paths.main.veterans.details(activity.id) : paths.main.guardians.details(activity.id);

  return (
    <Card>
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.5}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, minWidth: 0 }}>
            <PersonRoleMark personType={activity.type} size="lg" />
            <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
              <MuiLink
                component={Link}
                href={detailUrl}
                sx={(theme) => ({
                  ...gridLinkSx(theme),
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  overflowWrap: 'anywhere',
                })}
              >
                {activity.name}
              </MuiLink>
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
            <ActivityChangeDisplay change={activity.change} viewType={viewType} subjectType={activity.type} />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}