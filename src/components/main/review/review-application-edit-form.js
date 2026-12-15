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
import { Warning } from '@phosphor-icons/react/dist/ssr/Warning';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { toast } from '@/components/core/toaster';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { Option } from '@/components/core/option';
import { ReviewApplicationStatusDialog } from '@/components/main/review/review-application-status-dialog';
import {
  ReviewPossibleMatches,
  ReviewPossibleMatchesLoadFailedAlert,
} from '@/components/main/review/review-possible-matches';
import { useReviewApplicationPossibleMatches } from '@/hooks/use-review-application-possible-matches';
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

const ERROR_FIELD_FOCUS_ORDER = [
  'name.first',
  'name.last',
  'address.email',
  'emerg_contact.address.email',
  'guardian.pref_email',
];

const STATUS_NOTE_FIELD_ID = 'review-app-status-note';
const REJECT_REASON_ERROR_ID = 'review-reject-reason-error';

const FIELD_LABELS = {
  'name.first': 'First name',
  'name.last': 'Last name',
  'address.email': 'Email',
  'emerg_contact.address.email': 'Emergency contact email',
  'guardian.pref_email': 'Preferred guardian email',
};

const ACTION_BUTTON_SX = { minHeight: { xs: 44, sm: 36 } };
const DIALOG_BUTTON_SX = { minHeight: { xs: 44, sm: 36 } };
const FEEDBACK_SCROLL_MARGIN_TOP = '80px';
const VALIDATION_HEADER_CLEARANCE_PX = 80;

function fieldInputId(name) {
  return `review-field-${name.replace(/\./g, '-')}`;
}

function fieldHelperTextId(name) {
  return `${fieldInputId(name)}-helper-text`;
}

function fieldFormControlElement(fieldElement) {
  return fieldElement?.closest?.('.MuiFormControl-root') ?? fieldElement;
}

function joinDescribedBy(...ids) {
  const value = ids.filter(Boolean).join(' ');
  return value || undefined;
}

function collectErrorFieldPaths(formErrors, paths = [], prefix = '') {
  for (const [key, value] of Object.entries(formErrors || {})) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value?.message && typeof value.message === 'string') {
      paths.push(path);
    } else if (value && typeof value === 'object') {
      collectErrorFieldPaths(value, paths, path);
    }
  }
  return paths;
}

function formatErrorTreeSummary(formErrors) {
  const messages = [];
  const visit = (node, prefix = '') => {
    for (const [key, value] of Object.entries(node || {})) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (value?.message && typeof value.message === 'string') {
        const label = FIELD_LABELS[path];
        messages.push(label ? `${label}: ${value.message}` : value.message);
      } else if (value && typeof value === 'object') {
        visit(value, path);
      }
    }
  };
  visit(formErrors);
  return messages.join('. ');
}

function formatSaveValidationSummary(formErrors) {
  const paths = collectErrorFieldPaths(formErrors);
  if (paths.length > 1) {
    const labels = paths.map((path) => FIELD_LABELS[path] || path);
    return `${paths.length} fields need fixing: ${labels.join(', ')}.`;
  }
  return formatErrorTreeSummary(formErrors);
}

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

function NeedsFollowUpHint({ id }) {
  return (
    <FormHelperText
      id={id}
      sx={(theme) => ({
        color: theme.palette.mode === 'dark' ? theme.palette.warning.light : '#9A4F00',
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
      })}
    >
      <Warning size={16} weight="fill" aria-hidden />
      Needs follow-up
    </FormHelperText>
  );
}

