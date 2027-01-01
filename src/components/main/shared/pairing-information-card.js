'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useWatch } from 'react-hook-form';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { Gear } from '@phosphor-icons/react/dist/ssr/Gear';
import { Eye } from '@phosphor-icons/react/dist/ssr/Eye';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';
import { paths } from '@/paths';
import { FormSectionHeader } from './form-section-header';
import { FormTextField } from './form-text-field';
import { HistoryButton } from '@/components/main/shared/history-button';

export function PairingInformationCard({
  control,
  errors,
  sx,
  cardId,
  cardRef,
  title,
  icon = Users,
  pairingType, // 'guardian' or 'veteran' - determines field names and navigation
  preferenceNotesFieldName, // e.g., 'guardian.pref_notes' or 'veteran.pref_notes'
  preferenceNotesPlaceholder,
  onManagePairing,
  onOpenHistory, // Optional callback to open history dialog
  showHiddenFields = false, // Only for veteran form
  entity, // The main entity (veteran or guardian) for accessing pairing data
  searchButton, // Optional button to render next to preference notes label
  disabled = false,
}) {
  const router = useRouter();
  const fmNumber = useWatch({ control, name: 'call.fm_number' });
  
  // Determine if we have pairings to display
  const hasPairings = pairingType === 'guardian' 
    ? (entity?.guardian?.id && entity?.guardian?.name)
    : (entity?.veteran?.pairings?.length > 0);
  
  // Get pairings array - handle both single and multiple
  const pairingsArray = pairingType === 'guardian'
    ? (entity?.guardian?.id && entity?.guardian?.name ? [entity.guardian] : [])
    : (entity?.veteran?.pairings || []);
  
  // Determine label text
  const pairingLabel = pairingType === 'guardian' 
    ? 'Currently Paired Guardian'
    : 'Currently Paired Veterans';
  
  // Get navigation details
  const getNavigationDetails = (pairing) => {
    if (pairingType === 'guardian') {
      return {
        type: 'guardian-details',
        url: paths.main.guardians.details(pairing.id),
        title: 'Back to Veteran Details'
      };
    } else {
      return {
        type: 'veteran-details',
        url: paths.main.veterans.details(pairing.id),
        title: 'Back to Guardian Details'
      };
    }
  };
  
  // Calculate grid size for notes field
  const notesGridSize = hasPairings ? 5.5 : 12;

  return (
    <Card 
      id={cardId} 
      elevation={2} 
      ref={cardRef}
      sx={sx}
    >
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
          <FormSectionHeader 
            icon={icon} 
            title={title} 
          />
          <Stack direction="row" spacing={1}>
            {/* History button for pairing history */}
            {onOpenHistory && (
              <HistoryButton
                title="Pairing"
                history={pairingType === 'guardian' 
                  ? (entity?.guardian?.history || [])
                  : (entity?.veteran?.history || [])}
                onOpenHistory={onOpenHistory}
              />
            )}
            {/* Only show Manage Pairing button for veteran pairings (on guardian page), not for guardian pairings (on veteran page) */}
            {pairingType === 'veteran' && onManagePairing && (
              <Button
                variant="outlined"
                size="small"
                onClick={onManagePairing}
                sx={{
                  borderRadius: 1,
                  textTransform: 'none',
                  fontWeight: 'medium',
                  minWidth: { xs: '40px', sm: 'auto' },
                  padding: { xs: '6px', sm: '6px 8px' }
                }}
              >
                <Gear size={18} weight="bold" sx={{ display: { xs: 'block', sm: 'none' } }} />
                <Box sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  Manage Pairing
                </Box>
              </Button>
            )}
          </Stack>
        </Stack>
        <Grid container spacing={3}>
          {hasPairings && (
            <>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.primary' }}>
                  {pairingLabel}
                </Typography>
                <Stack spacing={2}>
                  {pairingsArray.map((pairing, index) => {
                    const navDetails = getNavigationDetails(pairing);
                    return (
                      <Card
                        key={pairing.id || index}
                        variant="outlined"
                        onClick={() => {
                          router.push(navDetails.url);
                        }}
                        sx={{
                          textDecoration: 'none',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          '&:hover': {
                            boxShadow: 2,
                            borderColor: 'primary.main',
                            cursor: 'pointer'
                          },
                          '& *': {
                            cursor: 'pointer'
                          }
                        }}
                      >
                        <CardContent sx={{ py: 1, px: 2, cursor: 'pointer', '&:last-child': { pb: 1 } }}>
                          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                            <Typography variant="body1" color="text.primary" sx={{ cursor: 'pointer' }}>
                              {pairing.name}
                            </Typography>
                            <Eye size={20} color="var(--mui-palette-primary-main)" style={{ cursor: 'pointer' }} />
                          </Stack>
                        </CardContent>
                      </Card>
                    );
                  })}
                </Stack>
              </Grid>
              <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' }, mx: 2 }} />
            </>
          )}
          <Grid size={{ xs: 12, md: notesGridSize }}>
            <FormTextField
              control={control}
              name={preferenceNotesFieldName}
              label={preferenceNotesPlaceholder}
              error={errors[preferenceNotesFieldName.split('.')[0]]?.[preferenceNotesFieldName.split('.')[1]]}
              multiline
              rows={8}
              placeholder={preferenceNotesPlaceholder}
              gridProps={false}
              labelAction={searchButton}
            />
          </Grid>
          {showHiddenFields && pairingType === 'guardian' && entity?.guardian && (
            <>
              <Controller
                control={control}
                name="guardian.id"
                render={({ field }) => (
                  <input type="hidden" {...field} />
                )}
              />
              <Controller
                control={control}
                name="guardian.name"
                render={({ field }) => (
                  <input type="hidden" {...field} />
                )}
              />
            </>
          )}
        </Grid>
        <Grid container spacing={3} sx={{ mt: 1 }}>
          <FormTextField
            control={control}
            name="call.fm_number"
            label="FM #"
            error={errors.call?.fm_number}
            disabled={disabled}
            value={fmNumber ?? ''}
            inputProps={{ maxLength: 5 }}
            gridProps={{ size: { xs: 12, sm: 4, md: 3 } }}
          />
        </Grid>
      </CardContent>
    </Card>
  );
}

