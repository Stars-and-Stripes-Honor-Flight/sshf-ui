import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';

import { gridLinkSx } from '@/components/core/grid/grid-accent';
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

function ActivityRoleMark({ type }) {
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
          <ActivityRoleMark type={row.type} />
          <Box
            component="a"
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
          </Box>
        </Stack>
      ),
    },
    {
      name: 'Change',
      width: '34%',
      cellSx,
      formatter: (row) => <ActivityChangeDisplay change={row.change} viewType={viewType} />,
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