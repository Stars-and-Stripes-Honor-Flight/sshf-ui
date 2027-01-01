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
  const reactId = React.useId();
  const inputId = `${reactId}-input`;
  const labelId = `${reactId}-label`;
  const skipGrid = gridProps === false;
  const gridSizeProps = skipGrid ? null : normalizeGridProps(gridProps);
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

  const field = (
    <Controller
      control={control}
      name={name}
      rules={resolvedRules}
      render={({ field: controllerField }) => {
        const { ref, ...fieldProps } = controllerField;
        return (
          <FormControl error={Boolean(error)} fullWidth={fullWidth} disabled={disabled}>
            <InputLabel htmlFor={inputId} id={labelId} required={required} sx={{ pointerEvents: 'auto' }}>
              {label}
            </InputLabel>
            {phone ? (
              <OutlinedInput
                value={controllerField.value ?? ''}
                onChange={() => {}}
                inputRef={ref}
                className={className}
                placeholder={placeholder}
                inputComponent={PhoneNumberInput}
                sx={mergedSx}
                inputProps={{
                  value: controllerField.value ?? '',
                  onChange: controllerField.onChange,
                  onBlur: controllerField.onBlur,
                  name: controllerField.name,
                  disabled,
                  placeholder,
                  inputProps: resolvedInputProps,
                }}
                {...sizeProps}
                {...outlinedInputProps}
                {...other}
                id={inputId}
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
                id={inputId}
              />
            )}
            {error ? <FormHelperText>{error.message}</FormHelperText> : null}
          </FormControl>
        );
      }}
    />
  );

  if (skipGrid) {
    return field;
  }

  return <Grid {...gridSizeProps}>{field}</Grid>;
}
