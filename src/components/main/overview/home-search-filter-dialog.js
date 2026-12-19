'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';

import {
  enumOptionsForField,
  isValidIsoDate,
  shapeCondition,
  STRUCTURED_SEARCH_OPERATORS,
} from '@/lib/home-search-parse';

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

function visibleGroups(groups, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return groups;
  }
  const visible = new Map();
  for (const [group, fields] of groups) {
    if (group.toLowerCase().includes(needle)) {
      visible.set(group, fields);
      continue;
    }
    const matches = fields.filter((field) => field.label.toLowerCase().includes(needle));
    if (matches.length > 0) {
      visible.set(group, matches);
    }
  }
  return visible;
}

export function HomeSearchFilterDialog({ open, onClose, catalog, types, onAdd }) {
  const [fieldName, setFieldName] = React.useState('');
  const [operator, setOperator] = React.useState('');
  const [value, setValue] = React.useState('');
  const [valueTo, setValueTo] = React.useState('');
  const [multiValue, setMultiValue] = React.useState([]);
  const [fieldQuery, setFieldQuery] = React.useState('');
  const [fieldListOpen, setFieldListOpen] = React.useState(false);
  const fieldSearchRef = React.useRef(null);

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
      setFieldQuery('');
      setFieldListOpen(false);
    }
  }, [open]);

  React.useEffect(() => {
    setOperator('');
    setValue('');
    setValueTo('');
    setMultiValue([]);
  }, [fieldName]);

  React.useEffect(() => {
    setValue('');
    setValueTo('');
    setMultiValue([]);
  }, [operator]);

  const showValue = fieldDef && operator && operator !== 'is_empty' && operator !== 'is_not_empty';
  const isBetween = operator === 'between';
  const isMulti =
    fieldDef?.field === 'vet_type' && (operator === 'is' || operator === 'is_not');
  const enumOptions = React.useMemo(
    () => (fieldDef?.type === 'enum' ? enumOptionsForField(fieldDef, types) : []),
    [fieldDef, types]
  );

  const isValidSingleValue = (raw) => {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
      return false;
    }
    if (fieldDef?.type === 'number') {
      return Number.isFinite(Number(trimmed));
    }
    if (fieldDef?.type === 'date') {
      return isValidIsoDate(trimmed);
    }
    if (fieldDef?.type === 'boolean') {
      return trimmed === 'true' || trimmed === 'false';
    }
    return true;
  };

  const canAdd = Boolean(
    fieldDef
      && operator
      && (operator === 'is_empty'
        || operator === 'is_not_empty'
        || (isBetween && isValidSingleValue(value) && isValidSingleValue(valueTo))
        || (showValue && !isBetween && fieldDef.type === 'enum' && (isMulti ? multiValue.length > 0 : Boolean(value)))
        || (showValue && !isBetween && fieldDef.type !== 'enum' && isValidSingleValue(value)))
  );

  const handleAdd = () => {
    if (!canAdd) {
      return;
    }
    let shaped;
    if (fieldDef.type === 'enum' && operator !== 'is_empty' && operator !== 'is_not_empty') {
      const selectedValue = isMulti ? multiValue : [value];
      const resolved = selectedValue
        .filter(Boolean)
        .map((entry) => {
          const option = enumOptions.find((item) => item.value === entry || item.label === entry);
          return isMulti ? option?.value ?? entry : option?.label ?? option?.value ?? entry;
        });
      shaped = shapeCondition(fieldDef, { op: operator, value: isMulti ? resolved : resolved[0] });
    } else if (isBetween) {
      shaped = shapeCondition(fieldDef, { op: operator, value: value.trim(), valueTo: valueTo.trim() });
    } else {
      shaped = shapeCondition(fieldDef, { op: operator, value: value.trim() });
    }
    onAdd(shaped);
    onClose();
  };

  const groups = visibleGroups(groupFields(availableFields), fieldQuery);

  const keepFieldSearchKeys = (event) => {
    if (event.key !== 'Escape' && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      event.stopPropagation();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="home-add-filter-title"
      disableAutoFocus
      TransitionProps={{
        onEntered: () => setFieldListOpen(true),
      }}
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
            SelectProps={{
              open: fieldListOpen,
              onOpen: () => setFieldListOpen(true),
              onClose: () => {
                setFieldListOpen(false);
                setFieldQuery('');
              },
              MenuProps: {
                autoFocus: false,
                disableAutoFocusItem: true,
                TransitionProps: {
                  onEntered: () => {
                    fieldSearchRef.current?.focus();
                  },
                },
              },
            }}
          >
            <ListSubheader
              disableSticky
              sx={{ bgcolor: 'background.paper', lineHeight: 'unset', py: 1, px: 1 }}
            >
              <TextField
                inputRef={fieldSearchRef}
                size="small"
                fullWidth
                placeholder="Search fields"
                value={fieldQuery}
                onChange={(event) => setFieldQuery(event.target.value)}
                onKeyDown={keepFieldSearchKeys}
                onKeyUp={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => event.stopPropagation()}
                slotProps={{
                  htmlInput: { 'aria-label': 'Search fields' },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <MagnifyingGlassIcon />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </ListSubheader>
            {groups.size === 0 ? (
              <MenuItem disabled>No matching fields</MenuItem>
            ) : (
              [...groups.entries()].flatMap(([group, fields]) => [
                <ListSubheader key={`group-${group}`}>{group}</ListSubheader>,
                ...fields.map((field) => (
                  <MenuItem key={field.field} value={field.field}>
                    {field.label}
                  </MenuItem>
                )),
              ])
            )}
          </TextField>

          {fieldDef ? (
            <TextField
              select
              fullWidth
              label="Operator"
              value={operator}
              onChange={(event) => setOperator(event.target.value)}
            >
              {fieldDef.operators.filter((op) => STRUCTURED_SEARCH_OPERATORS.includes(op)).map((op) => (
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
              value={isMulti ? multiValue : value}
              onChange={(event) => {
                const next = event.target.value;
                if (isMulti) {
                  setMultiValue(typeof next === 'string' ? next.split(',') : next);
                } else {
                  setValue(next);
                }
              }}
              SelectProps={{ multiple: isMulti }}
            >
              {enumOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          ) : null}

          {showValue && !isBetween && fieldDef?.type === 'boolean' ? (
            <TextField
              select
              fullWidth
              label="Value"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            >
              <MenuItem value="true">True</MenuItem>
              <MenuItem value="false">False</MenuItem>
            </TextField>
          ) : null}

          {showValue && !isBetween && fieldDef?.type !== 'enum' && fieldDef?.type !== 'boolean' ? (
            <TextField
              label="Value"
              placeholder={fieldDef?.type === 'date' ? 'YYYY-MM-DD' : undefined}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              fullWidth
            />
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleAdd} disabled={!canAdd} variant="contained">
          Add
        </Button>
      </DialogActions>
    </Dialog>
  );
}