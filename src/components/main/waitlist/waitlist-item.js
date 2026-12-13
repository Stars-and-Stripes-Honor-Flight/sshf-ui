'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';

import { paths } from '@/paths';
import { dayjs } from '@/lib/dayjs';
import { gridLinkColor } from '@/components/core/grid/grid-accent';
import { ConflictChip, PairingLinks, StatusChip } from '@/components/main/waitlist/waitlist-indicators';

function personLinkSx(theme) {
  return {
    color: gridLinkColor(theme),
    fontWeight: 600,
    textDecoration: 'none',
    '&:hover': { textDecoration: 'underline' },
  };
}

function PositionCell({ position, type }) {
  return (
    <Tooltip title={type === 'veterans' ? 'Veteran' : 'Guardian'} arrow placement="top">
      <Box
        sx={{
          bgcolor: 'var(--mui-palette-background-level1)',
          borderRadius: 1.5,
          flex: '0 0 auto',
          p: '4px 8px',
          textAlign: 'center',
          fontWeight: 600,
          width: 50,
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

  return (
    <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
      <Box component="a" href={detailUrl} sx={personLinkSx}>
        {entry.name}
      </Box>
      <StatusChip status={entry.status} />
    </Stack>
  );
}

function NotesCell({ entry }) {
  return <Box sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>{entry.prefs || '—'}</Box>;
}

function columnSet(type) {
  const columns = [
    {
      name: '#',
      width: '64px',
      cellSx: { width: '60px' },
      render: (entry, position) => <PositionCell position={position} type={type} />,
    },
    {
      name: 'Name',
      render: (entry) => <NameCell entry={entry} type={type} />,
    },
    {
      name: 'Age',
      render: (entry) => (entry.age !== null ? entry.age : '—'),
    },
    {
      name: 'Birth Date',
      render: (entry) => (entry.birth_date ? dayjs(entry.birth_date).format('MMM D, YYYY') : '—'),
    },
    {
      name: 'City',
      render: (entry) => entry.city,
    },
    {
      name: 'Application Date',
      render: (entry) => dayjs(entry.appdate).format('MMM D, YYYY'),
    },
  ];

  if (type === 'veterans') {
    columns.push(
      {
        name: 'Conflict',
        render: (entry) => (
          <>
            <ConflictChip vetType={entry.vet_type} />
            {!entry.vet_type && '—'}
          </>
        ),
      },
      {
        name: 'Flight Group',
        render: (entry) => entry.group || '—',
      }
    );
  }

  columns.push(
    {
      name: type === 'veterans' ? 'Guardian' : 'Veteran(s)',
      render: (entry) => <PairingLinks pairings={entry.pairings} type={type} />,
    },
    {
      name: 'Notes',
      cellSx: { maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' },
      render: (entry) => <NotesCell entry={entry} />,
    }
  );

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
        <TableCell key={column.name} sx={column.cellSx}>
          {column.render(entry, position)}
        </TableCell>
      ))}
    </TableRow>
  );
}
