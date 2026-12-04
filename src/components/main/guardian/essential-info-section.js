'use client';

import * as React from 'react';
import { Controller } from 'react-hook-form';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { FirstAid, Airplane, Headset } from '@phosphor-icons/react';
import { Option } from '@/components/core/option';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { HistoryButton } from '@/components/main/shared/history-button';
import { PersonalInformationCard } from '@/components/main/shared/personal-information-card';
import { FormSelectField } from '@/components/main/shared/form-select-field';
import { checkboxTouchTargetSx } from '@/components/main/shared/form-checkbox-field';
import { howHeardAboutOptions } from '@/schemas/call';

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
        <Grid size={{ xs: 12, md: 6 }}>
          <Controller
            control={control}
            name="notes.service"
            render={({ field }) => (
              <FormControl error={Boolean(errors.notes?.service)} fullWidth disabled={disabled}>
                <InputLabel>Are you a veteran?</InputLabel>
                <Select {...field}>
                  <Option value="N">No</Option>
                  <Option value="Y">Yes</Option>
                </Select>
                {errors.notes?.service ? <FormHelperText>{errors.notes.service.message}</FormHelperText> : null}
              </FormControl>
            )}
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Controller
            control={control}
            name="notes.other"
            render={({ field }) => (
              <FormControl error={Boolean(errors.notes?.other)} fullWidth disabled={disabled}>
                <InputLabel>Service Details</InputLabel>
                <OutlinedInput {...field} multiline rows={3} />
                {errors.notes?.other ? <FormHelperText>{errors.notes.other.message}</FormHelperText> : null}
              </FormControl>
            )}
          />
        </Grid>
      </PersonalInformationCard>

      {/* Medical Information Card */}
      <Card id="medical-section" variant="outlined" sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}>
        <CardContent>
          <FormSectionHeader 
            icon={FirstAid} 
            title="Medical Information" 
          />
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="occupation"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.occupation)} fullWidth disabled={disabled}>
                    <InputLabel>Occupation</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.occupation ? <FormHelperText>{errors.occupation.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="medical.level"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.medical?.level)} fullWidth disabled={disabled}>
                    <InputLabel>Medical Level</InputLabel>
                    <Select {...field}>
                      <Option value="">None</Option>
                      <Option value="A">A</Option>
                      <Option value="B">B</Option>
                      <Option value="C">C</Option>
                      <Option value="D">D</Option>
                    </Select>
                    {errors.medical?.level ? <FormHelperText>{errors.medical.level.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="medical.food_restriction"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.medical?.food_restriction)} fullWidth disabled={disabled}>
                    <InputLabel>Food Restrictions</InputLabel>
                    <Select {...field}>
                      <Option value="None">None</Option>
                      <Option value="Vegetarian">Vegetarian</Option>
                      <Option value="Vegan">Vegan</Option>
                      <Option value="Gluten Free">Gluten Free</Option>
                      <Option value="Diabetic">Diabetic</Option>
                      <Option value="Other">Other</Option>
                    </Select>
                    {errors.medical?.food_restriction ? <FormHelperText>{errors.medical.food_restriction.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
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
            <Grid size={12}>
              <Controller
                control={control}
                name="medical.limitations"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.medical?.limitations)} fullWidth disabled={disabled}>
                    <InputLabel>Medical Limitations</InputLabel>
                    <OutlinedInput {...field} multiline rows={3} sx={{ '& textarea': { resize: 'vertical' } }} />
                    {errors.medical?.limitations ? (
                      <FormHelperText>{errors.medical.limitations.message}</FormHelperText>
                    ) : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={12}>
              <Controller
                control={control}
                name="medical.experience"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.medical?.experience)} fullWidth disabled={disabled}>
                    <InputLabel>Medical Experience</InputLabel>
                    <OutlinedInput {...field} multiline rows={3} sx={{ '& textarea': { resize: 'vertical' } }} />
                    {errors.medical?.experience ? (
                      <FormHelperText>{errors.medical.experience.message}</FormHelperText>
                    ) : null}
                  </FormControl>
                )}
              />
            </Grid>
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
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="call.assigned_to"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.call?.assigned_to)} fullWidth disabled={disabled}>
                    <InputLabel>Call Assigned To</InputLabel>
                    <OutlinedInput {...field} />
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
                    <OutlinedInput {...field} />
                    {errors.flight?.confirmed_by ? <FormHelperText>{errors.flight.confirmed_by.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="crew.crew_position"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.crew?.crew_position)} fullWidth disabled={disabled}>
                    <InputLabel>Crew Position</InputLabel>
                    <Select {...field} name="crew.crew_position">
                      {crewPositionOptions.map((option) => (
                        <Option key={option || 'blank'} value={option}>
                          {option}
                        </Option>
                      ))}
                    </Select>
                    {errors.crew?.crew_position ? (
                      <FormHelperText>{errors.crew.crew_position.message}</FormHelperText>
                    ) : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="crew.comms_username"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.crew?.comms_username)} fullWidth disabled={disabled}>
                    <InputLabel>Comms Username</InputLabel>
                    <OutlinedInput {...field} name="crew.comms_username" />
                    {errors.crew?.comms_username ? (
                      <FormHelperText>{errors.crew.comms_username.message}</FormHelperText>
                    ) : null}
                  </FormControl>
                )}
              />
            </Grid>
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
            <Grid size={12}>
              <Controller
                control={control}
                name="call.notes"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.call?.notes)} fullWidth disabled={disabled}>
                    <InputLabel>Call Notes</InputLabel>
                    <OutlinedInput {...field} multiline rows={3} sx={{ '& textarea': { resize: 'vertical' } }} />
                    {errors.call?.notes ? <FormHelperText>{errors.call.notes.message}</FormHelperText> : null}
                  </FormControl>
                )}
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
              history={guardian?.flight?.history || []}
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
                      <Option value="Copied">Copied</Option>
                    </Select>
                    {errors.flight?.status ? <FormHelperText>{errors.flight.status.message}</FormHelperText> : null}
                  </FormControl>
                )}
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
                name="flight.bus"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.bus)} fullWidth disabled={disabled}>
                    <InputLabel>Bus Assignment</InputLabel>
                    <Select {...field}>
                      <Option value="None">None</Option>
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
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.seat"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.seat)} fullWidth disabled={disabled}>
                    <InputLabel>Seat Assignment</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.flight?.seat ? <FormHelperText>{errors.flight.seat.message}</FormHelperText> : null}
                  </FormControl>
                )}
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
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.training"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.training)} fullWidth disabled={disabled}>
                    <InputLabel>Training</InputLabel>
                    <Select {...field}>
                      <Option value="None">None</Option>
                      <Option value="Main">Main</Option>
                      <Option value="Previous">Previous</Option>
                      <Option value="Phone">Phone</Option>
                      <Option value="Web">Web</Option>
                    </Select>
                    {errors.flight?.training ? <FormHelperText>{errors.flight.training.message}</FormHelperText> : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="flight.booksOrdered"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.booksOrdered)} fullWidth disabled={disabled}>
                    <InputLabel>Books Ordered</InputLabel>
                    <OutlinedInput {...field} type="number" inputProps={{ min: 0 }} />
                    {errors.flight?.booksOrdered ? <FormHelperText>{errors.flight.booksOrdered.message}</FormHelperText> : null}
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
                    <OutlinedInput {...field} multiline rows={3} sx={{ '& textarea': { resize: 'vertical' } }} />
                    {errors.flight?.status_note ? <FormHelperText>{errors.flight.status_note.message}</FormHelperText> : null}
                  </FormControl>
                )}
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
            <Grid size={12}>
              <Controller
                control={control}
                name="flight.training_notes"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.flight?.training_notes)} fullWidth disabled={disabled}>
                    <InputLabel>Training Notes</InputLabel>
                    <OutlinedInput {...field} multiline rows={3} sx={{ '& textarea': { resize: 'vertical' } }} />
                    {errors.flight?.training_notes ? (
                      <FormHelperText>{errors.flight.training_notes.message}</FormHelperText>
                    ) : null}
                  </FormControl>
                )}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Stack>
  );
}