function LabeledOutlinedField({
  name,
  label,
  field,
  error,
  multiline,
  minRows,
  inputProps,
  describedBy,
  required,
  inputId: inputIdOverride,
}) {
  const inputId = inputIdOverride ?? fieldInputId(name);
  const helperId = fieldHelperTextId(name);
  const ariaDescribedBy = joinDescribedBy(error ? helperId : null, describedBy);
  return (
    <FormControl error={Boolean(error)} fullWidth>
      <InputLabel htmlFor={inputId} required={required}>
        {label}
      </InputLabel>
      <OutlinedInput
        id={inputId}
        {...field}
        label={label}
        multiline={multiline}
        minRows={minRows}
        inputProps={{
          ...inputProps,
          ...(ariaDescribedBy ? { 'aria-describedby': ariaDescribedBy } : {}),
        }}
      />
      {error ? (
        <FormHelperText id={helperId}>{error.message}</FormHelperText>
      ) : null}
    </FormControl>
  );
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
  const [unsavedDialogDisableRestoreFocus, setUnsavedDialogDisableRestoreFocus] = React.useState(false);
  const [pendingStatus, setPendingStatus] = React.useState(null);
  const [statusDialog, setStatusDialog] = React.useState(null);
  const [validatedFormValues, setValidatedFormValues] = React.useState(null);
  const statusTriggerRef = React.useRef(null);
  const rejectTriggerRef = React.useRef(null);
  const acceptTriggerRef = React.useRef(null);
  const feedbackAlertRef = React.useRef(null);
  const validationSummaryFocusRef = React.useRef(null);
  const pendingValidationFocusRef = React.useRef(null);
  const pendingUnsavedMultiFieldValidationRef = React.useRef(false);
  const retryReturnFocusRef = React.useRef(null);
  const prevApplicationIdRef = React.useRef(initialApplication._id);
  const dialogTargetIdRef = React.useRef(null);
  const possibleMatchesFetch = useReviewApplicationPossibleMatches(application);
  const { matches: possibleMatches, loading: possibleMatchesLoading, loadFailed: possibleMatchesLoadFailed } =
    possibleMatchesFetch;

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setFocus,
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
  const watchedGender = useWatch({ control, name: 'gender' });
  const watchedShirtSize = useWatch({ control, name: 'shirt.size' });
  const watchedVetType = useWatch({ control, name: 'vet_type' });

  const isVeteranApp = application.type === REVIEW_APPLICATION_TYPES.VETERAN;
  const isAccepted = application.app_status === 'Accepted';

  const showRejectReasonError =
    statusDialog === 'reject' && !String(watchedStatusNote || '').trim();

  const missingFollowUpFields = React.useMemo(() => {
    if (!isVeteranApp) {
      return [];
    }
    const missing = [];
    if (!watchedGender) {
      missing.push('gender');
    }
    if (!watchedShirtSize) {
      missing.push('shirt size');
    }
    if (!watchedVetType) {
      missing.push('war era');
    }
    return missing;
  }, [isVeteranApp, watchedGender, watchedShirtSize, watchedVetType]);

  React.useEffect(() => {
    onNavigationReady?.({ isDirty });
  }, [isDirty, onNavigationReady]);

  React.useEffect(() => {
    setApplication(initialApplication);
    reset(applicationToFormDefaults(initialApplication));
    if (prevApplicationIdRef.current !== initialApplication._id) {
      prevApplicationIdRef.current = initialApplication._id;
      dialogTargetIdRef.current = null;
      setStatusDialog(null);
      setUnsavedCorrectionsOpen(false);
      setPendingStatus(null);
      setValidatedFormValues(null);
      setLastAcceptResult(null);
      setBanner(null);
      setValidationSummary(null);
    }
  }, [initialApplication, reset]);

  React.useEffect(() => {
    if (!banner) {
      return;
    }
    const node = feedbackAlertRef.current;
    if (!node) {
      return;
    }
    if (typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    node.focus({ preventScroll: true });
  }, [banner]);

  const unsavedCorrections = hasUnsavedCorrections(dirtyFields);

  const logisticsHref = isVeteranApp
    ? paths.main.veterans.details(application._id)
    : paths.main.guardians.details(application._id);

  const persistApplication = React.useCallback(
    (updated) => {
      setApplication(updated);
      reset(applicationToFormDefaults(updated));
      onApplicationUpdated?.(updated);
    },
    [reset, onApplicationUpdated]
  );

  const saveFormValues = React.useCallback(
    async (formValues) => {
      const payload = prepareReviewApplicationPayload(application, formValues);
      const updated = await api.updateReviewApplication(application._id, payload);
      persistApplication(updated);
      return updated;
    },
    [application, persistApplication]
  );

  const focusFirstField = React.useCallback(
    (fieldPath) => {
      if (!fieldPath) {
        return;
      }
      setFocus(fieldPath);
      const element =
        document.getElementById(fieldInputId(fieldPath)) ||
        document.querySelector(`[name="${fieldPath}"]`);
      if (element && typeof element.scrollIntoView === 'function') {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      element?.focus({ preventScroll: true });
    },
    [setFocus]
  );

  const applyValidationSummaryFocus = React.useCallback(
    (fieldPath) => {
      if (!fieldPath) {
        return;
      }

      const feedback = feedbackAlertRef.current;
      if (feedback && typeof feedback.scrollIntoView === 'function') {
        feedback.scrollIntoView({ block: 'start' });
      }

      setFocus(fieldPath);
      const element =
        document.getElementById(fieldInputId(fieldPath)) ||
        document.querySelector(`[name="${fieldPath}"]`);
      if (!element) {
        return;
      }

      const fieldControl = fieldFormControlElement(element);
      const rect = fieldControl.getBoundingClientRect();
      const offScreen =
        rect.top < VALIDATION_HEADER_CLEARANCE_PX || rect.bottom > window.innerHeight;
      if (offScreen && fieldControl && typeof fieldControl.scrollIntoView === 'function') {
        fieldControl.scrollIntoView({ block: 'center' });
      }
      element.focus({ preventScroll: true });
    },
    [setFocus]
  );

  React.useLayoutEffect(() => {
    if (!validationSummary || pendingUnsavedMultiFieldValidationRef.current) {
      return;
    }
    const fieldPath = validationSummaryFocusRef.current;
    validationSummaryFocusRef.current = null;
    applyValidationSummaryFocus(fieldPath);
  }, [validationSummary, applyValidationSummaryFocus]);

  const showValidationErrors = React.useCallback((formErrors) => {
    validationSummaryFocusRef.current = findFirstErrorPath(formErrors);
    setValidationSummary(formatErrorTreeSummary(formErrors));
  }, []);

  const showSaveValidationErrors = React.useCallback((formErrors) => {
    validationSummaryFocusRef.current = findFirstErrorPath(formErrors);
    setValidationSummary(formatSaveValidationSummary(formErrors));
  }, []);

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
    showSaveValidationErrors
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
      const returnFocus = retryReturnFocusRef.current || statusTriggerRef.current;
      retryReturnFocusRef.current = null;
      requestAnimationFrame(() => returnFocus?.focus());
    } catch (error) {
      setBanner({
        severity: 'error',
        message: error.message,
        onRetry: () => {
          retryReturnFocusRef.current = statusTriggerRef.current;
          void applyStatusChange(nextStatus);
        },
      });
    } finally {
      setStatusUpdating(false);
    }
  };

  const continueStatusAfterCorrections = (nextStatus) => {
    if (nextStatus === 'Rejected') {
      dialogTargetIdRef.current = application._id;
      setStatusDialog('reject');
      return;
    }
    if (nextStatus === 'Trash') {
      dialogTargetIdRef.current = application._id;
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
  };

  const handleUnsavedCorrectionsDiscard = () => {
    setUnsavedCorrectionsOpen(false);
    const statusNote = getValues('app_status_note');
    reset({
      ...applicationToFormDefaults(application),
      app_status_note: statusNote,
    });
    const nextStatus = pendingStatus;
    setPendingStatus(null);
    continueStatusAfterCorrections(nextStatus);
  };

  const handleUnsavedCorrectionsSaveClick = handleSubmit(
    async (values) => {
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
    },
    (formErrors) => {
      const firstPath = findFirstErrorPath(formErrors);
      setUnsavedDialogDisableRestoreFocus(true);
      setUnsavedCorrectionsOpen(false);
      setPendingStatus(null);
      const invalidPaths = collectErrorFieldPaths(formErrors);
      if (invalidPaths.length > 1) {
        pendingValidationFocusRef.current = firstPath;
        pendingUnsavedMultiFieldValidationRef.current = true;
        setValidationSummary(formatSaveValidationSummary(formErrors));
      } else {
        pendingValidationFocusRef.current = firstPath;
        pendingUnsavedMultiFieldValidationRef.current = false;
        setValidationSummary(null);
      }
      setBanner(null);
    }
  );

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
            setBanner({
              severity: 'error',
              message: error.message,
              onRetry: () => {
                retryReturnFocusRef.current = acceptTriggerRef.current;
                void runAcceptWithOptionalSave(formValues);
              },
            });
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
        if (retryReturnFocusRef.current) {
          const returnFocus = retryReturnFocusRef.current;
          retryReturnFocusRef.current = null;
          requestAnimationFrame(() => returnFocus?.focus());
        }
      } catch (error) {
        const conflict = getAcceptConflictMessage(error);
        if (conflict) {
          setBanner({ severity: 'warning', message: conflict });
        } else if (error.status !== 409) {
          setBanner({
            severity: 'error',
            message: error.message,
            onRetry: () => {
              retryReturnFocusRef.current = acceptTriggerRef.current;
              void runAcceptWithOptionalSave(formValues);
            },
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
        dialogTargetIdRef.current = application._id;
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
    dialogTargetIdRef.current = null;
    setStatusDialog((current) => {
      if (current === 'reject') {
        rejectTriggerRef.current?.focus();
      }
      return null;
    });
    setValidatedFormValues(null);
  };

  const handleStatusDialogConfirm = async () => {
    const targetId = dialogTargetIdRef.current;
    dialogTargetIdRef.current = null;
    if (targetId && targetId !== application._id) {
      setStatusDialog(null);
      setValidatedFormValues(null);
      return;
    }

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
              <ReviewPossibleMatches
                key={application._id}
                application={application}
                fetchState={possibleMatchesFetch}
              />
              <ReviewPossibleMatchesLoadFailedAlert visible={possibleMatchesLoadFailed} />
              {validationSummary || banner ? (
                <Box
                  ref={feedbackAlertRef}
                  tabIndex={-1}
                  sx={{ outline: 'none', scrollMarginTop: FEEDBACK_SCROLL_MARGIN_TOP }}
                >
                  {validationSummary ? (
                    <Alert severity="error" role="alert">
                      {validationSummary}
                    </Alert>
                  ) : null}
                  {banner ? (
                    <Alert
                      severity={banner.severity}
                      role="alert"
                      sx={validationSummary ? { mt: validationSummary ? 1 : 0 } : undefined}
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
                </Box>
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
                    render={({ field }) => {
                      const inputId = fieldInputId('name.first');
                      const firstNameError = errors.name?.first;
                      const helperId = fieldHelperTextId('name.first');
                      return (
                      <FormControl error={Boolean(firstNameError)} fullWidth>
                        <InputLabel htmlFor={inputId} required>
                          First name
                        </InputLabel>
                        <OutlinedInput
                          id={inputId}
                          {...field}
                          label="First name"
                          inputProps={
                            firstNameError ? { 'aria-describedby': helperId } : undefined
                          }
                        />
                        {firstNameError ? (
                          <FormHelperText id={helperId}>{firstNameError.message}</FormHelperText>
                        ) : null}
                      </FormControl>
                    );
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Controller
                    control={control}
                    name="name.middle"
                    render={({ field }) => {
                      const inputId = fieldInputId('name.middle');
                      return (
                      <FormControl fullWidth>
                        <InputLabel htmlFor={inputId}>Middle name</InputLabel>
                        <OutlinedInput id={inputId} {...field} label="Middle name" />
                      </FormControl>
                    );
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Controller
                    control={control}
                    name="name.last"
                    render={({ field }) => {
                      const inputId = fieldInputId('name.last');
                      const lastNameError = errors.name?.last;
                      const helperId = fieldHelperTextId('name.last');
                      return (
                      <FormControl error={Boolean(lastNameError)} fullWidth>
                        <InputLabel htmlFor={inputId} required>
                          Last name
                        </InputLabel>
                        <OutlinedInput
                          id={inputId}
                          {...field}
                          label="Last name"
                          inputProps={
                            lastNameError ? { 'aria-describedby': helperId } : undefined
                          }
                        />
                        {lastNameError ? (
                          <FormHelperText id={helperId}>{lastNameError.message}</FormHelperText>
                        ) : null}
                      </FormControl>
                    );
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Controller
                    control={control}
                    name="name.nickname"
                    render={({ field }) => {
                      const inputId = fieldInputId('name.nickname');
                      return (
                      <FormControl fullWidth>
                        <InputLabel htmlFor={inputId}>Nickname</InputLabel>
                        <OutlinedInput id={inputId} {...field} label="Nickname" />
                      </FormControl>
                    );
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="birth_date"
                    render={({ field }) => {
                      const inputId = fieldInputId('birth_date');
                      return (
                      <FormControl fullWidth>
                        <InputLabel htmlFor={inputId}>{birthDateLabel}</InputLabel>
                        <OutlinedInput id={inputId} {...field} label={birthDateLabel} />
                      </FormControl>
                    );
                    }}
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
                          {needsFollowUp ? <NeedsFollowUpHint id="gender-needs-follow-up" /> : null}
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
                          {needsFollowUp ? <NeedsFollowUpHint id="shirt-size-needs-follow-up" /> : null}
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
                      <LabeledOutlinedField name="address.street" label="Street" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.city"
                    render={({ field }) => (
                      <LabeledOutlinedField name="address.city" label="City" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.county"
                    render={({ field }) => (
                      <LabeledOutlinedField name="address.county" label="County" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>
                  <Controller
                    control={control}
                    name="address.state"
                    render={({ field }) => (
                      <LabeledOutlinedField
                        name="address.state"
                        label="State"
                        field={field}
                        inputProps={{ maxLength: 2 }}
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>
                  <Controller
                    control={control}
                    name="address.zip"
                    render={({ field }) => (
                      <LabeledOutlinedField name="address.zip" label="ZIP" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.phone_day"
                    render={({ field }) => (
                      <LabeledOutlinedField name="address.phone_day" label="Day phone" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.phone_mbl"
                    render={({ field }) => (
                      <LabeledOutlinedField name="address.phone_mbl" label="Mobile phone" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="address.email"
                    render={({ field }) => (
                      <LabeledOutlinedField
                        name="address.email"
                        label="Email"
                        field={field}
                        error={errors.address?.email}
                      />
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
                      <LabeledOutlinedField name="emerg_contact.name" label="Name" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="emerg_contact.address.phone"
                    render={({ field }) => (
                      <LabeledOutlinedField name="emerg_contact.address.phone" label="Phone" field={field} />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={control}
                    name="emerg_contact.address.email"
                    render={({ field }) => (
                      <LabeledOutlinedField
                        name="emerg_contact.address.email"
                        label="Emergency contact email"
                        field={field}
                        error={errors.emerg_contact?.address?.email}
                      />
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
                              {needsFollowUp ? <NeedsFollowUpHint id="war-era-needs-follow-up" /> : null}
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
                            <InputLabel id="review-service-branch-label">Branch</InputLabel>
                            <Select {...field} labelId="review-service-branch-label" label="Branch">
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
                          <LabeledOutlinedField name="service.dates" label="Service dates" field={field} />
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Controller
                        control={control}
                        name="service.rank"
                        render={({ field }) => (
                          <LabeledOutlinedField name="service.rank" label="Rank" field={field} />
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Controller
                        control={control}
                        name="guardian.pref_notes"
                        render={({ field }) => (
                          <LabeledOutlinedField
                            name="guardian.pref_notes"
                            label="Guardian preference notes"
                            field={field}
                            multiline
                            minRows={2}
                          />
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Controller
                        control={control}
                        name="guardian.pref_phone"
                        render={({ field }) => (
                          <LabeledOutlinedField
                            name="guardian.pref_phone"
                            label="Preferred guardian phone"
                            field={field}
                          />
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Controller
                        control={control}
                        name="guardian.pref_email"
                        render={({ field }) => (
                          <LabeledOutlinedField
                            name="guardian.pref_email"
                            label="Preferred guardian email"
                            field={field}
                            error={errors.guardian?.pref_email}
                          />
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
                      <LabeledOutlinedField
                        name="veteran.pref_notes"
                        label="Veteran preference notes"
                        field={field}
                        multiline
                        minRows={2}
                      />
                    )}
                  />
                </>
              )}

              <Divider />

              <Controller
                control={control}
                name="app_status_note"
                render={({ field }) => (
                  <LabeledOutlinedField
                    name="app_status_note"
                    label="Status note"
                    field={field}
                    multiline
                    minRows={2}
                    inputId={STATUS_NOTE_FIELD_ID}
                    describedBy={showRejectReasonError ? REJECT_REASON_ERROR_ID : undefined}
                  />
                )}
              />
            </Stack>
          </CardContent>
          <CardActions sx={{ flexWrap: 'wrap', gap: 1, justifyContent: 'space-between', px: 2, pb: 2 }}>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Button type="submit" variant="contained" disabled={busy || !canReview} sx={ACTION_BUTTON_SX}>
                {saving ? 'Saving…' : 'Save corrections'}
              </Button>
              {canAccept ? (
                <Button
                  ref={acceptTriggerRef}
                  variant="outlined"
                  color="success"
                  disabled={busy}
                  sx={ACTION_BUTTON_SX}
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
                  sx={ACTION_BUTTON_SX}
                  onClick={(event) => beginStatusChange('New', event.currentTarget)}
                >
                  Mark New
                </Button>
              ) : null}
              <Button
                disabled={busy || !canReview}
                sx={ACTION_BUTTON_SX}
                onClick={(event) => beginStatusChange('Hold', event.currentTarget)}
              >
                Hold
              </Button>
              <Button
                disabled={busy || !canReview}
                color="error"
                ref={rejectTriggerRef}
                sx={ACTION_BUTTON_SX}
                onClick={(event) => beginStatusChange('Rejected', event.currentTarget)}
              >
                Reject
              </Button>
              <Button
                disabled={busy || !canReview}
                color="inherit"
                sx={ACTION_BUTTON_SX}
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
          disableRestoreFocus={unsavedDialogDisableRestoreFocus}
          onExited={() => {
            setUnsavedDialogDisableRestoreFocus(false);
            const fieldPath = pendingValidationFocusRef.current;
            const useSummaryFocus = pendingUnsavedMultiFieldValidationRef.current;
            pendingValidationFocusRef.current = null;
            pendingUnsavedMultiFieldValidationRef.current = false;
            if (!fieldPath) {
              return;
            }
            requestAnimationFrame(() => {
              if (useSummaryFocus) {
                applyValidationSummaryFocus(fieldPath);
              } else {
                focusFirstField(fieldPath);
              }
            });
          }}
        />

        <ReviewApplicationStatusDialog
          open={statusDialog === 'accept' || statusDialog === 'resync'}
          variant={statusDialog === 'resync' ? 'resync' : 'accept'}
          applicantName={formatApplicantDisplayName(watchedName)}
          applicationType={application.type}
          statusNote={watchedStatusNote}
          possibleMatches={possibleMatches}
          acceptedAsRev={application.accepted_as_rev}
          isDirty={isDirty}
          missingFollowUpFields={missingFollowUpFields}
          possibleMatchesLoading={possibleMatchesLoading}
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
          statusNoteFieldId={STATUS_NOTE_FIELD_ID}
          rejectReasonErrorId={REJECT_REASON_ERROR_ID}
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
