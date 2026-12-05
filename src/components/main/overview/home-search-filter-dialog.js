'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';

import { shapeCondition } from '@/lib/home-search-parse';

function fieldsForTypes(catalog, types) {
  const selected = types?.length === 1 ? types[0] : null;
  return catalog.fields.filter((field) => !selected || field.recordTypes.includes(selected));
}

function groupFields(fields) {
  const groups = new Map();
  for (const field of fields) {
    const list = groups.get(field.group) ?? [];
    list.push(field);
    groups.set(field.group, list);
  }
  return groups;
}

export function HomeSearchFilterDialog({ open, onClose, catalog, types, onAdd }) {
  const [fieldName, setFieldName] = React.useState('');
  const [operator, setOperator] = React.useState('');
  const [value, setValue] = React.useState('');
  const [valueTo, setValueTo] = React.useState('');
  const [multiValue, setMultiValue] = React.useState([]);

  const availableFields = React.useMemo(
    () => (catalog ? fieldsForTypes(catalog, types) : []),
    [catalog, types]
  );
  const fieldDef = availableFields.find((entry) => entry.field === fieldName);

  React.useEffect(() => {
    if (!open) {
      setFieldName('');
      setOperator('');
      setValue('');
      setValueTo('');
      setMultiValue([]);
    }
  }, [open]);

  React.useEffect(() => {
    setOperator('');
    setValue('');
    setValueTo('');
    setMultiValue([]);
  }, [fieldName]);

  const showValue = fieldDef && operator && operator !== 'is_empty' && operator !== 'is_not_empty';
  const isBetween = operator === 'between';

  const handleAdd = () => {
    if (!fieldDef || !operator) {
      return;
    }
    let shaped;
    if (fieldDef.type === 'enum' && operator !== 'is_empty' && operator !== 'is_not_empty') {
      const isMulti =
        fieldDef.field === 'vet_type' && (operator === 'is' || operator === 'is_not');
      const selectedValue = isMulti ? multiValue : [multiValue[0] ?? value];
      const resolved = selectedValue
        .filter(Boolean)
        .map((entry) => {
          const option = fieldDef.options.find((item) => item.value === entry || item.label === entry);
          return isMulti ? option?.value ?? entry : option?.label ?? option?.value ?? entry;
        });
      shaped = shapeCondition(fieldDef, { op: operator, value: isMulti ? resolved : resolved[0] });
    } else if (isBetween) {
      shaped = shapeCondition(fieldDef, { op: operator, value, valueTo });
    } else {
      shaped = shapeCondition(fieldDef, { op: operator, value });
    }
    onAdd(shaped);
    onClose();
  };

  const canAdd =
    fieldDef
    && operator
    && (operator === 'is_empty'
      || operator === 'is_not_empty'
      || (isBetween && value !== '' && valueTo !== '')
      || (showValue && fieldDef.type !== 'enum' && value !== '')
      || (showValue && fieldDef.type === 'enum' && (multiValue.length > 0 || value !== '')));

  const groups = groupFields(availableFields);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="home-add-filter-title"
      TransitionProps={{ timeout: 0 }}
    >
      <DialogTitle id="home-add-filter-title">Add filter</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            select
            fullWidth
            label="Field"
            value={fieldName}
            onChange={(event) => setFieldName(event.target.value)}
          >
            {[...groups.entries()].flatMap(([group, fields]) => [
              <ListSubheader key={`group-${group}`}>{group}</ListSubheader>,
              ...fields.map((field) => (
                <MenuItem key={field.field} value={field.field}>
                  {field.label}
                </MenuItem>
              )),
            ])}
          </TextField>

          {fieldDef ? (
            <TextField
              select
              fullWidth
              label="Operator"
              value={operator}
              onChange={(event) => setOperator(event.target.value)}
            >
              {fieldDef.operators.map((op) => (
                <MenuItem key={op} value={op}>
                  {op}
                </MenuItem>
              ))}
            </TextField>
          ) : null}

          {showValue && isBetween ? (
            <Stack direction="row" spacing={2}>
              <TextField
                label="Minimum"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                fullWidth
              />
              <TextField
                label="Maximum"
                value={valueTo}
                onChange={(event) => setValueTo(event.target.value)}
                fullWidth
              />
            </Stack>
          ) : null}

          {showValue && !isBetween && fieldDef?.type === 'enum' ? (
            <TextField
              select
              fullWidth
              label="Value"
              value={multiValue[0] ?? ''}
              onChange={(event) => setMultiValue([event.target.value])}
            >
              {fieldDef.options.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          ) : null}

          {showValue && !isBetween && fieldDef?.type !== 'enum' ? (
            <TextField
              label="Value"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              fullWidth
            />
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleAdd} disabled={!fieldDef || !operator} variant="contained">
          Add
        </Button>
      </DialogActions>
    </Dialog>
  );
}