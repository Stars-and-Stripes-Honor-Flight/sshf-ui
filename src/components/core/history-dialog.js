'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Clock, X as XIcon } from '@phosphor-icons/react';

function stickyHeaderDivider(theme) {
  return `inset 0 -1px 0 0 ${theme.palette.divider}`;
}

function historyEntryTimestamp(entry) {
  if (entry?.change && entry?.id) {
    return entry.id;
  }
  return entry?.timestamp ?? null;
}

function historyEntryDetailsText(entry) {
  if (entry?.change) {
    return String(entry.change);
  }
  return entry?.details || entry?.changes || 'N/A';
}

function splitDetailsAndBy(details) {
  const text = String(details ?? '');
  const match = text.match(/^(.*?)(\sby:\s.+)$/is);
  if (!match) {
    return { body: text, byLine: null };
  }
  return { body: match[1].trimEnd(), byLine: match[2].trim() };
}

function formatHistoryDate(value) {
  if (!value) {
    return 'N/A';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }
  return date.toLocaleString();
}

function historyDateGroupLabel(value) {
  if (!value) {
    return 'Unknown date';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function groupHistoryEntries(entries) {
  const groups = [];
  const indexByLabel = new Map();

  for (const entry of entries) {
    const timestamp = historyEntryTimestamp(entry);
    const label = historyDateGroupLabel(timestamp);
    let groupIndex = indexByLabel.get(label);
    if (groupIndex == null) {
      groupIndex = groups.length;
      indexByLabel.set(label, groupIndex);
      groups.push({ label, entries: [] });
    }
    groups[groupIndex].entries.push({ entry, timestamp });
  }

  return groups;
}

function HistoryDetailsCell({ entry }) {
  const details = historyEntryDetailsText(entry);
  const { body, byLine } = splitDetailsAndBy(details);

  return (
    <Typography variant="body2" component="div" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', minWidth: 0 }}>
      {body}
      {byLine ? (
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {body ? ' ' : null}
          {byLine}
        </Box>
      ) : null}
    </Typography>
  );
}

export function HistoryDialog({ open, onClose, history, title }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const groups = React.useMemo(() => groupHistoryEntries(history ?? []), [history]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      fullScreen={fullScreen}
      PaperProps={{
        sx: { borderRadius: fullScreen ? 0 : 2 },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 'bold',
          fontSize: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Clock size={24} weight="bold" aria-hidden />
          {title} History
        </Box>
        <Button
          type="button"
          variant="outlined"
          size="small"
          onClick={onClose}
          aria-label="Close"
          startIcon={<XIcon size={18} weight="bold" aria-hidden />}
          sx={{ minHeight: 44, minWidth: 44, flexShrink: 0 }}
        >
          Close
        </Button>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        {!history || history.length === 0 ? (
          <Box
            sx={{
              py: 4,
              px: 2,
              textAlign: 'center',
              color: 'text.secondary',
            }}
          >
            <Clock size={48} weight="light" style={{ opacity: 0.3, marginBottom: 16 }} aria-hidden />
            <Typography>No history records available</Typography>
          </Box>
        ) : (
          <TableContainer sx={{ maxHeight: fullScreen ? 'calc(100vh - 88px)' : 'min(70vh, 640px)' }}>
            <Table
              stickyHeader
              size="small"
              sx={{
                borderCollapse: 'separate',
                borderSpacing: 0,
                tableLayout: 'fixed',
                width: '100%',
              }}
            >
              <TableHead>
                <TableRow>
                  <TableCell
                    sx={(theme) => ({
                      fontWeight: 700,
                      width: { xs: '36%', sm: '30%' },
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                      bgcolor: 'background.paper',
                      borderBottom: 'none',
                      boxShadow: `0 2px 6px -2px rgba(16, 24, 40, 0.18), ${stickyHeaderDivider(theme)}`,
                    })}
                  >
                    Date
                  </TableCell>
                  <TableCell
                    sx={(theme) => ({
                      fontWeight: 700,
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                      bgcolor: 'background.paper',
                      borderBottom: 'none',
                      boxShadow: `0 2px 6px -2px rgba(16, 24, 40, 0.18), ${stickyHeaderDivider(theme)}`,
                    })}
                  >
                    Details
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {groups.map((group) => (
                  <React.Fragment key={group.label}>
                    <TableRow>
                      <TableCell
                        colSpan={2}
                        sx={{
                          bgcolor: 'action.hover',
                          color: 'text.secondary',
                          fontWeight: 600,
                          typography: 'caption',
                          borderBottom: '1px solid',
                          borderColor: 'divider',
                          py: 1,
                        }}
                      >
                        {group.label}
                      </TableCell>
                    </TableRow>
                    {group.entries.map(({ entry, timestamp }, idx) => (
                      <TableRow key={`${group.label}-${idx}`} hover>
                        <TableCell sx={{ verticalAlign: 'top', overflowWrap: 'anywhere' }}>
                          {formatHistoryDate(timestamp)}
                        </TableCell>
                        <TableCell sx={{ verticalAlign: 'top', minWidth: 0 }}>
                          <HistoryDetailsCell entry={entry} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
}