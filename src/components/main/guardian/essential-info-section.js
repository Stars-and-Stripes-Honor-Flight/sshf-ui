'use client';

import * as React from 'react';
import { Controller } from 'react-hook-form';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { FirstAid } from '@phosphor-icons/react/dist/ssr/FirstAid';
import { Airplane } from '@phosphor-icons/react/dist/ssr/Airplane';
import { Headset } from '@phosphor-icons/react/dist/ssr/Headset';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { HistoryButton } from '@/components/main/shared/history-button';
import { PersonalInformationCard } from '@/components/main/shared/personal-information-card';
import { FormSelectField } from '@/components/main/shared/form-select-field';
import { FormTextField } from '@/components/main/shared/form-text-field';
import { checkboxTouchTargetSx } from '@/components/main/shared/form-checkbox-field';
import { howHeardAboutOptions } from '@/schemas/call';
import {
  AssignedFlightSelect,
  FlightBusSelect,
  FlightSeatField,
  FlightStatusNoteField,
  FlightStatusSelect,
} from '@/components/main/shared/flight-status-fields';

const crewPositionOptions = [
  '',
  'Bus Captain',
  'Tour Lead',
  'Medical Team',
  'PR',
  'Fly Ahead',
  'Photographer',
];

const shirtSizeOptions = [
  { value: 'None', label: 'None' },
  { value: 'S', label: 'Small' },
  { value: 'M', label: 'Medium' },
  { value: 'L', label: 'Large' },
  { value: 'XL', label: 'X-Large' },
  { value: '2XL', label: '2X-Large' },
  { value: '3XL', label: '3X-Large' },
  { value: '4XL', label: '4X-Large' },
  { value: '5XL', label: '5X-Large' }
];

