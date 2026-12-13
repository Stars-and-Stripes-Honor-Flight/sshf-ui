'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';

import { paths } from '@/paths';
import { dayjs } from '@/lib/dayjs';
import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { ConflictChip, PairingLinks, StatusChip } from '@/components/main/waitlist/waitlist-indicators';

function personLinkSx(theme) {
  return {
    ...gridLinkSx(theme),
    overflowWrap: 'anywhere',
    wordBreak: 'break-word',
  };
}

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
  return (
    <Box
      sx={{
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}
    >
      {entry.prefs || '—'}
    </Box>
  );
}

const compactCellSx = {
  px: 1,
  py: 1.25,
  overflow: 'hidden',
  minWidth: 0,
  maxWidth: 'none',
};

const dateCellSx = {
  ...compactCellSx,
  whiteSpace: 'nowrap',
};

function columnSet(type) {
  const columns = [
    {
      name: '#',
      width: '7%',
      cellSx: compactCellSx,
      render: (entry, position) => <PositionCell position={position} type={type} />,
    },
    {
      name: 'Name',
      width: type === 'veterans' ? '14%' : '17%',
      cellSx: compactCellSx,
      render: (entry) => <NameCell entry={entry} type={type} />,
    },
    {
      name: 'Age',
      width: '6%',
      cellSx: compactCellSx,
      render: (entry) => (entry.age !== null ? entry.age : '—'),
    },
    {
      name: 'Birth Date',
      width: '14%',
      cellSx: dateCellSx,
      render: (entry) => (entry.birth_date ? dayjs(entry.birth_date).format('MMM D, YYYY') : '—'),
    },
    {
      name: 'City',
      width: type === 'veterans' ? '11%' : '14%',
      cellSx: compactCellSx,
      render: (entry) => entry.city,
    },
    {
      name: 'Application Date',
      width: '14%',
      cellSx: dateCellSx,
      render: (entry) => dayjs(entry.appdate).format('MMM D, YYYY'),
    },
  ];

  if (type === 'veterans') {
    columns.push(
      {
        name: 'Conflict',
        width: '11%',
        cellSx: compactCellSx,
        render: (entry) => (
          <>
            <ConflictChip vetType={entry.vet_type} />
            {!entry.vet_type && '—'}
          </>
        ),
      },
      {
        name: 'Flight Group',
        width: '8%',
        cellSx: { ...compactCellSx, whiteSpace: 'nowrap' },
        render: (entry) => entry.group || '—',
      }
    );
  }

  columns.push(
    {
      name: type === 'veterans' ? 'Guardian' : 'Veteran(s)',
      width: type === 'veterans' ? '9%' : '14%',
      cellSx: compactCellSx,
      render: (entry) => <PairingLinks pairings={entry.pairings} type={type} />,
    },
    {
      name: 'Notes',
      width: type === 'veterans' ? '6%' : '14%',
      cellSx: {
        ...compactCellSx,
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
      },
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
