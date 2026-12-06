'use client';

import * as React from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { CaretUp as CaretUpIcon } from '@phosphor-icons/react/dist/ssr/CaretUp';

import { api } from '@/lib/api';
import { FLIGHT_STOPS_EXPANDED_STORAGE_PREFIX } from '@/lib/session-data';
import { flightSchema } from '@/schemas/flight';
import { toast } from '@/components/core/toaster';

const MAX_STOPS = 10;
const STOP_LABEL_PATTERN = /^[A-Za-z0-9 ./&'-]+$/;

/** Keeps panel content in the DOM and a11y tree while visually collapsed (MUI Collapse uses visibility:hidden). */
function StopsAccordionTransition({ in: inProp, children }) {
  const applyInert = React.useCallback(
    (node) => {
      if (node) {
        if (inProp) {
          node.inert = false;
          node.removeAttribute('inert');
        } else {
          node.inert = true;
          node.setAttribute('inert', '');
        }
      }
    },
    [inProp]
  );

  return (
    <div
      ref={applyInert}
      style={{
        overflow: 'hidden',
        maxHeight: inProp ? '8000px' : 0,
        opacity: inProp ? 1 : 0,
        pointerEvents: inProp ? 'auto' : 'none',
      }}
    >
      {children}
    </div>
  );
}

function stopLabelIssue(trimmed) {
  if (trimmed.length === 0) {
    return 'Enter a stop label.';
  }
  if (trimmed.length > 16) {
    return 'Use 16 characters or fewer.';
  }
  if (trimmed === '$') {
    return 'A stop label cannot be $.';
  }
  if (!STOP_LABEL_PATTERN.test(trimmed)) {
    return "Use only letters, numbers, spaces, and . / & ' -.";
  }
  return '';
}

function initialLists(stops) {
  return {
    alpha: stops?.alpha ? [...stops.alpha] : [],
    bravo: stops?.bravo ? [...stops.bravo] : [],
  };
}

function listsMatch(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  return a.every((label, index) => label.trim() === b[index].trim());
}

function stopsDirty(current, saved) {
  return !listsMatch(current.alpha, saved.alpha) || !listsMatch(current.bravo, saved.bravo);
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
        const helper = fieldErrors[`${listKey}-${index}`] ?? '';
        const hasError = Boolean(helper);
        return (
          <Stack key={`${listKey}-${index}`} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <TextField
              size="small"
              fullWidth
              disabled={disabled}
              value={label}
              error={hasError}
              helperText={helper || undefined}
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

export function FlightStopsCard({ flight, disabled, onSaved, onDirtyChange }) {
  const flightId = flight?._id;
  const storageKey = `${FLIGHT_STOPS_EXPANDED_STORAGE_PREFIX}${flightId}`;

  const [expanded, setExpanded] = React.useState(() => {
    if (typeof window === 'undefined' || !flightId) return false;
    try {
      const stored = sessionStorage.getItem(storageKey);
      return stored === 'true';
    } catch {
      return false;
    }
  });

  const savedListsRef = React.useRef(initialLists(flight?.stops));
  const [alpha, setAlpha] = React.useState(() => initialLists(flight?.stops).alpha);
  const [bravo, setBravo] = React.useState(() => initialLists(flight?.stops).bravo);
  const [fieldErrors, setFieldErrors] = React.useState({});
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);

  React.useEffect(() => {
    const lists = initialLists(flight?.stops);
    savedListsRef.current = lists;
    setAlpha(lists.alpha);
    setBravo(lists.bravo);
    setFieldErrors({});
  }, [flight?._id, flight?._rev, flight?.stops]);

  const isDirty = React.useMemo(
    () => stopsDirty({ alpha, bravo }, savedListsRef.current),
    [alpha, bravo]
  );

  React.useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const handleAccordionChange = (event, isExpanded) => {
    setExpanded(isExpanded);
    try {
      sessionStorage.setItem(storageKey, String(isExpanded));
    } catch {
      // Ignore quota or private-browsing errors
    }
  };

  const validateLabels = React.useCallback((labels, listKey) => {
    const errors = {};
    labels.forEach((label, index) => {
      const issue = stopLabelIssue(label.trim());
      if (issue) {
        errors[`${listKey}-${index}`] = issue;
      }
    });
    return errors;
  }, []);

  const handleSave = async () => {
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;

    const trimmedStops = {
      alpha: alpha.map((label) => label.trim()),
      bravo: bravo.map((label) => label.trim()),
    };

    const nextErrors = {
      ...validateLabels(alpha, 'alpha'),
      ...validateLabels(bravo, 'bravo'),
    };
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      savingRef.current = false;
      return;
    }

    const payload = {
      ...flight,
      stops: trimmedStops,
    };

    const parsed = flightSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error('Could not save stops. Check the labels and try again.');
      savingRef.current = false;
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
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Accordion
      expanded={expanded}
      onChange={handleAccordionChange}
      slots={{ transition: StopsAccordionTransition }}
      sx={{
        '&:before': { display: 'none' },
        boxShadow: 'var(--mui-shadows-8)',
        borderRadius: 1,
        '&.Mui-expanded': {
          margin: 0,
        },
      }}
    >
      <AccordionSummary
        expandIcon={<CaretDownIcon size={20} />}
        aria-controls="flight-stops-content"
        id="flight-stops-header"
        aria-label="Stops"
        sx={{
          '& .MuiAccordionSummary-content': {
            my: 1.5,
          },
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }} aria-hidden="true">
            Stops
          </Typography>
          {isDirty ? (
            <Box
              component="span"
              role="status"
              aria-label="Unsaved changes"
              sx={{
                color: 'warning.main',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              Unsaved changes
            </Box>
          ) : null}
        </Stack>
      </AccordionSummary>
      <AccordionDetails id="flight-stops-content" sx={{ pt: 0 }}>
        <Stack spacing={3}>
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
      </AccordionDetails>
    </Accordion>
  );
}