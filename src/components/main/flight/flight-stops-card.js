'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { CaretUp as CaretUpIcon } from '@phosphor-icons/react/dist/ssr/CaretUp';

import { api } from '@/lib/api';
import { flightSchema } from '@/schemas/flight';
import { toast } from '@/components/core/toaster';

const MAX_STOPS = 10;
const STOP_LABEL_PATTERN = /^[A-Za-z0-9 ./&'-]+$/;

function initialLists(stops) {
  return {
    alpha: stops?.alpha ? [...stops.alpha] : [],
    bravo: stops?.bravo ? [...stops.bravo] : [],
  };
}

function StopListEditor({
  tourLabel,
  labels,
  disabled,
  fieldErrors,
  onLabelsChange,
}) {
  const listKey = tourLabel.toLowerCase();

  const setLabel = (index, value) => {
    const next = [...labels];
    next[index] = value;
    onLabelsChange(next);
  };

  const addStop = () => {
    if (labels.length >= MAX_STOPS) {
      return;
    }
    onLabelsChange([...labels, '']);
  };

  const removeStop = (index) => {
    onLabelsChange(labels.filter((_, i) => i !== index));
  };

  const moveStop = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= labels.length) {
      return;
    }
    const next = [...labels];
    [next[index], next[target]] = [next[target], next[index]];
    onLabelsChange(next);
  };

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
        {tourLabel}
      </Typography>
      {labels.map((label, index) => {
        const stopNumber = index + 1;
        const namePrefix = `${tourLabel} stop ${stopNumber}`;
        const hasError = Boolean(fieldErrors[`${listKey}-${index}`]);
        return (
          <Stack key={`${listKey}-${index}`} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <TextField
              size="small"
              fullWidth
              disabled={disabled}
              value={label}
              error={hasError}
              inputProps={{
                'aria-label': namePrefix,
                maxLength: 17,
              }}
              onChange={(event) => setLabel(index, event.target.value)}
            />
            <IconButton
              size="small"
              disabled={disabled || index === 0}
              aria-label={`Move ${namePrefix} up`}
              onClick={() => moveStop(index, -1)}
            >
              <CaretUpIcon />
            </IconButton>
            <IconButton
              size="small"
              disabled={disabled || index === labels.length - 1}
              aria-label={`Move ${namePrefix} down`}
              onClick={() => moveStop(index, 1)}
            >
              <CaretDownIcon />
            </IconButton>
            <IconButton
              size="small"
              disabled={disabled}
              aria-label={`Remove ${namePrefix}`}
              onClick={() => removeStop(index)}
            >
              ×
            </IconButton>
          </Stack>
        );
      })}
      <Button
        size="small"
        variant="outlined"
        disabled={disabled || labels.length >= MAX_STOPS}
        onClick={addStop}
      >
        Add {tourLabel} stop
      </Button>
    </Stack>
  );
}

export function FlightStopsCard({ flight, disabled, onSaved }) {
  const [alpha, setAlpha] = React.useState(() => initialLists(flight?.stops).alpha);
  const [bravo, setBravo] = React.useState(() => initialLists(flight?.stops).bravo);
  const [fieldErrors, setFieldErrors] = React.useState({});
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const lists = initialLists(flight?.stops);
    setAlpha(lists.alpha);
    setBravo(lists.bravo);
    setFieldErrors({});
  }, [flight?._id, flight?._rev, flight?.stops]);

  const validateLabels = React.useCallback((labels, listKey) => {
    const errors = {};
    labels.forEach((label, index) => {
      const trimmed = label.trim();
      if (
        trimmed.length === 0 ||
        trimmed.length > 16 ||
        !STOP_LABEL_PATTERN.test(trimmed) ||
        trimmed === '$'
      ) {
        errors[`${listKey}-${index}`] = true;
      }
    });
    return errors;
  }, []);

  const handleSave = async () => {
    const trimmedStops = {
      alpha: alpha.map((label) => label.trim()),
      bravo: bravo.map((label) => label.trim()),
    };

    const nextErrors = {
      ...validateLabels(alpha, 'alpha'),
      ...validateLabels(bravo, 'bravo'),
    };
    setFieldErrors(nextErrors);

    const hasInvalidFields = Object.keys(nextErrors).length > 0;
    if (hasInvalidFields) {
      return;
    }

    const payload = {
      ...flight,
      stops: trimmedStops,
    };

    const parsed = flightSchema.safeParse(payload);
    if (!parsed.success) {
      return;
    }

    try {
      setSaving(true);
      const updated = await api.updateFlight(flight._id, parsed.data);
      onSaved?.(updated);
      toast.success('Stops saved');
    } catch (error) {
      console.error('Failed to save stops:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card component="section" aria-label="Stops">
      <CardContent>
        <Stack spacing={3}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Stops
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            }}
          >
            <StopListEditor
              tourLabel="Alpha"
              labels={alpha}
              disabled={disabled || saving}
              fieldErrors={fieldErrors}
              onLabelsChange={setAlpha}
            />
            <StopListEditor
              tourLabel="Bravo"
              labels={bravo}
              disabled={disabled || saving}
              fieldErrors={fieldErrors}
              onLabelsChange={setBravo}
            />
          </Box>
          <Box>
            <Button
              variant="contained"
              disabled={disabled || saving}
              onClick={handleSave}
            >
              Save stops
            </Button>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}