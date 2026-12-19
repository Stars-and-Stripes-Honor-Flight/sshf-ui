'use client';

import * as React from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';

import { formatPhoneNumber } from '@/lib/format-phone-number';
import { PhoneNumberInput } from '@/components/main/shared/phone-number-input';

/**
 * Inline roster mobile phone editor (issue #281). Legacy 10-digit values display formatted;
 * blur saves only after the user edits the field.
 */
export function RosterMobilePhoneField({
  value,
  onBlur,
  disabled = false,
  placeholder = 'Mobile',
  maxWidth = 170,
  inputProps = {},
  autoFocus = false,
  clickToEdit = false,
  onEditCancel,
  onEditComplete,
  onEditTab,
  onOptimisticSave,
  onOptimisticSettled,
}) {
  const [localValue, setLocalValue] = React.useState(() => formatPhoneNumber(value ?? ''));
  const [isSaving, setIsSaving] = React.useState(false);
  const userEditedRef = React.useRef(false);
  const cancelledRef = React.useRef(false);
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    setLocalValue(formatPhoneNumber(value ?? ''));
    userEditedRef.current = false;
  }, [value]);

  React.useLayoutEffect(() => {
    if (!autoFocus) {
      return;
    }
    inputRef.current?.focus();
  }, [autoFocus]);

  const commitBlur = async ({ tabDirection = 0 } = {}) => {
    if (cancelledRef.current) {
      return;
    }
    if (!userEditedRef.current) {
      if (tabDirection) {
        onEditTab?.(tabDirection);
      } else if (clickToEdit) {
        onEditComplete?.();
      }
      return;
    }
    const formatted = formatPhoneNumber(localValue);
    if (formatted === formatPhoneNumber(value ?? '')) {
      if (tabDirection) {
        onEditTab?.(tabDirection);
      } else if (clickToEdit) {
        onEditComplete?.();
      }
      return;
    }
    onOptimisticSave?.(formatted);
    if (tabDirection) {
      if (onEditTab) {
        onEditTab(tabDirection);
      } else if (clickToEdit) {
        onEditComplete?.();
      }
    } else if (clickToEdit) {
      onEditComplete?.();
    }
    setIsSaving(true);
    try {
      await onBlur(formatted);
      onOptimisticSettled?.(true);
    } catch {
      onOptimisticSettled?.(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <TextField
      size="small"
      placeholder={placeholder}
      disabled={disabled || isSaving}
      variant="outlined"
      sx={{ maxWidth, position: 'relative' }}
      inputRef={inputRef}
      slotProps={{
        input: {
          disableInjectingGlobalStyles: true,
          inputComponent: PhoneNumberInput,
          inputProps: {
            value: localValue,
            onChange: (next) => {
              userEditedRef.current = true;
              setLocalValue(next);
            },
            onBlur: () => {
              void commitBlur().catch(() => {});
            },
            onKeyDown: (event) => {
              if (!clickToEdit) {
                return;
              }
              if (event.key === 'Escape') {
                event.preventDefault();
                cancelledRef.current = true;
                onEditCancel?.();
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                void commitBlur().catch(() => {});
              }
              if (event.key === 'Tab') {
                event.preventDefault();
                void commitBlur({ tabDirection: event.shiftKey ? -1 : 1 }).catch(() => {});
              }
            },
            disabled: disabled || isSaving,
            inputProps,
          },
          endAdornment: isSaving ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null,
        },
      }}
      // MUI TextField controlled shell; PhoneNumberInput owns the value.
      value={localValue}
      onChange={() => {}}
    />
  );
}
