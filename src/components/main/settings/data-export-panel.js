'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import { alpha } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Database as DatabaseIcon } from '@phosphor-icons/react/dist/ssr/Database';
import { DownloadSimple as DownloadSimpleIcon } from '@phosphor-icons/react/dist/ssr/DownloadSimple';
import { ShieldWarning as ShieldWarningIcon } from '@phosphor-icons/react/dist/ssr/ShieldWarning';
import { Warning as WarningIcon } from '@phosphor-icons/react/dist/ssr/Warning';

import { paths } from '@/paths';
import { downloadFullDataExport, formatFullExportError } from '@/lib/exports';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { RouterTextLink } from '@/components/core/router-link';

const REASON_MIN_LENGTH = 8;
const REASON_MAX_LENGTH = 500;

export function DataExportPanel() {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [reason, setReason] = React.useState('');
  const [acknowledged, setAcknowledged] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState(null);
  const [completion, setCompletion] = React.useState(null);

  const leaveGuard = useUnsavedChanges({
    isDirty: isExporting,
    onNavigate: () => {},
  });

  const trimmedLength = reason.trim().length;
  const reasonValid = trimmedLength >= REASON_MIN_LENGTH && reason.length <= REASON_MAX_LENGTH;
  const canConfirm = reasonValid && acknowledged && !isExporting;

  const handleOpenDialog = () => {
    setExportError(null);
    setConfirmOpen(true);
  };

  const handleCloseDialog = () => {
    if (isExporting) {
      return;
    }
    setConfirmOpen(false);
    setExportError(null);
  };

  const handleConfirmExport = async () => {
    if (!canConfirm) {
      return;
    }

    setExportError(null);
    setCompletion(null);
    setIsExporting(true);

    try {
      const result = await downloadFullDataExport({ reason: reason.trim() });
      setCompletion(result);
      setConfirmOpen(false);
      setReason('');
      setAcknowledged(false);
    } catch (error) {
      setExportError(formatFullExportError(error));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <React.Fragment>
      <Card variant="outlined">
        <CardHeader
          avatar={
            <Avatar sx={{ '--Avatar-size': '40px' }}>
              <DatabaseIcon fontSize="var(--Icon-fontSize)" aria-hidden />
            </Avatar>
          }
          title="Full Data Portability Export"
        />
        <CardContent>
          <Stack spacing={3}>
            <Typography variant="body1" color="text.secondary">
              Use this tool only as a last-resort platform migration or archival export of the full logistics database.
              For routine flight rosters, call center lists, and operational summaries, visit{' '}
              <RouterTextLink href={paths.main.reports}>Reports</RouterTextLink>.
            </Typography>

            <Alert
              severity="warning"
              icon={<ShieldWarningIcon size={22} weight="bold" aria-hidden />}
              sx={(theme) => ({
                bgcolor: alpha(theme.palette.warning.main, theme.palette.mode === 'dark' ? 0.14 : 0.08),
                border: `1px solid ${alpha(theme.palette.warning.main, 0.35)}`,
                color: 'text.primary',
              })}
            >
              <Stack spacing={1.5}>
                <Typography component="p" variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Sensitive unencrypted archive
                </Typography>
                <Typography variant="body2">
                  The downloaded ZIP archive is <strong>unencrypted</strong> and contains sensitive personal information
                  for all veterans and guardians. Losing control of this file poses a serious data-exposure risk.
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                  <Typography component="li" variant="body2">
                    Store only in approved, access-controlled storage such as the SSHF shared Google Drive.
                  </Typography>
                  <Typography component="li" variant="body2">
                    Do not email the file or copy it to personal devices or USB drives.
                  </Typography>
                  <Typography component="li" variant="body2">
                    Delete local copies as soon as the archive is safely transferred.
                  </Typography>
                </Box>
                <Typography variant="body2">
                  Running this export is <strong>logged for security purposes</strong>, including your account, the
                  timestamp, and your reason.
                </Typography>
              </Stack>
            </Alert>

            {completion ? (
              <Alert
                severity="success"
                sx={(theme) => ({
                  bgcolor: alpha(theme.palette.success.main, theme.palette.mode === 'dark' ? 0.14 : 0.08),
                  border: `1px solid ${alpha(theme.palette.success.main, 0.35)}`,
                  color: 'text.primary',
                })}
              >
                <Stack spacing={0.5}>
                  <Typography component="p" variant="subtitle2" sx={{ fontWeight: 600 }}>
                    Full data export download started
                  </Typography>
                  <Typography variant="body2">File: {completion.filename}</Typography>
                  {completion.exportId ? (
                    <Typography variant="body2">Export ID: {completion.exportId}</Typography>
                  ) : null}
                  <Typography variant="body2">
                    Remember to delete local copies once you move the archive to approved storage.
                  </Typography>
                </Stack>
              </Alert>
            ) : null}

            <Box>
              <Button
                type="button"
                variant="contained"
                startIcon={<DownloadSimpleIcon size={18} aria-hidden />}
                onClick={handleOpenDialog}
                disabled={isExporting}
                sx={{ minHeight: { xs: '44px', md: '40px' } }}
              >
                Export Full Database
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Dialog
        open={confirmOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        slotProps={{
          transition: { timeout: 0 },
          paper: {
            sx: {
              borderRadius: 2,
            },
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            fontWeight: 600,
          }}
        >
          <WarningIcon size={24} weight="bold" color="var(--mui-palette-warning-main)" aria-hidden />
          Confirm Full Data Export
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Typography variant="body2" color="text.secondary">
              This archive is <strong>unencrypted</strong> and contains sensitive personal information for all veterans
              and guardians. This action is <strong>logged for security purposes</strong>, including your account, the
              timestamp, and your reason.
            </Typography>

            {exportError ? (
              <Alert
                severity="error"
                sx={(theme) => ({
                  bgcolor: alpha(theme.palette.error.main, theme.palette.mode === 'dark' ? 0.14 : 0.08),
                  border: `1px solid ${alpha(theme.palette.error.main, 0.35)}`,
                  color: 'text.primary',
                })}
              >
                {exportError}
              </Alert>
            ) : null}

            <Stack spacing={0.5}>
              <TextField
                id="full-export-reason"
                label="Reason for export"
                required
                multiline
                minRows={3}
                fullWidth
                size="small"
                value={reason}
                disabled={isExporting}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain why this full database export is needed"
                slotProps={{
                  htmlInput: {
                    maxLength: REASON_MAX_LENGTH,
                  },
                }}
                helperText="Enter at least 8 characters. Do not enter Social Security numbers (SSNs)."
              />
              <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'flex-end' }}>
                {reason.length} / {REASON_MAX_LENGTH}
              </Typography>
            </Stack>

            <FormControlLabel
              control={
                <Checkbox
                  checked={acknowledged}
                  disabled={isExporting}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                />
              }
              label={
                <Typography variant="body2">
                  I understand this archive is unencrypted, contains sensitive personal information, and that this
                  operation is logged for security purposes.
                </Typography>
              }
              sx={{ alignItems: 'flex-start', '& .MuiCheckbox-root': { pt: 0.25 } }}
            />

            {!isExporting && !canConfirm ? (
              <Typography variant="caption" color="text.secondary">
                To continue, enter at least 8 characters for the reason and check the acknowledgment box above.
              </Typography>
            ) : null}

            {isExporting ? (
              <Stack spacing={1}>
                <LinearProgress />
                <Typography variant="body2" color="text.secondary">
                  Keep this page open until the download starts.
                </Typography>
              </Stack>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            type="button"
            color="inherit"
            onClick={handleCloseDialog}
            disabled={isExporting}
            sx={{ minHeight: { xs: '44px', md: '40px' } }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="contained"
            onClick={handleConfirmExport}
            disabled={!canConfirm}
            sx={{ minHeight: { xs: '44px', md: '40px' } }}
          >
            {isExporting ? 'Generating Export…' : 'Download Full Export'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={leaveGuard.unsavedChangesDialogOpen}
        onClose={leaveGuard.handleCloseDialog}
        maxWidth="sm"
        fullWidth
        slotProps={{
          transition: { timeout: 0 },
          paper: {
            sx: {
              borderRadius: 2,
            },
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            fontWeight: 600,
          }}
        >
          <WarningIcon size={24} weight="bold" color="var(--mui-palette-warning-main)" aria-hidden />
          Leave during export?
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body1">
            Leaving this page cancels the export in progress and nothing will be saved.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            type="button"
            color="inherit"
            onClick={leaveGuard.handleCloseDialog}
            sx={{ minHeight: { xs: '44px', md: '40px' } }}
          >
            Stay on page
          </Button>
          <Button
            type="button"
            variant="contained"
            color="error"
            onClick={leaveGuard.handleDiscardChanges}
            sx={{ minHeight: { xs: '44px', md: '40px' } }}
          >
            Leave page
          </Button>
        </DialogActions>
      </Dialog>
    </React.Fragment>
  );
}
