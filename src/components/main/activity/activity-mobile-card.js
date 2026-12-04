import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { dayjs } from '@/lib/dayjs';
import { paths } from '@/paths';
import { isActivityChangeEmpty } from '@/lib/activity-change';

const getIcon = (personType) => {
  if (personType === 'Veteran') {
    return (
      <Tooltip title="Veteran" arrow placement="top">
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <MedalMilitaryIcon size="24" color="#b5ccf6" weight="fill" />
        </span>
      </Tooltip>
    );
  }
  return (
    <Tooltip title="Guardian" arrow placement="top">
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        <UserIcon size="24" color="#ff9999" weight="regular" />
      </span>
    </Tooltip>
  );
};

export function ActivityMobileCard({ activity }) {
  const formattedDate = dayjs(activity.recdate).format('MMM D, YYYY h:mm A');
  const detailUrl = activity.type === 'Veteran' 
    ? paths.main.veterans.details(activity.id)
    : paths.main.guardians.details(activity.id);
  const showChange = !isActivityChangeEmpty(activity.change);
  const typeLabel = activity.type === 'Veteran' ? 'Veteran' : 'Guardian';

  return (
    <Card>
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.5}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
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
              }}
            >
              {getIcon(activity.type)}
            </Box>
            <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
              <a 
                href={detailUrl}
                style={{
                  color: 'var(--mui-palette-primary-main)',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
              >
                {activity.name}
              </a>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {typeLabel}
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 0.5,
                  color: 'text.secondary',
                  typography: 'body2',
                  minWidth: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                <Typography
                  component="span"
                  variant="inherit"
                  color="inherit"
                  sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {activity.recby}
                </Typography>
                <Typography component="span" variant="inherit" color="inherit" sx={{ flexShrink: 0 }}>
                  {' · '}
                  {formattedDate}
                </Typography>
              </Box>
            </Stack>
          </Box>

          {showChange ? (
            <Stack spacing={0.5}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Change
              </Typography>
              <Typography variant="body2">
                {activity.change}
              </Typography>
            </Stack>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}