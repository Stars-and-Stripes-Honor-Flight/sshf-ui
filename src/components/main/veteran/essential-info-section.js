'use client';

import * as React from 'react';
import { Controller } from 'react-hook-form';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Medal, Airplane, FirstAid, Headset } from '@phosphor-icons/react';
import { Option } from '@/components/core/option';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { HistoryButton } from '@/components/main/shared/history-button';
import { PersonalInformationCard } from '@/components/main/shared/personal-information-card';
import { FormSelectField } from '@/components/main/shared/form-select-field';
import { FormTextField } from '@/components/main/shared/form-text-field';
import { FormCheckboxField } from '@/components/main/shared/form-checkbox-field';
import { howHeardAboutOptions } from '@/schemas/call';
import { FlightGroupField } from './flight-group-field';

const branchOptions = [
  { value: '', label: 'Select a branch' },
  { value: 'Army', label: 'Army' },
  { value: 'Air Force', label: 'Air Force' },
  { value: 'Navy', label: 'Navy' },
  { value: 'Marines', label: 'Marines' },
  { value: 'Coast Guard', label: 'Coast Guard' },
];

const warEraOptions = [
  { value: '', label: 'Select war era' },
  { value: 'WWII', label: 'WWII' },
  { value: 'Korea', label: 'Korea' },
  { value: 'Vietnam', label: 'Vietnam' },
  { value: 'Cold War', label: 'Cold War' },
  { value: 'Gulf War', label: 'Gulf War' },
  { value: 'Afghanistan', label: 'Afghanistan' },
  { value: 'Iraq', label: 'Iraq' },
  { value: 'Other', label: 'Other' },
];

const shirtSizeOptions = [
  { value: '', label: 'Select size' },
  { value: 'S', label: 'Small' },
  { value: 'M', label: 'Medium' },
  { value: 'L', label: 'Large' },
  { value: 'XL', label: 'X-Large' },
  { value: '2XL', label: '2X-Large' },
  { value: '3XL', label: '3X-Large' },
  { value: '4XL', label: '4X-Large' },
  { value: '5XL', label: '5X-Large' }
];

