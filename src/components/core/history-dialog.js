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
import { Clock } from '@phosphor-icons/react/dist/ssr/Clock';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { ActivityChangeDisplay } from '@/components/main/activity/activity-change-display';
import { dayjs } from '@/lib/dayjs';

function stickyHeaderDivider(theme) {
  return `inset 0 -1px 0 0 ${theme.palette.divider}`;
}

const historyCellSx = {
  px: 1,
  py: 1.25,
  overflow: 'visible',
  minWidth: 0,
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
  wordBreak: 'normal',
  verticalAlign: 'top',
};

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

function formatHistoryDate(value) {
  if (!value) {
    return 'N/A';
  }
  const parsed = dayjs(value);
  if (!parsed.isValid()) {
    return 'N/A';
  }
  return parsed.format('MMM D, YYYY h:mm A');
}

function historyDateGroupLabel(value) {
  if (!value) {
    return 'Unknown date';
  }
  const parsed = dayjs(value);
  if (!parsed.isValid()) {
    return 'Unknown date';
  }
  return parsed.format('dddd, MMMM D, YYYY');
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

function HistoryDetailsCell({ entry, recordType }) {
  const details = historyEntryDetailsText(entry);

  return (
    <ActivityChangeDisplay
      change={details}
      viewType="modified"
      subjectType={recordType}
      showAttribution
    />
  );
}

export function HistoryDialog({ open, onClose, history, title, recordType = 'Veteran' }) {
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
      slotProps={{
        paper: {
          sx: { borderRadius: fullScreen ? 0 : 2 },
        },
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
      <DialogContent
        dividers
        sx={{
          px: { xs: 2, sm: 3 },
          pt: { xs: 1.5, sm: 2 },
          pb: { xs: 2, sm: 3 },
        }}
      >
        {!history || history.length === 0 ? (
          <Box
            sx={{
              py: 4,
              px: { xs: 1, sm: 2 },
              textAlign: 'center',
              color: 'text.secondary',
            }}
          >
            <Clock size={48} weight="light" style={{ opacity: 0.3, marginBottom: 16 }} aria-hidden />
            <Typography>No history records available</Typography>
          </Box>
        ) : (
          <Box
            data-testid="history-dialog-table-frame"
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            <TableContainer sx={{ maxHeight: fullScreen ? 'calc(100vh - 120px)' : 'min(64vh, 600px)' }}>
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
                    component="th"
                    scope="col"
                    sx={(themeArg) => ({
                      ...historyCellSx,
                      fontWeight: 700,
                      width: { xs: '34%', sm: '28%' },
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                      bgcolor: 'background.paper',
                      borderBottom: 'none',
                      boxShadow: `0 2px 6px -2px rgba(16, 24, 40, 0.18), ${stickyHeaderDivider(themeArg)}`,
                    })}
                  >
                    Date
                  </TableCell>
                  <TableCell
                    component="th"
                    scope="col"
                    sx={(themeArg) => ({
                      ...historyCellSx,
                      fontWeight: 700,
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                      bgcolor: 'background.paper',
                      borderBottom: 'none',
                      boxShadow: `0 2px 6px -2px rgba(16, 24, 40, 0.18), ${stickyHeaderDivider(themeArg)}`,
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
                          px: 1,
                        }}
                      >
                        {group.label}
                      </TableCell>
                    </TableRow>
                    {group.entries.map(({ entry, timestamp }, idx) => (
                      <TableRow key={`${group.label}-${idx}`} hover>
                        <TableCell sx={historyCellSx}>
                          <Typography variant="body2" sx={{ whiteSpace: 'normal' }}>
                            {formatHistoryDate(timestamp)}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ ...historyCellSx, minWidth: 0 }}>
                          <HistoryDetailsCell entry={entry} recordType={recordType} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
            </TableContainer>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}