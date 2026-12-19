'use client';

import * as React from 'react';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import { Controller } from 'react-hook-form';

import { PhoneNumberInput } from '@/components/main/shared/phone-number-input';
import { normalizeGridProps } from '@/components/main/shared/normalize-grid-props';

export function FormTextField({
  control,
  name,
  label,
  error,
  required = false,
  fullWidth = true,
  rules,
  type = 'text',
  multiline = false,
  rows = 1,
  inputProps = {},
  InputProps,
  gridProps = {},
  disabled = false,
  phone = false,
  size,
  placeholder,
  className,
  sx,
  ...other
}) {
  const gridSizeProps = normalizeGridProps(gridProps);
  const multilineSx = multiline ? { '& textarea': { resize: 'vertical' } } : undefined;
  const mergedSx = multilineSx ? (sx ? [multilineSx, sx] : multilineSx) : sx;
  const resolvedInputProps =
    multiline && !phone
      ? {
          ...inputProps,
          style: { resize: 'vertical', ...(inputProps.style ?? {}) },
        }
      : inputProps;
  const outlinedInputProps = InputProps ?? {};
  const sizeProps = size !== undefined ? { size } : {};
  const resolvedRules = required ? { required: `${label} is required`, ...rules } : rules;

  return (
    <Grid {...gridSizeProps}>
      <Controller
        control={control}
        name={name}
        rules={resolvedRules}
        render={({ field }) => {
          const { ref, ...fieldProps } = field;
          return (
            <FormControl error={Boolean(error)} fullWidth={fullWidth} disabled={disabled}>
              <InputLabel required={required}>{label}</InputLabel>
              {phone ? (
                <OutlinedInput
                  value={field.value ?? ''}
                  onChange={() => {}}
                  inputRef={ref}
                  className={className}
                  placeholder={placeholder}
                  inputComponent={PhoneNumberInput}
                  sx={mergedSx}
                  inputProps={{
                    value: field.value ?? '',
                    onChange: field.onChange,
                    onBlur: field.onBlur,
                    name: field.name,
                    disabled,
                    placeholder,
                    inputProps: resolvedInputProps,
                  }}
                  {...sizeProps}
                  {...outlinedInputProps}
                  {...other}
                />
              ) : (
                <OutlinedInput
                  {...fieldProps}
                  inputRef={ref}
                  type={type}
                  multiline={multiline}
                  rows={rows}
                  className={className}
                  placeholder={placeholder}
                  inputProps={resolvedInputProps}
                  sx={mergedSx}
                  {...sizeProps}
                  {...outlinedInputProps}
                  {...other}
                />
              )}
              {error ? <FormHelperText>{error.message}</FormHelperText> : null}
            </FormControl>
          );
        }}
      />
    </Grid>
  );
}
