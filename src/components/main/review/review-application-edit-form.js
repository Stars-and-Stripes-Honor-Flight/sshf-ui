'use client';

import * as React from 'react';
import Link from 'next/link';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { toast } from '@/components/core/toaster';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { Option } from '@/components/core/option';
import { ReviewApplicationStatusDialog } from '@/components/main/review/review-application-status-dialog';
import { ReviewPossibleMatches } from '@/components/main/review/review-possible-matches';
import { ReviewStatusChip } from '@/components/main/review/review-status-chip';
import { ReviewUnsavedCorrectionsDialog } from '@/components/main/review/review-unsaved-corrections-dialog';
import { api } from '@/lib/api';
import { ACCEPT_CONFLICT_MESSAGE, REVIEW_APPLICATION_TYPES, SERVICE_BRANCHES, SHIRT_SIZES, VET_TYPES } from '@/lib/review/constants';
import { prepareReviewApplicationPayload } from '@/lib/review/normalize';
import { getAcceptConflictMessage, isPatchableReviewStatus } from '@/lib/review/status';
import { paths } from '@/paths';
import {
  applicationToFormDefaults,
  normalizeReviewFormValuesForValidation,
  reviewApplicationFormSchema,
} from '@/schemas/review-application';
import { formatBirthDateLabelWithAge } from '@/lib/birth-date-age';

const NOT_PROVIDED_LABEL = 'Not provided';

const ERROR_FIELD_FOCUS_ORDER = ['name.first', 'name.last', 'address.email'];

function formatTypeLabel(type) {
  return type === REVIEW_APPLICATION_TYPES.GUARDIAN ? 'Guardian application' : 'Veteran application';
}

function formatApplicantDisplayName(name) {
  const first = name?.first?.trim() || '';
  const last = name?.last?.trim() || '';
  return [first, last].filter(Boolean).join(' ') || 'Applicant';
}

function getErrorAtPath(errors, path) {
  return path.split('.').reduce((acc, key) => acc?.[key], errors);
}

function findFirstErrorPath(errors) {
  for (const path of ERROR_FIELD_FOCUS_ORDER) {
    if (getErrorAtPath(errors, path)?.message) {
      return path;
    }
  }

  const visit = (node, prefix = '') => {
    for (const [key, value] of Object.entries(node || {})) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (value?.message) {
        return path;
      }
      if (value && typeof value === 'object') {
        const nested = visit(value, path);
        if (nested) {
          return nested;
        }
      }
    }
    return null;
  };

  return visit(errors);
}

function collectErrorMessages(errors, messages = []) {
  for (const value of Object.values(errors || {})) {
    if (value?.message && typeof value.message === 'string') {
      messages.push(value.message);
    } else if (value && typeof value === 'object') {
      collectErrorMessages(value, messages);
    }
  }
  return messages;
}

function hasUnsavedCorrections(dirtyFields) {
  if (!dirtyFields) {
    return false;
  }
  for (const [key, value] of Object.entries(dirtyFields)) {
    if (key === 'app_status_note') {
      continue;
    }
    if (value === true) {
      return true;
    }
    if (value && typeof value === 'object' && hasUnsavedCorrections(value)) {
      return true;
    }
  }
  return false;
}

