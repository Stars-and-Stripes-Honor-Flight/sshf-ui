'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

function personName(person) {
  if (!person) {
    return 'Unknown';
  }
  return `${person.name_first ?? ''} ${person.name_last ?? ''}`.trim() || 'Unknown';
}

function buildMismatchRows(pairs) {
  return pairs
    .filter((pair) => pair.busMismatch)
    .map((pair) => {
      const veteran = pair.people.find((p) => p.type === 'Veteran');
      const guardian = pair.people.find((p) => p.type === 'Guardian');
      return {
        pairId: pair.pairId,
        veteranName: personName(veteran),
        veteranBus: veteran?.bus || 'N/A',
        guardianName: personName(guardian),
        guardianBus: guardian?.bus || 'N/A',
      };
    });
}

export function FlightAssignmentsPanel({
  assignmentData,
  pairs,
  canManageFlights,
  canWriteRecords,
  isCompleted,
  showAddAssignmentDialog,
  onOpenAddAssignment,
  onCloseAddAssignment,
  assignmentCount,
  onAssignmentCountChange,
  addingAssignments,
  onAddAssignments,
  showBusMismatchDialog,
  onPreviewBusMismatchFixes,
  onCloseBusMismatchDialog,
  busMismatchFixes,
  onApplyBusMismatchFixes,
  fixingBusMismatches,
}) {
  const mismatchRows = React.useMemo(() => buildMismatchRows(pairs), [pairs]);
  const hasBusMismatch = mismatchRows.length > 0;

  return (
    <Stack spacing={2}>
      {assignmentData ? (
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Assignments
                </Typography>
                {canManageFlights ? (
                  <Tooltip title={isCompleted ? 'Flight is completed' : ''} placement="top">
                    <span>
                      <Button
                        variant="contained"
                        size="small"
                        disabled={isCompleted}
                        onClick={() => {
                          if (!isCompleted) {
                            onOpenAddAssignment();
                          }
                        }}
                      >
                        Add Veterans from Waitlist
                      </Button>
                    </span>
                  </Tooltip>
                ) : null}
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexWrap: 'wrap' }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Veterans Assigned
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {assignmentData.counts.veterans}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Guardians Assigned
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {assignmentData.counts.guardians}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Confirmed
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {assignmentData.counts.veteransConfirmed} vet + {assignmentData.counts.guardiansConfirmed} guard
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Remaining Capacity
                  </Typography>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 600,
                      color:
                        assignmentData.counts.remaining > 0
                          ? 'var(--mui-palette-success-main)'
                          : 'var(--mui-palette-error-main)',
                    }}
                  >
                    {assignmentData.counts.remaining}
                  </Typography>
                </Box>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
            >
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Bus Check
                </Typography>
                {hasBusMismatch ? (
                  <Chip
                    label={`${mismatchRows.length} mismatches`}
                    color="warning"
                    size="small"
                    sx={{ fontWeight: 600 }}
                  />
                ) : null}
              </Stack>
              {canWriteRecords && hasBusMismatch ? (
                <Button variant="outlined" color="warning" onClick={onPreviewBusMismatchFixes}>
                  Fix Bus Mismatches
                </Button>
              ) : null}
            </Stack>
            {hasBusMismatch ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Veteran</TableCell>
                      <TableCell>Veteran bus</TableCell>
                      <TableCell>Guardian</TableCell>
                      <TableCell>Guardian bus</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {mismatchRows.map((row) => (
                      <TableRow key={row.pairId}>
                        <TableCell>{row.veteranName}</TableCell>
                        <TableCell>{row.veteranBus}</TableCell>
                        <TableCell>{row.guardianName}</TableCell>
                        <TableCell>{row.guardianBus}</TableCell>
                        <TableCell>
                          <Chip label="Bus mismatch" color="warning" size="small" variant="outlined" />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Every paired veteran and guardian is on the same bus.
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={showAddAssignmentDialog} onClose={() => !addingAssignments && onCloseAddAssignment()}>
        <DialogTitle>Add Veterans from Waitlist</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter the number of veterans to add from the waitlist (1-100).
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="Number of Veterans"
            type="number"
            value={assignmentCount}
            onChange={(e) => onAssignmentCountChange(e.target.value)}
            inputProps={{ min: 1, max: 100 }}
            disabled={addingAssignments}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onCloseAddAssignment} disabled={addingAssignments}>
            Cancel
          </Button>
          <Button onClick={onAddAssignments} variant="contained" disabled={addingAssignments}>
            {addingAssignments ? 'Adding...' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={showBusMismatchDialog}
        onClose={() => !fixingBusMismatches && onCloseBusMismatchDialog()}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Fix Bus Mismatches</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {busMismatchFixes.length > 0 ? (
            <Stack spacing={2}>
              <Alert severity="info">
                This will reassign {busMismatchFixes.length} pair{busMismatchFixes.length !== 1 ? 's' : ''} to match
                bus assignments.
              </Alert>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                Changes to be made:
              </Typography>
              <Box sx={{ maxHeight: 300, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}>
                <Stack spacing={2}>
                  {busMismatchFixes.map((fix, index) => (
                    <Box
                      key={fix.pairId}
                      sx={{ pb: 1.5, '&:not(:last-child)': { borderBottom: '1px solid', borderColor: 'divider' } }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                        Pair {index + 1}: {fix.veteranName} & {fix.guardianName}
                      </Typography>
                      <Stack spacing={0.5} sx={{ ml: 2, fontSize: '0.875rem' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="caption" color="text.secondary">
                            Veteran Bus:
                          </Typography>
                          <Typography variant="caption">
                            {fix.currentVeteranBus} → {fix.newBus}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="caption" color="text.secondary">
                            Guardian Bus:
                          </Typography>
                          <Typography variant="caption">
                            {fix.currentGuardianBus} → {fix.newBus}
                          </Typography>
                        </Box>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No bus mismatches found to fix.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onCloseBusMismatchDialog} disabled={fixingBusMismatches}>
            Cancel
          </Button>
          {busMismatchFixes.length > 0 ? (
            <Button onClick={onApplyBusMismatchFixes} variant="contained" color="warning" disabled={fixingBusMismatches}>
              {fixingBusMismatches ? 'Fixing...' : 'Apply Fixes'}
            </Button>
          ) : null}
        </DialogActions>
      </Dialog>
    </Stack>
  );
}