'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';

import { paths } from '@/paths';
import { dayjs } from '@/lib/dayjs';
import { DateTile } from '@/components/core/date-tile';
import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { PersonRoleMark } from '@/components/main/shared/person-role-mark';
import { ConflictChip, PairingLinks, StatusChip } from '@/components/main/waitlist/waitlist-indicators';

const nameLinkSx = (theme) => ({
  ...gridLinkSx(theme),
  overflowWrap: 'normal',
  wordBreak: 'normal',
  whiteSpace: 'normal',
});

const cellSx = {
  px: 1,
  py: 1.25,
  overflow: 'visible',
  minWidth: 0,
  maxWidth: 'none',
  whiteSpace: 'normal',
  overflowWrap: 'normal',
  wordBreak: 'normal',
  verticalAlign: 'top',
};

const VETERAN_WIDTHS = {
  '#': '4%',
  Name: '16%',
  Age: '9%',
  City: '8%',
  applicationDate: '12%',
  Conflict: '14%',
  Group: '7%',
  Guardian: '8%',
  Notes: '22%',
};

const GUARDIAN_WIDTHS = {
  '#': '5%',
  Name: '19%',
  Age: '7%',
  City: '12%',
  applicationDate: '13%',
  'Veteran(s)': '18%',
  Notes: '26%',
};

function PositionCell({ position, type }) {
  return (
    <Tooltip title={type === 'veterans' ? 'Veteran' : 'Guardian'} arrow placement="top">
      <Box
        sx={{
          bgcolor: 'var(--mui-palette-background-level1)',
          borderRadius: 1.5,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 600,
          minWidth: 28,
          px: 0.75,
          py: 0.5,
        }}
      >
        {position}
      </Box>
    </Tooltip>
  );
}

function NameCell({ entry, type }) {
  const detailUrl =
    type === 'veterans' ? paths.main.veterans.details(entry.id) : paths.main.guardians.details(entry.id);
  const personType = type === 'veterans' ? 'Veteran' : 'Guardian';

  return (
    <Stack spacing={0.5} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
        <PersonRoleMark personType={personType} />
        <Box component="a" href={detailUrl} sx={nameLinkSx}>
          {entry.name}
        </Box>
      </Stack>
      <StatusChip status={entry.status} />
    </Stack>
  );
}

function AgeCell({ entry }) {
  const birthDate = entry.birth_date ? dayjs(entry.birth_date).format('MMM D, YYYY') : '—';
  return (
    <Stack spacing={0.25}>
      <Box>{entry.age !== null ? entry.age : '—'}</Box>
      <Box sx={{ color: 'text.secondary', typography: 'caption', whiteSpace: 'nowrap' }}>{birthDate}</Box>
    </Stack>
  );
}

function NotesCell({ entry }) {
  if (!entry.prefs) {
    return '—';
  }
  return (
    <Box
      sx={{
        fontSize: '0.8125rem',
        lineHeight: 1.45,
        color: 'text.secondary',
        overflowWrap: 'normal',
        wordBreak: 'normal',
        whiteSpace: 'normal',
      }}
    >
      {entry.prefs}
    </Box>
  );
}

function ConflictCell({ entry }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center', minWidth: 0, maxWidth: '100%' }}>
      <Box sx={{ minWidth: 0, maxWidth: '100%' }}>
        <ConflictChip vetType={entry.vet_type} />
      </Box>
      {!entry.vet_type ? '—' : null}
    </Box>
  );
}

function columnSet(type) {
  const veteran = type === 'veterans';
  const widths = veteran ? VETERAN_WIDTHS : GUARDIAN_WIDTHS;

  const columns = [
    {
      name: '#',
      width: widths['#'],
      cellSx,
      render: (entry, position) => <PositionCell position={position} type={type} />,
    },
    {
      name: 'Name',
      width: widths.Name,
      cellSx: { ...cellSx, minWidth: veteran ? 160 : 168 },
      render: (entry) => <NameCell entry={entry} type={type} />,
    },
    {
      name: 'Age',
      width: widths.Age,
      cellSx: { ...cellSx, minWidth: 72 },
      render: (entry) => <AgeCell entry={entry} />,
    },
    {
      name: 'City',
      width: widths.City,
      cellSx,
      render: (entry) => entry.city,
    },
    {
      id: 'applicationDate',
      name: 'Applied',
      width: widths.applicationDate,
      cellSx,
      render: (entry) => <DateTile value={entry.appdate} />,
    },
  ];

  if (veteran) {
    columns.push(
      {
        name: 'Conflict',
        width: widths.Conflict,
        cellSx: { ...cellSx, minWidth: 120 },
        render: (entry) => <ConflictCell entry={entry} />,
      },
      {
        name: 'Group',
        width: widths.Group,
        cellSx,
        render: (entry) => <Box sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{entry.group || '—'}</Box>,
      }
    );
  }

  columns.push({
    name: veteran ? 'Guardian' : 'Veteran(s)',
    width: veteran ? widths.Guardian : widths['Veteran(s)'],
    cellSx: { ...cellSx, minWidth: 108 },
    render: (entry) => <PairingLinks pairings={entry.pairings} type={type} />,
  });

  columns.push({
    name: 'Notes',
    width: widths.Notes,
    cellSx: { ...cellSx, minWidth: 240 },
    render: (entry) => <NotesCell entry={entry} />,
  });

  return columns;
}

export function waitlistTableColumns(type) {
  return columnSet(type).map((column) => ({
    name: column.name,
    width: column.width,
    cellSx: column.cellSx,
    formatter: (row) => column.render(row.entry, row.position),
  }));
}

export function WaitlistItem({ entry, type, position }) {
  return (
    <TableRow hover>
      {columnSet(type).map((column) => (
        <TableCell key={column.id ?? column.name} sx={column.cellSx}>
          {column.render(entry, position)}
        </TableCell>
      ))}
    </TableRow>
  );
}