'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import useMediaQuery from '@mui/material/useMediaQuery';

import { paths } from '@/paths';
import { dayjs } from '@/lib/dayjs';
import { gridLinkSx } from '@/components/core/grid/grid-accent';
import { ConflictChip, PairingLinks, StatusChip } from '@/components/main/waitlist/waitlist-indicators';

/** Dedicated Notes column only when the page is wide enough for at least 180px. */
export const WAITLIST_NOTES_COLUMN_QUERY = '(min-width:1536px)';

export function useWaitlistNotesColumn() {
  return useMediaQuery(WAITLIST_NOTES_COLUMN_QUERY);
}

const nameLinkSx = (theme) => ({
  ...gridLinkSx(theme),
  overflowWrap: 'normal',
  wordBreak: 'normal',
  whiteSpace: 'normal',
});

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

function InlineNotes({ entry }) {
  if (!entry.prefs) {
    return null;
  }
  return (
    <Box
      title={entry.prefs}
      sx={{
        color: 'text.secondary',
        typography: 'caption',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        maxWidth: '100%',
        overflowWrap: 'break-word',
        wordBreak: 'break-word',
      }}
    >
      {entry.prefs}
    </Box>
  );
}

function NameCell({ entry, type, showNotesColumn }) {
  const detailUrl =
    type === 'veterans' ? paths.main.veterans.details(entry.id) : paths.main.guardians.details(entry.id);

  return (
    <Stack spacing={0.5} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
      <Box component="a" href={detailUrl} sx={nameLinkSx}>
        {entry.name}
      </Box>
      <StatusChip status={entry.status} />
      {showNotesColumn ? null : <InlineNotes entry={entry} />}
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
  return (
    <Box
      title={entry.prefs || undefined}
      sx={{
        color: 'text.secondary',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        overflowWrap: 'break-word',
        wordBreak: 'break-word',
      }}
    >
      {entry.prefs || '—'}
    </Box>
  );
}

const cellSx = {
  px: 1,
  py: 1.25,
  overflow: 'visible',
  minWidth: 0,
  maxWidth: 'none',
  whiteSpace: 'normal',
  overflowWrap: 'normal',
  wordBreak: 'normal',
};

function columnSet(type, showNotesColumn) {
  const veteran = type === 'veterans';
  const columns = [
    {
      name: '#',
      width: showNotesColumn ? '5%' : '6%',
      cellSx,
      render: (entry, position) => <PositionCell position={position} type={type} />,
    },
    {
      name: 'Name',
      width: showNotesColumn ? (veteran ? '18%' : '25%') : veteran ? '26%' : '28%',
      cellSx: { ...cellSx, minWidth: 196 },
      render: (entry) => <NameCell entry={entry} type={type} showNotesColumn={showNotesColumn} />,
    },
    {
      name: 'Age',
      width: showNotesColumn ? '11%' : '13%',
      cellSx: { ...cellSx, minWidth: 108 },
      render: (entry) => <AgeCell entry={entry} />,
    },
    {
      name: 'City',
      width: showNotesColumn ? (veteran ? '9%' : '14%') : veteran ? '9%' : '16%',
      cellSx,
      render: (entry) => entry.city,
    },
    {
      name: 'Application Date',
      width: showNotesColumn ? '11%' : '13%',
      cellSx: { ...cellSx, minWidth: 108 },
      render: (entry) => <Box sx={{ whiteSpace: 'nowrap' }}>{dayjs(entry.appdate).format('MMM D, YYYY')}</Box>,
    },
  ];

  if (veteran) {
    columns.push(
      {
        name: 'Conflict',
        width: showNotesColumn ? '9%' : '10%',
        cellSx,
        render: (entry) => (
          <>
            <ConflictChip vetType={entry.vet_type} />
            {!entry.vet_type && '—'}
          </>
        ),
      },
      {
        name: 'Group',
        width: showNotesColumn ? '7%' : '8%',
        cellSx,
        render: (entry) => <Box sx={{ whiteSpace: 'nowrap' }}>{entry.group || '—'}</Box>,
      }
    );
  }

  columns.push({
    name: veteran ? 'Guardian' : 'Veteran(s)',
    width: showNotesColumn ? (veteran ? '12%' : '18%') : veteran ? '15%' : '24%',
    cellSx: { ...cellSx, minWidth: 120 },
    render: (entry) => <PairingLinks pairings={entry.pairings} type={type} />,
  });

  if (showNotesColumn) {
    columns.push({
      name: 'Notes',
      width: veteran ? '18%' : '16%',
      cellSx: { ...cellSx, minWidth: 180 },
      render: (entry) => <NotesCell entry={entry} />,
    });
  }

  return columns;
}

export function waitlistTableColumns(type, showNotesColumn = false) {
  return columnSet(type, showNotesColumn).map((column) => ({
    name: column.name,
    width: column.width,
    cellSx: column.cellSx,
    formatter: (row) => column.render(row.entry, row.position),
  }));
}

export function WaitlistItem({ entry, type, position }) {
  const showNotesColumn = useWaitlistNotesColumn();
  return (
    <TableRow hover>
      {columnSet(type, showNotesColumn).map((column) => (
        <TableCell key={column.name} sx={column.cellSx}>
          {column.render(entry, position)}
        </TableCell>
      ))}
    </TableRow>
  );
}
