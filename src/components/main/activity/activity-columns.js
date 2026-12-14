import Link from 'next/link';
import MuiLink from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { PersonRoleMark } from '@/components/main/shared/person-role-mark';
import { ActivityChangeDisplay } from '@/components/main/activity/activity-change-display';
import { dayjs } from '@/lib/dayjs';
import { paths } from '@/paths';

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

function activityDetailHref(activity) {
  if (activity?.type === 'Veteran') {
    return paths.main.veterans.details(activity.id);
  }
  return paths.main.guardians.details(activity.id);
}

export function activityTableColumns(viewType) {
  return [
    {
      name: 'Name',
      width: '22%',
      cellSx,
      formatter: (row) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <PersonRoleMark personType={row.type} />
          <MuiLink
            component={Link}
            href={activityDetailHref(row)}
            sx={(theme) => ({
              ...gridLinkSx(theme),
              overflowWrap: 'normal',
              wordBreak: 'normal',
              whiteSpace: 'normal',
              minWidth: 0,
            })}
          >
            {row.name}
          </MuiLink>
        </Stack>
      ),
    },
    {
      name: 'Change',
      width: '34%',
      cellSx,
      formatter: (row) => (
        <ActivityChangeDisplay change={row.change} viewType={viewType} subjectType={row.type} />
      ),
    },
    {
      name: 'Changed By',
      width: '22%',
      cellSx,
      formatter: (row) => (
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
          {row.recby || '—'}
        </Typography>
      ),
    },
    {
      name: 'Date/Time',
      width: '22%',
      cellSx,
      formatter: (row) => (
        <Typography variant="body2" sx={{ whiteSpace: 'normal' }}>
          {dayjs(row.recdate).format('MMM D, YYYY h:mm A')}
        </Typography>
      ),
    },
  ];
}