export function EssentialInfoSection({ control, errors, veteran, onOpenHistory, flightOptions, disabled = false }) {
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
        shirtSizeOptions={shirtSizeOptions}
        disabled={disabled}
      />

      {/* Service Information Card */}
      <Card variant="outlined">
        <CardContent>
          <FormSectionHeader icon={Medal} title="Service Information" />
          <Grid container spacing={2}>
            <FormSelectField
              control={control}
              name="service.branch"
              label="Branch"
              error={errors.service?.branch}
              required
              disabled={disabled}
              options={branchOptions}
              gridProps={{ size: { xs: 12, md: 3 } }}
            />
            <FormTextField
              control={control}
              name="service.rank"
              label="Rank"
              error={errors.service?.rank}
              required
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 5 } }}
            />
            <FormTextField
              control={control}
              name="service.dates"
              label="Service Dates"
              error={errors.service?.dates}
              required
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 5 } }}
            />
            <FormSelectField
              control={control}
              name="vet_type"
              label="War Era"
              error={errors.vet_type}
              required
              disabled={disabled}
              options={warEraOptions}
              gridProps={{ size: { xs: 12, md: 3 } }}
            />
            <Grid size={12}>
              <Divider />
            </Grid>
            <FormTextField
              control={control}
              name="service.activity"
              label="Activities During Military Service"
              error={errors.service?.activity}
              multiline
              rows={3}
              disabled={disabled}
              placeholder="Add activities during military service…"
              gridProps={{ size: { xs: 12, md: 12 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Medical Information Card */}
      <Card id="medical-section" variant="outlined" sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}>
        <CardContent>
          <FormSectionHeader icon={FirstAid} title="Medical Information" />
          <Grid container spacing={2}>
            <FormTextField
              control={control}
              name="medical.level"
              label="Medical Level"
              error={errors.medical?.level}
              disabled={disabled}
              inputProps={{ maxLength: 3 }}
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormTextField
              control={control}
              name="medical.alt_level"
              label="3rd-Party Level"
              error={errors.medical?.alt_level}
              disabled={disabled}
              inputProps={{ maxLength: 3 }}
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormSelectField
              control={control}
              name="medical.food_restriction"
              label="Food Restriction"
              error={errors.medical?.food_restriction}
              disabled={disabled}
              options={[
                { value: 'None', label: 'None' },
                { value: 'Gluten Free', label: 'Gluten Free' },
                { value: 'Vegetarian', label: 'Vegetarian' },
                { value: 'Vegan', label: 'Vegan' },
              ]}
              gridProps={{ size: { xs: 12, md: 3 } }}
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
                <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 'medium' }}>
                  Mobility Equipment
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ mb: 2 }}>
                  <FormCheckboxField control={control} name="medical.usesCane" label="Cane" disabled={disabled} />
                  <FormCheckboxField control={control} name="medical.usesWalker" label="Walker" disabled={disabled} />
                  <FormCheckboxField
                    control={control}
                    name="medical.usesWheelchair"
                    label="Wheelchair"
                    disabled={disabled}
                  />
                  <FormCheckboxField control={control} name="medical.usesScooter" label="Scooter" disabled={disabled} />
                  <FormCheckboxField
                    control={control}
                    name="medical.isWheelchairBound"
                    label="Wheelchair Bound (unable to transfer)"
                    disabled={disabled}
                  />
                  <FormCheckboxField
                    control={control}
                    name="medical.requiresOxygen"
                    label="Requires Oxygen"
                    disabled={disabled}
                  />
                </Stack>
                <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 'medium' }}>
                  Forms &amp; Clearances
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <FormCheckboxField
                    control={control}
                    name="medical.examRequired"
                    label="Medical Exam Required"
                    disabled={disabled}
                  />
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
                  <FormCheckboxField
                    control={control}
                    name="medical.form"
                    label="Medical Form Received"
                    disabled={disabled}
                  />
                </Stack>
              </Box>
            </Grid>
            <Grid size={12}>
              <Divider />
            </Grid>
            <FormTextField
              control={control}
              name="medical.review"
              label="Medical Notes"
              error={errors.medical?.review}
              multiline
              rows={3}
              disabled={disabled}
              placeholder="Add medical notes…"
              gridProps={{ size: { xs: 12, md: 12 } }}
            />
            <Controller
              control={control}
              name="medical.limitations"
              render={({ field }) => <input type="hidden" {...field} />}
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
              history={veteran?.call?.history || []}
              onOpenHistory={onOpenHistory}
            />
          </Stack>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="call.assigned_to"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.call?.assigned_to)} fullWidth disabled={disabled}>
                    <InputLabel>Call Assigned To</InputLabel>
                    <OutlinedInput {...field} inputProps={{ maxLength: 30 }} />
                    {errors.call?.assigned_to ? <FormHelperText>{errors.call.assigned_to.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <FormSelectField
              control={control}
              name="call.how_heard_about"
              label="How Heard About SSHF"
              error={errors.call?.how_heard_about}
              options={howHeardAboutOptions}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <Grid size={12}>
              <Controller
                control={control}
                name="call.notes"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.call?.notes)} fullWidth disabled={disabled}>
                    <InputLabel>Call Center Notes</InputLabel>
                    <OutlinedInput {...field} multiline rows={3} />
                    {errors.call?.notes ? <FormHelperText>{errors.call.notes.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.confirmed_date"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.confirmed_date)} fullWidth disabled={disabled}>
                    <InputLabel>Confirmed Date</InputLabel>
                    <OutlinedInput {...field} type="date" />
                    {errors.flight?.confirmed_date ? <FormHelperText>{errors.flight.confirmed_date.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.confirmed_by"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.confirmed_by)} fullWidth disabled={disabled}>
                    <InputLabel>Confirmed By</InputLabel>
                    <OutlinedInput {...field} inputProps={{ maxLength: 30 }} />
                    {errors.flight?.confirmed_by ? <FormHelperText>{errors.flight.confirmed_by.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormCheckboxField
                control={control}
                name="call.mail_sent"
                label="Veteran Mail Sent"
                disabled={disabled}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormCheckboxField
                control={control}
                name="call.email_sent"
                label="Email Veteran"
                disabled={disabled}
              />
            </Grid>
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
              history={veteran?.flight?.history || []}
              onOpenHistory={onOpenHistory}
            />
          </Stack>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.status"
                rules={{ required: 'Status is required' }}
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.status)} fullWidth>
                    <InputLabel required>Status</InputLabel>
                    <Select {...field} SelectDisplayProps={{ 'data-form-field-name': 'flight.status' }}>
                      <Option value="Active">Active</Option>
                      <Option value="Flown">Flown</Option>
                      <Option value="Deceased">Deceased</Option>
                      <Option value="Removed">Removed</Option>
                      <Option value="Future-Spring">Future-Spring</Option>
                      <Option value="Future-Fall">Future-Fall</Option>
                      <Option value="Future-PostRestriction">Future-PostRestriction</Option>
                    </Select>
                    {errors.flight?.status ? <FormHelperText>{errors.flight.status.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FlightGroupField
                control={control}
                error={errors.flight?.group}
                disabled={disabled}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.id"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.id)} fullWidth disabled={disabled}>
                    <InputLabel>Assigned Flight</InputLabel>
                    <Select {...field} value={field.value || ''}>
                      {flightOptions.map((option) => (
                        <Option 
                          key={option.value} 
                          value={option.value}
                          disabled={option.disabled}
                          sx={option.disabled ? { opacity: 0.5, textDecoration: 'line-through' } : {}}
                        >
                          {option.disabled ? `${option.label} (Completed)` : option.label}
                        </Option>
                      ))}
                    </Select>
                    {errors.flight?.id ? <FormHelperText>{errors.flight.id.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.seat"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.seat)} fullWidth disabled={disabled}>
                    <InputLabel>Assigned Seat</InputLabel>
                    <OutlinedInput {...field} inputProps={{ maxLength: 10 }} />
                    {errors.flight?.seat ? <FormHelperText>{errors.flight.seat.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.bus"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.bus)} fullWidth disabled={disabled}>
                    <InputLabel>Assigned Bus</InputLabel>
                    <Select {...field}>
                      <Option value="">None</Option>
                      <Option value="Alpha1">Alpha1</Option>
                      <Option value="Alpha2">Alpha2</Option>
                      <Option value="Alpha3">Alpha3</Option>
                      <Option value="Alpha4">Alpha4</Option>
                      <Option value="Alpha5">Alpha5</Option>
                      <Option value="Bravo1">Bravo1</Option>
                      <Option value="Bravo2">Bravo2</Option>
                      <Option value="Bravo3">Bravo3</Option>
                      <Option value="Bravo4">Bravo4</Option>
                      <Option value="Bravo5">Bravo5</Option>
                    </Select>
                    {errors.flight?.bus ? <FormHelperText>{errors.flight.bus.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={12}>
              <Controller
                control={control}
                name="flight.status_note"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.status_note)} fullWidth disabled={disabled}>
                    <InputLabel>Status Note</InputLabel>
                    <OutlinedInput {...field} multiline rows={3} />
                    {errors.flight?.status_note ? <FormHelperText>{errors.flight.status_note.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 'medium' }}>
                Flight Requirements:
              </Typography>
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <FormCheckboxField
                  control={control}
                  name="flight.waiver"
                  label="Liability Waiver Received"
                  disabled={disabled}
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
                <FormCheckboxField
                  control={control}
                  name="flight.vaccinated"
                  label="Vaccinated"
                  disabled={disabled}
                />
                <FormCheckboxField
                  control={control}
                  name="flight.infection_test"
                  label="Infection Tested"
                  disabled={disabled}
                />
                <FormCheckboxField control={control} name="flight.nofly" label="Not Flying" disabled={disabled} />
              </Stack>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Stack>
  );
}

