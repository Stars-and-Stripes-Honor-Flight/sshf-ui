'use client';

import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Controller } from 'react-hook-form';

import { MedicalLevelChip, StatusChip } from '@/components/main/shared/status-chip';

const cardSx = {
  position: 'sticky',
  top: 24,
  backgroundColor: 'background.neutral',
  boxShadow: (theme) => theme.shadows[8],
  width: '100%',
  display: 'flex',
  flexDirection: 'column',
};

/**
 * Sticky identity card shared by the veteran and guardian edit forms.
 * `mobileMedia` is the branch image or guardian icon shown above the name
 * on small screens. `children` is the service or training detail. `footer`
 * is the mobile application date.
 */
export function RecordMetadataCard({
  id,
  nickname,
  firstName,
  lastName,
  status,
  getStatusColor,
  medicalLevel,
  getMedicalLevelColor,
  mobileMedia = null,
  footer = null,
  children,
}) {
  return (
    <Card id={id} sx={cardSx}>
      <CardContent>
        <Stack spacing={3}>
          {mobileMedia}
          <Stack spacing={2}>
            <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
              <Stack spacing={0.5}>
                {nickname ? (
                  <>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.text' }}>
                      {nickname}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                      {firstName} {lastName}
                    </Typography>
                  </>
                ) : (
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
                    {firstName} {lastName}
                  </Typography>
                )}
              </Stack>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <StatusChip status={status} getStatusColor={getStatusColor} />
                <MedicalLevelChip level={medicalLevel} getMedicalLevelColor={getMedicalLevelColor} />
              </Stack>
            </Stack>
            <Divider />
            {children}
          </Stack>
          {footer}
        </Stack>
      </CardContent>
    </Card>
  );
}

export function RecordAppDateField({ control, error, disabled = false }) {
  return (
    <Controller
      control={control}
      name="app_date"
      render={({ field }) => (
        <FormControl error={Boolean(error)} fullWidth disabled={disabled}>
          <InputLabel>Application Date</InputLabel>
          <OutlinedInput {...field} type="date" />
          {error ? <FormHelperText>{error.message}</FormHelperText> : null}
        </FormControl>
      )}
    />
  );
}