export function EssentialInfoSection({ control, errors, guardian, onOpenHistory, flightOptions, disabled = false }) {
  return (
    <Stack spacing={3}>
      <Typography 
        variant="h5" 
        id="essential-section"
        tabIndex={-1}
        sx={{ 
          fontWeight: 'bold',
          color: 'primary.main',
          px: 2,
          scrollMarginTop: { xs: '112px', md: '104px' },
        }}
      >
        Essential Information
      </Typography>
      
      {/* Personal Information Card */}
      <PersonalInformationCard 
        control={control} 
        errors={errors}
        nicknameGridProps={{ size: { xs: 12, md: 6 } }}
        shirtSizeOptions={shirtSizeOptions}
        disabled={disabled}
      >
        <FormSelectField
          control={control}
          name="notes.service"
          label="Are you a veteran?"
          error={errors.notes?.service}
          disabled={disabled}
          options={[
            { value: 'N', label: 'No' },
            { value: 'Y', label: 'Yes' },
          ]}
          gridProps={{ size: { xs: 12, md: 6 } }}
        />
        <FormTextField
          control={control}
          name="notes.other"
          label="Service Details"
          error={errors.notes?.other}
          disabled={disabled}
          multiline
          rows={3}
          gridProps={{ size: { xs: 12 } }}
        />
      </PersonalInformationCard>

      {/* Medical Information Card */}
      <Card id="medical-section" variant="outlined" sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}>
        <CardContent>
          <FormSectionHeader 
            icon={FirstAid} 
            title="Medical Information" 
          />
          <Grid container spacing={2}>
            <FormTextField
              control={control}
              name="occupation"
              label="Occupation"
              error={errors.occupation}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormSelectField
              control={control}
              name="medical.level"
              label="Medical Level"
              error={errors.medical?.level}
              disabled={disabled}
              options={[
                { value: '', label: 'None' },
                { value: 'A', label: 'A' },
                { value: 'B', label: 'B' },
                { value: 'C', label: 'C' },
                { value: 'D', label: 'D' },
              ]}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormSelectField
              control={control}
              name="medical.food_restriction"
              label="Food Restrictions"
              error={errors.medical?.food_restriction}
              disabled={disabled}
              options={[
                { value: 'None', label: 'None' },
                { value: 'Vegetarian', label: 'Vegetarian' },
                { value: 'Vegan', label: 'Vegan' },
                { value: 'Gluten Free', label: 'Gluten Free' },
                { value: 'Diabetic', label: 'Diabetic' },
                { value: 'Other', label: 'Other' },
              ]}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <Grid size={12}>
              <Box
                data-testid="medical-toggle-well"
                sx={{
                  backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#f9fafb',
                  borderRadius: 1,
                  p: 2,
                }}
              >
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'medium' }}>
                  Physical Capabilities
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ mb: 2 }}>
                  <Controller
                    control={control}
                    name="medical.can_push"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Can Push Wheelchair"
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="medical.can_lift"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Can Lift"
                      />
                    )}
                  />
                </Stack>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'medium' }}>
                  Medical Forms
                </Typography>
                <Stack direction="row" spacing={2}>
                  <Controller
                    control={control}
                    name="medical.release"
                    render={({ field }) => (
                      <Checkbox
                        {...field}
                        checked={Boolean(field.value)}
                        disabled={disabled}
                        sx={{ display: 'none' }}
                        tabIndex={-1}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="medical.form"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Medical Form Completed"
                      />
                    )}
                  />
                </Stack>
              </Box>
            </Grid>
            <Grid size={12}>
              <Divider />
            </Grid>
            <FormTextField
              control={control}
              name="medical.limitations"
              label="Medical Limitations"
              error={errors.medical?.limitations}
              disabled={disabled}
              multiline
              rows={3}
              gridProps={{ size: { xs: 12 } }}
            />
            <FormTextField
              control={control}
              name="medical.experience"
              label="Medical Experience"
              error={errors.medical?.experience}
              disabled={disabled}
              multiline
              rows={3}
              gridProps={{ size: { xs: 12 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Call Center Information Card */}
      <Card
        id="call-center-section"
        variant="outlined"
        sx={{ scrollMarginTop: { xs: '112px', md: '104px' } }}
      >
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
            <FormSectionHeader 
              icon={Headset} 
              title="Call Center Information" 
            />
            <HistoryButton
              title="Call Center"
              history={guardian?.call?.history || []}
              onOpenHistory={onOpenHistory}
            />
          </Stack>
          <Grid container spacing={2}>
            <FormTextField
              control={control}
              name="call.assigned_to"
              label="Call Assigned To"
              error={errors.call?.assigned_to}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormSelectField
              control={control}
              name="call.how_heard_about"
              label="How Heard About SSHF"
              error={errors.call?.how_heard_about}
              options={howHeardAboutOptions}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="flight.confirmed_date"
              label="Confirmed Date"
              error={errors.flight?.confirmed_date}
              disabled={disabled}
              type="date"
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="flight.confirmed_by"
              label="Confirmed By"
              error={errors.flight?.confirmed_by}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormSelectField
              control={control}
              name="crew.crew_position"
              label="Crew Position"
              error={errors.crew?.crew_position}
              disabled={disabled}
              options={crewPositionOptions.map((option) => ({ value: option, label: option }))}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="crew.comms_username"
              label="Comms Username"
              error={errors.crew?.comms_username}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <Grid size={12}>
              <Box
                data-testid="call-toggle-well"
                sx={{
                  backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#f9fafb',
                  borderRadius: 1,
                  p: 2,
                }}
              >
                <Controller
                  control={control}
                  name="call.email_sent"
                  render={({ field }) => (
                    <FormControlLabel
                      control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                      label="Email Sent"
                    />
                  )}
                />
              </Box>
            </Grid>
            <Grid size={12}>
              <Divider />
            </Grid>
            <FormTextField
              control={control}
              name="call.notes"
              label="Call Notes"
              error={errors.call?.notes}
              disabled={disabled}
              multiline
              rows={3}
              gridProps={{ size: { xs: 12 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Flight Status Card */}
      <Card id="flight-section" variant="outlined" sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
            <FormSectionHeader 
              icon={Airplane} 
              title="Flight Status" 
            />
            <HistoryButton
              title="Flight Status"
              history={guardian?.flight?.history || []}
              onOpenHistory={onOpenHistory}
            />
          </Stack>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FlightStatusSelect control={control} error={errors.flight?.status} includeCopied />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <AssignedFlightSelect
                control={control}
                error={errors.flight?.id}
                disabled={disabled}
                flightOptions={flightOptions}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FlightBusSelect
                control={control}
                error={errors.flight?.bus}
                disabled={disabled}
                label="Bus Assignment"
                emptyValue="None"
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FlightSeatField
                control={control}
                error={errors.flight?.seat}
                disabled={disabled}
                label="Seat Assignment"
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                control={control}
                name="flight.waiver"
                render={({ field }) => (
                  <FormControlLabel
                    control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                    label="Waiver Received"
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                control={control}
                name="flight.vaccinated"
                render={({ field }) => (
                  <FormControlLabel
                    control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                    label="Vaccinated"
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                control={control}
                name="flight.paid"
                render={({ field }) => (
                  <FormControlLabel
                    control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                    label="Paid"
                  />
                )}
              />
            </Grid>
            <FormSelectField
              control={control}
              name="flight.training"
              label="Training"
              error={errors.flight?.training}
              disabled={disabled}
              options={[
                { value: 'None', label: 'None' },
                { value: 'Main', label: 'Main' },
                { value: 'Previous', label: 'Previous' },
                { value: 'Phone', label: 'Phone' },
                { value: 'Web', label: 'Web' },
              ]}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="flight.booksOrdered"
              label="Books Ordered"
              error={errors.flight?.booksOrdered}
              disabled={disabled}
              type="number"
              inputProps={{ min: 0 }}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <Grid size={12}>
              <FlightStatusNoteField
                control={control}
                error={errors.flight?.status_note}
                disabled={disabled}
                resize
              />
            </Grid>
            <Grid size={12}>
              <Box
                data-testid="flight-toggle-well"
                sx={{
                  backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#f9fafb',
                  borderRadius: 1,
                  p: 2,
                }}
              >
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'medium' }}>
                  Training &amp; Status
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <Controller
                    control={control}
                    name="flight.training_complete"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Training Complete"
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="flight.training_see_doc"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Training See Medical"
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="flight.mediaWaiver"
                    render={({ field }) => (
                      <Checkbox
                        {...field}
                        checked={Boolean(field.value)}
                        disabled={disabled}
                        sx={{ display: 'none' }}
                        tabIndex={-1}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="flight.infection_test"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Infection Test"
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="flight.nofly"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Not Flying"
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="flight.exempt"
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox {...field} checked={field.value} disabled={disabled} sx={checkboxTouchTargetSx} />}
                        label="Exempt"
                      />
                    )}
                  />
                </Stack>
              </Box>
            </Grid>
            <Grid size={12}>
              <Divider />
            </Grid>
            <FormTextField
              control={control}
              name="flight.training_notes"
              label="Training Notes"
              error={errors.flight?.training_notes}
              disabled={disabled}
              multiline
              rows={3}
              gridProps={{ size: { xs: 12 } }}
            />
          </Grid>
        </CardContent>
      </Card>
    </Stack>
  );
}

