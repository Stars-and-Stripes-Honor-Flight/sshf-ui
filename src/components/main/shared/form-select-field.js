'use client';

import * as React from 'react';
import { Controller } from 'react-hook-form';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import Grid from '@mui/material/Grid2';
import { Option } from '@/components/core/option';
import { normalizeGridProps } from '@/components/main/shared/normalize-grid-props';

export function FormSelectField({
  control,
  name,
  label,
  error,
  required = false,
  rules,
  fullWidth = true,
  options = [],
  gridProps = {},
  disabled = false,
  size,
  className,
  ...other
}) {
  const reactId = React.useId();
  const selectId = `${reactId}-select`;
  const labelId = `${reactId}-label`;
  const skipGrid = gridProps === false;
  const gridSizeProps = skipGrid ? null : normalizeGridProps(gridProps);
  const sizeProps = size !== undefined ? { size } : {};
  const resolvedRules = required ? { required: `${label} is required`, ...rules } : rules;

  const field = (
    <Controller
      control={control}
      name={name}
      rules={resolvedRules}
      render={({ field: controllerField }) => (
        <FormControl error={Boolean(error)} fullWidth={fullWidth} disabled={disabled}>
          <InputLabel
            htmlFor={selectId}
            id={labelId}
            required={required}
            sx={{ pointerEvents: 'auto' }}
            onMouseDown={(event) => {
              event.preventDefault();
              document.getElementById(selectId)?.dispatchEvent(
                new MouseEvent('mousedown', { bubbles: true, cancelable: true })
              );
            }}
          >
            {label}
          </InputLabel>
          <Select
            {...controllerField}
            className={className}
            SelectDisplayProps={{ 'data-form-field-name': name }}
            {...sizeProps}
            {...other}
            id={selectId}
            labelId={labelId}
          >
            {options.map((option, index) => (
              <Option
                key={`${option.value}-${index}`}
                value={option.value}
                disabled={option.disabled}
                sx={option.sx}
              >
                {option.label}
              </Option>
            ))}
          </Select>
          {error ? <FormHelperText>{error.message}</FormHelperText> : null}
        </FormControl>
      )}
    />
  );

  if (skipGrid) {
    return field;
  }

  return <Grid {...gridSizeProps}>{field}</Grid>;
}