export function ReviewApplicationEditForm({
  application: initialApplication,
  onApplicationUpdated,
  onNavigationReady,
}) {
  const { can } = usePermissions();
  const canReview = can(PERMISSIONS.APPLICATIONS_REVIEW);
  const canAccept = can(PERMISSIONS.APPLICATIONS_ACCEPT);
  const [application, setApplication] = React.useState(initialApplication);
  const [saving, setSaving] = React.useState(false);
  const [accepting, setAccepting] = React.useState(false);
  const [statusUpdating, setStatusUpdating] = React.useState(false);
  const [banner, setBanner] = React.useState(null);
  const [validationSummary, setValidationSummary] = React.useState(null);
  const [lastAcceptResult, setLastAcceptResult] = React.useState(null);
  const [unsavedCorrectionsOpen, setUnsavedCorrectionsOpen] = React.useState(false);
  const [pendingStatus, setPendingStatus] = React.useState(null);
  const [statusDialog, setStatusDialog] = React.useState(null);
  const [possibleMatches, setPossibleMatches] = React.useState([]);
  const [validatedFormValues, setValidatedFormValues] = React.useState(null);
  const statusTriggerRef = React.useRef(null);
  const rejectTriggerRef = React.useRef(null);

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setError,
    clearErrors,
    formState: { errors, isDirty, dirtyFields },
  } = useForm({
    resolver: async (values, context, options) =>
      zodResolver(reviewApplicationFormSchema)(normalizeReviewFormValuesForValidation(values), context, options),
    defaultValues: applicationToFormDefaults(initialApplication),
    shouldFocusError: true,
  });

  const birthDate = useWatch({ control, name: 'birth_date' });
  const birthDateLabel = formatBirthDateLabelWithAge('Birth date (YYYY-MM-DD)', birthDate);
  const watchedName = useWatch({ control, name: 'name' });
  const watchedStatusNote = useWatch({ control, name: 'app_status_note' });

  React.useEffect(() => {
    onNavigationReady?.({ isDirty });
  }, [isDirty, onNavigationReady]);

  React.useEffect(() => {
    setApplication(initialApplication);
    reset(applicationToFormDefaults(initialApplication));
  }, [initialApplication, reset]);

  React.useEffect(() => {
    if (!application?._id) {
      setPossibleMatches([]);
      return undefined;
    }

    let cancelled = false;

    const loadMatches = async () => {
      try {
        const data = await api.getReviewApplicationPossibleMatches(application._id);
        if (!cancelled) {
          setPossibleMatches(Array.isArray(data?.matches) ? data.matches : []);
        }
      } catch {
        if (!cancelled) {
          setPossibleMatches([]);
        }
      }
    };

    loadMatches();

    return () => {
      cancelled = true;
    };
  }, [application._id, application.app_status]);

  const isVeteranApp = application.type === REVIEW_APPLICATION_TYPES.VETERAN;
  const isAccepted = application.app_status === 'Accepted';
  const unsavedCorrections = hasUnsavedCorrections(dirtyFields);

  const logisticsHref = isVeteranApp
    ? paths.main.veterans.details(application._id)
    : paths.main.guardians.details(application._id);

  const persistApplication = (updated) => {
    setApplication(updated);
    reset(applicationToFormDefaults(updated));
    onApplicationUpdated?.(updated);
  };

  const saveFormValues = async (formValues) => {
    const payload = prepareReviewApplicationPayload(application, formValues);
    const updated = await api.updateReviewApplication(application._id, payload);
    persistApplication(updated);
    return updated;
  };

  const showValidationErrors = React.useCallback(
    (formErrors) => {
      const messages = collectErrorMessages(formErrors);
      setValidationSummary(messages.join('. '));
      const firstPath = findFirstErrorPath(formErrors);
      if (firstPath) {
        document.querySelector(`[name="${firstPath}"]`)?.focus();
      }
    },
    []
  );

  const applySchemaValidationErrors = React.useCallback(
    (zodError) => {
      clearErrors();
      for (const issue of zodError.issues) {
        const fieldName = issue.path.join('.');
        if (fieldName) {
          setError(fieldName, { message: issue.message });
        }
      }
      const firstIssue = zodError.issues[0];
      if (firstIssue?.path?.length) {
        const firstPath = firstIssue.path.join('.');
        document.querySelector(`[name="${firstPath}"]`)?.focus();
      }
    },
    [clearErrors, setError]
  );

  const onSave = handleSubmit(
    async (formValues) => {
      setSaving(true);
      setBanner(null);
      setValidationSummary(null);
      try {
        await saveFormValues(formValues);
        toast.success('Application saved');
      } catch (error) {
        setBanner({ severity: 'error', message: error.message });
      } finally {
        setSaving(false);
      }
    },
    showValidationErrors
  );

  const applyStatusChange = async (nextStatus) => {
    if (!isPatchableReviewStatus(nextStatus)) {
      return;
    }
    setStatusUpdating(true);
    setBanner(null);
    setValidationSummary(null);
    try {
      const updated = await api.updateReviewApplicationStatus(application._id, {
        app_status: nextStatus,
        app_status_note: getValues('app_status_note'),
      });
      persistApplication(updated);
      toast.success(`Status set to ${nextStatus}`);
    } finally {
      setStatusUpdating(false);
    }
  };

  const continueStatusAfterCorrections = (nextStatus) => {
    if (nextStatus === 'Rejected') {
      setStatusDialog('reject');
      return;
    }
    if (nextStatus === 'Trash') {
      setStatusDialog('trash');
      return;
    }
    applyStatusChange(nextStatus);
  };

  const beginStatusChange = (nextStatus, triggerEl) => {
    if (!isPatchableReviewStatus(nextStatus)) {
      return;
    }
    statusTriggerRef.current = triggerEl;
    setPendingStatus(nextStatus);
    setBanner(null);
    setValidationSummary(null);

    if (unsavedCorrections) {
      setUnsavedCorrectionsOpen(true);
      return;
    }

    continueStatusAfterCorrections(nextStatus);
  };

  const handleUnsavedCorrectionsClose = () => {
    setUnsavedCorrectionsOpen(false);
    setPendingStatus(null);
    statusTriggerRef.current?.focus();
  };

  const handleUnsavedCorrectionsDiscard = () => {
    setUnsavedCorrectionsOpen(false);
    const nextStatus = pendingStatus;
    setPendingStatus(null);
    continueStatusAfterCorrections(nextStatus);
  };

  const handleUnsavedCorrectionsSaveClick = async () => {
    const values = getValues();
    const parsed = reviewApplicationFormSchema.safeParse(normalizeReviewFormValuesForValidation(values));
    if (!parsed.success) {
      applySchemaValidationErrors(parsed.error);
      return;
    }

    const nextStatus = pendingStatus;
    setPendingStatus(null);
    setUnsavedCorrectionsOpen(false);
    setSaving(true);
    setBanner(null);
    setValidationSummary(null);
    try {
      await saveFormValues(values);
      continueStatusAfterCorrections(nextStatus);
    } catch (error) {
      setBanner({ severity: 'error', message: error.message });
    } finally {
      setSaving(false);
    }
  };

  const runAcceptWithOptionalSave = React.useCallback(
    async (formValues) => {
      setAccepting(true);
      setBanner(null);
      setValidationSummary(null);
      const statusNote = getValues('app_status_note');
      try {
        if (isDirty) {
          setSaving(true);
          try {
            await saveFormValues(formValues ?? getValues());
          } catch (error) {
            setBanner({ severity: 'error', message: error.message });
            return;
          } finally {
            setSaving(false);
          }
        }

        const result = await api.acceptReviewApplication(application._id, {
          app_status_note: statusNote,
        });
        setLastAcceptResult(result);
        if (result?.application) {
          persistApplication(result.application);
        }
        setBanner({ severity: 'success', message: 'Application saved to waitlist (logistics database).' });
        toast.success('Application accepted into logistics');
      } catch (error) {
        const conflict = getAcceptConflictMessage(error);
        if (conflict) {
          setBanner({ severity: 'warning', message: conflict });
        } else if (error.status !== 409) {
          setBanner({
            severity: 'error',
            message: error.message,
            onRetry: () => runAcceptWithOptionalSave(formValues),
          });
        }
      } finally {
        setAccepting(false);
      }
    },
    [application._id, getValues, isDirty, persistApplication, saveFormValues]
  );

  const handleAcceptClick = (event) => {
    setValidationSummary(null);
    handleSubmit(
      (formValues) => {
        setValidatedFormValues(formValues);
        setStatusDialog(isAccepted ? 'resync' : 'accept');
      },
      (formErrors) => {
        event.currentTarget?.blur?.();
        showValidationErrors(formErrors);
      }
    )(event);
  };

  const handleStatusDialogClose = () => {
    setStatusDialog((current) => {
      if (current === 'reject') {
        rejectTriggerRef.current?.focus();
      }
      return null;
    });
    setValidatedFormValues(null);
  };

  const handleStatusDialogConfirm = async () => {
    if (statusDialog === 'accept' || statusDialog === 'resync') {
      const formValues = validatedFormValues;
      setStatusDialog(null);
      setValidatedFormValues(null);
      await runAcceptWithOptionalSave(formValues);
      return;
    }

    const nextStatus = statusDialog === 'reject' ? 'Rejected' : 'Trash';
    setStatusDialog(null);
    await applyStatusChange(nextStatus);
  };

  const busy = saving || accepting || statusUpdating;

  return (
    <form onSubmit={onSave}>
      <Stack spacing={3}>
        <Card variant="outlined">
          <CardContent>
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                <Typography variant="h5">{formatTypeLabel(application.type)}</Typography>
                <ReviewStatusChip status={application.app_status} />
                {application.accepted_as_rev ? (
                  <Typography variant="body2" color="text.secondary">
                    Last accept logistics rev: {application.accepted_as_rev}
                  </Typography>
                ) : null}
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Submitted {application.date_time || '—'} · App date {application.app_date || '—'}
                {application.ip_address ? ` · IP ${application.ip_address}` : ''}
              </Typography>
              <ReviewPossibleMatches key={application._id} application={application} />
              {validationSummary ? (
                <Alert severity="error" role="alert">
                  {validationSummary}
                </Alert>
              ) : null}
              {banner ? (
                <Alert
                  severity={banner.severity}
                  role="alert"
                  action={
                    banner.onRetry ? (
                      <Button color="inherit" size="small" onClick={banner.onRetry}>
                        Retry
                      </Button>
                    ) : null
                  }
                >
                  {banner.message}
                </Alert>
              ) : null}
              {isAccepted ? (
                <Alert severity="info">
                  This application was accepted.{' '}
                  <Link href={logisticsHref}>Open logistics record</Link>
                  {lastAcceptResult?.record ? ' (updated on last accept).' : '.'}
                </Alert>
              ) : null}
              {!isAccepted ? (
                <Alert severity="info" variant="outlined">
                  Accept copies this application into logistics via the review API (same mapping as legacy
                  hf-app-review). If logistics changed since the last accept, you will see: &quot;
                  {ACCEPT_CONFLICT_MESSAGE}&quot;
                </Alert>
              ) : null}
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Stack spacing={3}>
              <Typography variant="h6">Applicant</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 5 }}>
                  <Controller
                    control={control}
                    name="name.first"
                    render={({ field }) => (
                      <FormControl error={Boolean(errors.name?.first)} fullWidth>
                        <InputLabel required>First name</InputLabel>
                        <OutlinedInput {...field} label="First name" />
                        {errors.name?.first ? (
                          <FormHelperText>{errors.name.first.message}</FormHelperText>
                        ) : null}
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Controller
                    control={control}
                    name="name.middle"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Middle name</InputLabel>
                        <OutlinedInput {...field} label="Middle name" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Controller
                    control={control}
                    name="name.last"
                    render={({ field }) => (
                      <FormControl error={Boolean(errors.name?.last)} fullWidth>
                        <InputLabel required>Last name</InputLabel>
                        <OutlinedInput {...field} label="Last name" />
                        {errors.name?.last ? (
                          <FormHelperText>{errors.name.last.message}</FormHelperText>
                        ) : null}
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Controller
                    control={control}
                    name="name.nickname"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Nickname</InputLabel>
                        <OutlinedInput {...field} label="Nickname" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="birth_date"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>{birthDateLabel}</InputLabel>
                        <OutlinedInput {...field} label={birthDateLabel} />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="gender"
                    render={({ field }) => {
                      const needsFollowUp = !field.value;
                      return (
                        <FormControl fullWidth>
                          <InputLabel id="review-gender-label">Gender</InputLabel>
                          <Select
                            value={field.value ?? ''}
                            name={field.name}
                            onBlur={field.onBlur}
                            inputRef={field.ref}
                            onChange={(event) => {
                              field.onChange(event.target.value);
                            }}
                            labelId="review-gender-label"
                            label="Gender"
                            displayEmpty
                            renderValue={(value) => {
                              if (!value) {
                                return NOT_PROVIDED_LABEL;
                              }
                              return value === 'F' ? 'Female' : 'Male';
                            }}
                            inputProps={{
                              'aria-describedby': needsFollowUp ? 'gender-needs-follow-up' : undefined,
                            }}
                          >
                            <MenuItem value="">{NOT_PROVIDED_LABEL}</MenuItem>
                            <MenuItem value="M">Male</MenuItem>
                            <MenuItem value="F">Female</MenuItem>
                          </Select>
                          {needsFollowUp ? (
                            <FormHelperText id="gender-needs-follow-up">Needs follow-up</FormHelperText>
                          ) : null}
                        </FormControl>
                      );
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="shirt.size"
                    render={({ field }) => {
                      const needsFollowUp = !field.value;
                      return (
                        <FormControl fullWidth>
                          <InputLabel id="review-shirt-size-label">Shirt size</InputLabel>
                          <Select
                            value={field.value ?? ''}
                            name={field.name}
                            onBlur={field.onBlur}
                            inputRef={field.ref}
                            onChange={(event) => {
                              field.onChange(event.target.value);
                            }}
                            labelId="review-shirt-size-label"
                            label="Shirt size"
                            displayEmpty
                            renderValue={(value) => (value ? value : NOT_PROVIDED_LABEL)}
                            inputProps={{
                              'aria-describedby': needsFollowUp ? 'shirt-size-needs-follow-up' : undefined,
                            }}
                          >
                            <MenuItem value="">{NOT_PROVIDED_LABEL}</MenuItem>
                            {SHIRT_SIZES.map((size) => (
                              <MenuItem key={size} value={size}>
                                {size}
                              </MenuItem>
                            ))}
                          </Select>
                          {needsFollowUp ? (
                            <FormHelperText id="shirt-size-needs-follow-up">Needs follow-up</FormHelperText>
                          ) : null}
                        </FormControl>
                      );
                    }}
                  />
                </Grid>
              </Grid>

              <Divider />

              <Typography variant="h6">Address & contact</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12 }}>
                  <Controller
                    control={control}
                    name="address.street"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Street</InputLabel>
                        <OutlinedInput {...field} label="Street" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.city"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>City</InputLabel>
                        <OutlinedInput {...field} label="City" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.county"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>County</InputLabel>
                        <OutlinedInput {...field} label="County" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>
                  <Controller
                    control={control}
                    name="address.state"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>State</InputLabel>
                        <OutlinedInput {...field} label="State" inputProps={{ maxLength: 2 }} />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>
                  <Controller
                    control={control}
                    name="address.zip"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>ZIP</InputLabel>
                        <OutlinedInput {...field} label="ZIP" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.phone_day"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Day phone</InputLabel>
                        <OutlinedInput {...field} label="Day phone" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.phone_mbl"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Mobile phone</InputLabel>
                        <OutlinedInput {...field} label="Mobile phone" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.email"
                    render={({ field }) => (
                      <FormControl error={Boolean(errors.address?.email)} fullWidth>
                        <InputLabel>Email</InputLabel>
                        <OutlinedInput {...field} label="Email" />
                        {errors.address?.email ? (
                          <FormHelperText>{errors.address.email.message}</FormHelperText>
                        ) : null}
                      </FormControl>
                    )}
                  />
                </Grid>
              </Grid>

              <Divider />

              <Typography variant="h6">Emergency contact</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="emerg_contact.name"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Name</InputLabel>
                        <OutlinedInput {...field} label="Name" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="emerg_contact.address.phone"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Phone</InputLabel>
                        <OutlinedInput {...field} label="Phone" />
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="emerg_contact.address.email"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Email</InputLabel>
                        <OutlinedInput {...field} label="Email" />
                      </FormControl>
                    )}
                  />
                </Grid>
              </Grid>

              {isVeteranApp ? (
                <>
                  <Divider />
                  <Typography variant="h6">Service & preferences</Typography>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Controller
                        control={control}
                        name="vet_type"
                        render={({ field }) => {
                          const needsFollowUp = !field.value;
                          return (
                            <FormControl fullWidth>
                              <InputLabel id="review-war-era-label">War era</InputLabel>
                              <Select
                                value={field.value ?? ''}
                                name={field.name}
                                onBlur={field.onBlur}
                                inputRef={field.ref}
                                onChange={(event) => {
                                  field.onChange(event.target.value);
                                }}
                                labelId="review-war-era-label"
                                label="War era"
                                displayEmpty
                                renderValue={(value) => (value ? value : NOT_PROVIDED_LABEL)}
                                inputProps={{
                                  'aria-describedby': needsFollowUp ? 'war-era-needs-follow-up' : undefined,
                                }}
                              >
                                <Option value="">{NOT_PROVIDED_LABEL}</Option>
                                {VET_TYPES.map((value) => (
                                  <Option key={value} value={value}>
                                    {value}
                                  </Option>
                                ))}
                              </Select>
                              {needsFollowUp ? (
                                <FormHelperText id="war-era-needs-follow-up">Needs follow-up</FormHelperText>
                              ) : null}
                            </FormControl>
                          );
                        }}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Controller
                        control={control}
                        name="service.branch"
                        render={({ field }) => (
                          <FormControl fullWidth>
                            <InputLabel>Branch</InputLabel>
                            <Select {...field} label="Branch">
                              {SERVICE_BRANCHES.map((branch) => (
                                <MenuItem key={branch || 'empty'} value={branch}>
                                  {branch || '(none)'}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Controller
                        control={control}
                        name="service.dates"
                        render={({ field }) => (
                          <FormControl fullWidth>
                            <InputLabel>Service dates</InputLabel>
                            <OutlinedInput {...field} label="Service dates" />
                          </FormControl>
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Controller
                        control={control}
                        name="service.rank"
                        render={({ field }) => (
                          <FormControl fullWidth>
                            <InputLabel>Rank</InputLabel>
                            <OutlinedInput {...field} label="Rank" />
                          </FormControl>
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Controller
                        control={control}
                        name="guardian.pref_notes"
                        render={({ field }) => (
                          <FormControl fullWidth>
                            <InputLabel>Guardian preference notes</InputLabel>
                            <OutlinedInput {...field} label="Guardian preference notes" multiline minRows={2} />
                          </FormControl>
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Controller
                        control={control}
                        name="guardian.pref_phone"
                        render={({ field }) => (
                          <FormControl fullWidth>
                            <InputLabel>Preferred guardian phone</InputLabel>
                            <OutlinedInput {...field} label="Preferred guardian phone" />
                          </FormControl>
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Controller
                        control={control}
                        name="guardian.pref_email"
                        render={({ field }) => (
                          <FormControl fullWidth>
                            <InputLabel>Preferred guardian email</InputLabel>
                            <OutlinedInput {...field} label="Preferred guardian email" />
                          </FormControl>
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Controller
                        control={control}
                        name="medical.usesWheelchair"
                        render={({ field }) => (
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={Boolean(field.value)}
                                onChange={(event) => field.onChange(event.target.checked)}
                              />
                            }
                            label="Uses wheelchair"
                          />
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Controller
                        control={control}
                        name="medical.requiresOxygen"
                        render={({ field }) => (
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={Boolean(field.value)}
                                onChange={(event) => field.onChange(event.target.checked)}
                              />
                            }
                            label="Requires oxygen"
                          />
                        )}
                      />
                    </Grid>
                  </Grid>
                </>
              ) : (
                <>
                  <Divider />
                  <Typography variant="h6">Veteran preference</Typography>
                  <Controller
                    control={control}
                    name="veteran.pref_notes"
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Veteran preference notes</InputLabel>
                        <OutlinedInput {...field} label="Veteran preference notes" multiline minRows={2} />
                      </FormControl>
                    )}
                  />
                </>
              )}

              <Divider />

              <Controller
                control={control}
                name="app_status_note"
                render={({ field }) => (
                  <FormControl fullWidth>
                    <InputLabel>Status note</InputLabel>
                    <OutlinedInput {...field} label="Status note" multiline minRows={2} />
                  </FormControl>
                )}
              />
            </Stack>
          </CardContent>
          <CardActions sx={{ flexWrap: 'wrap', gap: 1, justifyContent: 'space-between', px: 2, pb: 2 }}>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Button type="submit" variant="contained" disabled={busy || !canReview}>
                {saving ? 'Saving…' : 'Save corrections'}
              </Button>
              {canAccept ? (
                <Button
                  variant="outlined"
                  color="success"
                  disabled={busy}
                  onClick={handleAcceptClick}
                >
                  {accepting
                    ? isAccepted
                      ? 'Re-syncing…'
                      : 'Accepting…'
                    : isAccepted
                      ? 'Re-sync to logistics'
                      : 'Accept into logistics'}
                </Button>
              ) : null}
            </Stack>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {application.app_status !== 'New' ? (
                <Button
                  disabled={busy || !canReview}
                  onClick={(event) => beginStatusChange('New', event.currentTarget)}
                >
                  Mark New
                </Button>
              ) : null}
              <Button
                disabled={busy || !canReview}
                onClick={(event) => beginStatusChange('Hold', event.currentTarget)}
              >
                Hold
              </Button>
              <Button
                disabled={busy || !canReview}
                color="error"
                ref={rejectTriggerRef}
                onClick={(event) => beginStatusChange('Rejected', event.currentTarget)}
              >
                Reject
              </Button>
              <Button
                disabled={busy || !canReview}
                color="inherit"
                onClick={(event) => beginStatusChange('Trash', event.currentTarget)}
              >
                Trash
              </Button>
            </Stack>
          </CardActions>
        </Card>

        <ReviewUnsavedCorrectionsDialog
          open={unsavedCorrectionsOpen}
          onClose={handleUnsavedCorrectionsClose}
          onDiscard={handleUnsavedCorrectionsDiscard}
          onSaveAndContinue={handleUnsavedCorrectionsSaveClick}
          busy={busy}
        />

        <ReviewApplicationStatusDialog
          open={statusDialog === 'accept' || statusDialog === 'resync'}
          variant={statusDialog === 'resync' ? 'resync' : 'accept'}
          applicantName={formatApplicantDisplayName(watchedName)}
          applicationType={application.type}
          statusNote={watchedStatusNote}
          possibleMatches={possibleMatches}
          acceptedAsRev={application.accepted_as_rev}
          onClose={handleStatusDialogClose}
          onConfirm={handleStatusDialogConfirm}
          busy={busy}
        />

        <ReviewApplicationStatusDialog
          open={statusDialog === 'reject'}
          variant="reject"
          applicantName={formatApplicantDisplayName(watchedName)}
          applicationType={application.type}
          statusNote={watchedStatusNote}
          onClose={handleStatusDialogClose}
          onConfirm={handleStatusDialogConfirm}
          busy={busy}
        />

        <ReviewApplicationStatusDialog
          open={statusDialog === 'trash'}
          variant="trash"
          applicantName={formatApplicantDisplayName(watchedName)}
          applicationType={application.type}
          statusNote={watchedStatusNote}
          onClose={handleStatusDialogClose}
          onConfirm={handleStatusDialogConfirm}
          busy={busy}
        />
      </Stack>
    </form>
  );
}
