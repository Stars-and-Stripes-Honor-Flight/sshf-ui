'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import { Controller } from 'react-hook-form';

import { PhoneNumberInput } from '@/components/main/shared/phone-number-input';
import { normalizeGridProps } from '@/components/main/shared/normalize-grid-props';
import { controls } from '@/styles/theme/controls';

/**
 * Labeled text, multiline, and phone input wired to react-hook-form.
 *
 * @param {object} props
 * @param {object|false} [props.gridProps] Grid2 item props using the `size` API.
 *   Pass `false` to skip the Grid wrapper when the field already sits in a Grid
 *   item, Stack, or sticky card.
 * @param {React.ReactNode} [props.labelAction] Optional control rendered on the
 *   same row as the label. Pass `null` to keep that row even when the action is
 *   hidden, so the field does not jump when the action appears.
 */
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
  labelAction,
  ...other
}) {
  const reactId = React.useId();
  const inputId = `${reactId}-input`;
  const labelId = `${reactId}-label`;
  const skipGrid = gridProps === false;
  const gridSizeProps = skipGrid ? null : normalizeGridProps(gridProps);
  const useLabelActionRow = labelAction !== undefined;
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
  const labelNode = (
    <InputLabel
      htmlFor={inputId}
      id={labelId}
      required={required}
      sx={
        useLabelActionRow
          ? {
              pointerEvents: 'auto',
              position: 'static',
              transform: 'none',
              maxWidth: '100%',
            }
          : { pointerEvents: 'auto' }
      }
    >
      {label}
    </InputLabel>
  );

  const field = (
    <Controller
      control={control}
      name={name}
      rules={resolvedRules}
      render={({ field: controllerField }) => {
        const { ref, ...fieldProps } = controllerField;
        return (
          <FormControl error={Boolean(error)} fullWidth={fullWidth} disabled={disabled}>
            {useLabelActionRow ? (
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ xs: 'stretch', sm: 'center' }}
                justifyContent="space-between"
                spacing={2}
                sx={(theme) => {
                  const size = theme.controls ?? controls;
                  return {
                    mb: theme.spacing(1),
                    minHeight: { xs: size.labelActionRowMinHeightXs, sm: size.height },
                    flexWrap: 'wrap',
                    rowGap: theme.spacing(1),
                  };
                }}
              >
                {labelNode}
                {labelAction ? (
                  <Box
                    sx={(theme) => {
                      const size = theme.controls ?? controls;
                      return {
                        flexShrink: 0,
                        whiteSpace: 'nowrap',
                        '& > *': { minHeight: { xs: size.heightMobile, sm: 'auto' } },
                        '& .MuiButton-root': {
                          minHeight: { xs: size.heightMobile, md: size.height },
                          '--Button-minHeight': { xs: size.heightMobile, md: size.height },
                          fontSize: size.fontSize,
                        },
                      };
                    }}
                  >
                    {labelAction}
                  </Box>
                ) : null}
              </Stack>
            ) : (
              labelNode
            )}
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
                value={fieldProps.value ?? ''}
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
