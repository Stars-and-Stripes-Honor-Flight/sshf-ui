'use client';

import * as React from 'react';
import { APPAREL_JACKET_SIZE_VALUES, APPAREL_SHIRT_SIZE_VALUES } from '@/constants/apparel-size-options';
import { clientNavigateTo } from '@/lib/client-navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import GlobalStyles from '@mui/material/GlobalStyles';
import IconButton from '@mui/material/IconButton';
import MuiLink from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { AirplaneTilt as AirplaneTiltIcon } from '@phosphor-icons/react/dist/ssr/AirplaneTilt';
import { Bus as BusIcon } from '@phosphor-icons/react/dist/ssr/Bus';
import { Car as CarIcon } from '@phosphor-icons/react/dist/ssr/Car';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { CaretUp as CaretUpIcon } from '@phosphor-icons/react/dist/ssr/CaretUp';
import { CheckCircle as CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Headset as HeadsetIcon } from '@phosphor-icons/react/dist/ssr/Headset';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { Phone as PhoneIcon } from '@phosphor-icons/react/dist/ssr/Phone';
import { Plus as PlusIcon } from '@phosphor-icons/react/dist/ssr/Plus';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { formatBusDisplay } from '@/lib/bus-display';
import { logger } from '@/lib/default-logger';
import { toast } from '@/components/core/toaster';
import { ACTIVITY_PRESETS, getColumnConfig } from '@/components/main/flight/column-configs';
import { renderActivityCell } from '@/components/main/flight/roster-cell-renderers';
import { getAssignedTo } from '@/components/main/flight/roster-helpers';
import { ReadinessLabel } from '@/components/main/flight/roster-readiness';
import { RosterMobileEditSheet } from '@/components/main/flight/roster-mobile-edit-sheet';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';
import { VeteranGuardianSearchDialog } from '@/components/main/flight/veteran-guardian-search-dialog';

const BUS_OPTIONS = [
  'None',
  'Alpha1',
  'Alpha2',
  'Alpha3',
  'Alpha4',
  'Alpha5',
  'Bravo1',
  'Bravo2',
  'Bravo3',
  'Bravo4',
  'Bravo5',
];

function normalizeApparelSizeValue(value) {
  if (value === undefined || value === null || value === '') {
    return 'None';
  }
  return value;
}

// Injected once for the roster. Per-input copies of these keyframes are what
// make a full flight's TextFields/Selects expensive to mount in dev.
const ROSTER_INPUT_KEYFRAMES = {
  '@keyframes mui-auto-fill': { from: { display: 'block' } },
  '@keyframes mui-auto-fill-cancel': { from: { display: 'block' } },
};

// Helper component to render person name with status icons
function PersonDisplay({ person, type = 'Veteran', tapTarget44 = false }) {
  if (!person) {
    return (
      <Typography variant="body2" color="text.secondary">
        N/A
      </Typography>
    );
  }

  const detailUrl =
    type === 'Veteran' ? paths.main.veterans.details(person.id) : paths.main.guardians.details(person.id);

  const openDetail = (event) => {
    clientNavigateTo(detailUrl, event);
  };

  const crewPosition =
    type === 'Guardian' && typeof person.crew?.crew_position === 'string' ? person.crew.crew_position : '';
  const showCrewHeadset = crewPosition.trim() !== '';

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      {type === 'Veteran' ? (
        <Tooltip title="Veteran">
          <span style={{ display: 'flex' }}>
            <MedalMilitaryIcon size={18} weight="fill" color="#b5ccf6" />
          </span>
        </Tooltip>
      ) : (
        <Tooltip title="Guardian">
          <span style={{ display: 'flex' }}>
            <UserIcon size={16} weight="regular" color="#ff9999" />
          </span>
        </Tooltip>
      )}
      <MuiLink
        href={detailUrl}
        onClick={openDetail}
        {...(tapTarget44 ? { 'data-tap-target': '44' } : {})}
        sx={{
          color: 'primary.main',
          textDecoration: 'none',
          cursor: 'pointer',
          fontSize: 'inherit',
          fontWeight: 'inherit',
          whiteSpace: 'nowrap',
          ...(tapTarget44 && {
            minHeight: 44,
            minWidth: 44,
            display: 'inline-flex',
            alignItems: 'center',
          }),
          '&:hover': {
            textDecoration: 'underline',
          },
        }}
      >
        {person.name_first} {person.name_last}
      </MuiLink>
      {showCrewHeadset ? (
        <Tooltip title={crewPosition}>
          <span style={{ display: 'flex' }}>
            <HeadsetIcon size={16} weight="regular" />
          </span>
        </Tooltip>
      ) : null}
      {!person.confirmed && (
        <Tooltip title="Not Confirmed - Needs to be called">
          <span style={{ display: 'flex' }}>
            <PhoneIcon size={16} weight="fill" color="red" />
          </span>
        </Tooltip>
      )}
      {person.confirmed && (
        <Tooltip title="Confirmed">
          <span style={{ display: 'flex' }}>
            <CheckCircleIcon size={16} weight="fill" color="green" />
          </span>
        </Tooltip>
      )}
      {person.nofly ? (
        <Tooltip title="No Fly: Yes - Ground transportation only">
          <span style={{ display: 'flex' }}>
            <CarIcon size={16} weight="fill" />
          </span>
        </Tooltip>
      ) : (
        <Tooltip title={type === 'Veteran' ? 'Flying' : 'No Fly: No - Can fly'}>
          <span style={{ display: 'flex' }}>
            <AirplaneTiltIcon size={16} weight="fill" />
          </span>
        </Tooltip>
      )}
    </Stack>
  );
}

// Component for editing a single field with save-on-blur
function EditableField({
  value,
  onChange,
  onBlur,
  disabled,
  placeholder,
  size = 'small',
  maxWidth = 150,
  minWidth,
  inputProps,
  multiline = false,
  minRows,
  maxRows,
}) {
  const [localValue, setLocalValue] = React.useState(value);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleBlur = async () => {
    if (localValue !== value) {
      setIsSaving(true);
      try {
        await onBlur(localValue);
      } finally {
        setIsSaving(false);
      }
    }
  };

  return (
    <TextField
      size={size}
      placeholder={placeholder}
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={handleBlur}
      disabled={disabled || isSaving}
      variant="outlined"
      multiline={multiline}
      {...(multiline && minRows != null ? { rows: minRows, maxRows } : {})}
      fullWidth={Boolean(minWidth)}
      sx={{
        maxWidth,
        minWidth: minWidth ?? undefined,
        width: minWidth ? '100%' : undefined,
        position: 'relative',
        '& .MuiOutlinedInput-root': minWidth ? { minWidth } : undefined,
      }}
      inputProps={inputProps}
      InputProps={{
        disableInjectingGlobalStyles: true,
        endAdornment: isSaving ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null,
      }}
    />
  );
}

function EditableCheckbox({ checked, onChange, ariaLabel, disabled = false }) {
  const [localChecked, setLocalChecked] = React.useState(Boolean(checked));
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    setLocalChecked(Boolean(checked));
  }, [checked]);

  const handleChange = async (event) => {
    const next = event.target.checked;
    setLocalChecked(next);
    setIsSaving(true);
    try {
      await onChange(next);
    } catch (error) {
      setLocalChecked(Boolean(checked));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Checkbox
      size="small"
      checked={localChecked}
      onChange={handleChange}
      disabled={disabled || isSaving}
      inputProps={{ 'aria-label': ariaLabel }}
      sx={{ p: 0.5 }}
    />
  );
}

// Bus selector component - dropdown that looks like a chip.
// Not wrapped in FormControl: in dev, FormControl rebuilds `registerEffect`
// every render and that new function is a context dependency, so every
// visible Select re-runs InputBase effects for as long as the row renders.
const BusSelector = React.memo(function BusSelector({ value, onChange, personId, personType, disabled = false }) {
  const isNone = value === 'None' || !value;
  const menuItems = React.useMemo(
    () =>
      BUS_OPTIONS.map((bus) => (
        <MenuItem key={bus} value={bus}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {bus === 'None' ? (
              <>
                <XIcon size={16} weight="bold" />
                <span>{bus}</span>
              </>
            ) : (
              <>
                <BusIcon size={16} weight="fill" />
                <span>{bus}</span>
              </>
            )}
          </Stack>
        </MenuItem>
      )),
    []
  );

  return (
    <Select
      size="small"
      disableInjectingGlobalStyles
      value={value || 'None'}
      onChange={(e) => onChange(e.target.value, personId, personType)}
      disabled={disabled}
      renderValue={(selected) => (
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', display: 'flex' }}>
          {isNone ? (
            <>
              <XIcon size={14} weight="bold" />
              <span>None</span>
            </>
          ) : (
            <>
              <BusIcon size={14} weight="fill" />
              <span>{formatBusDisplay(selected)}</span>
            </>
          )}
        </Stack>
      )}
      sx={{
        minWidth: 120,
        backgroundColor: isNone ? '#FCE4EC' : '#c8e6c9',
        color: isNone ? '#C2185B' : '#1b5e20',
        borderRadius: '16px',
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: isNone ? '#C2185B' : '#4caf50',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: isNone ? '#C2185B' : '#4caf50',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: isNone ? '#C2185B' : '#4caf50',
        },
      }}
    >
      {menuItems}
    </Select>
  );
});

const ApparelSizeSelect = React.memo(function ApparelSizeSelect({
  value,
  options,
  onChange,
  personId,
  personType,
  disabled = false,
  ariaLabel,
}) {
  const selected = normalizeApparelSizeValue(value);
  const menuOptions = React.useMemo(() => {
    if (options.includes(selected)) {
      return options;
    }
    return [selected, ...options];
  }, [options, selected]);

  const menuItems = React.useMemo(
    () =>
      menuOptions.map((size) => (
        <MenuItem key={size} value={size}>
          {size}
        </MenuItem>
      )),
    [menuOptions]
  );

  return (
    <Select
      size="small"
      disableInjectingGlobalStyles
      value={selected}
      onChange={(event) => onChange(event.target.value, personId, personType)}
      disabled={disabled}
      inputProps={{ 'aria-label': ariaLabel }}
      sx={{ minWidth: 88, maxWidth: 112 }}
    >
      {menuItems}
    </Select>
  );
});

const ApparelShirtSizeSelect = React.memo(function ApparelShirtSizeSelect(props) {
  return <ApparelSizeSelect {...props} options={APPAREL_SHIRT_SIZE_VALUES} ariaLabel="Shirt size" />;
});

const ApparelJacketSizeSelect = React.memo(function ApparelJacketSizeSelect(props) {
  return <ApparelSizeSelect {...props} options={APPAREL_JACKET_SIZE_VALUES} ariaLabel="Jacket size" />;
});

// Memoized so a parent render (new callback, filter state that does not change
// this pair) does not re-render every visible row's Select/TextField.
const PairRowStacked = React.memo(function PairRowStacked({
  pair,
  index,
  onUpdate,
  nameFilter,
  statusFilter,
  busFilter,
  onOpenPairingDialog,
  activityPreset = ACTIVITY_PRESETS.OPS,
  guardiansFocus = false,
  readOnly = false,
  compactRoster = false,
  stickyEnabled = false,
  headerZIndex = 3,
  headerBackground,
}) {
  const theme = useTheme();
  const [open, setOpen] = React.useState(false);
  const [localAssignedTo, setLocalAssignedTo] = React.useState(null);
  const veteran = pair.people.find((p) => p.type === 'Veteran');
  const guardian = pair.people.find((p) => p.type === 'Guardian');

  const rowSurface = index % 2 === 0 ? ROW_SURFACE_DEFAULT : ROW_SURFACE_PAPER;
  const rowHoverSurface = opaqueRowHoverSurface(rowSurface);
  const pairRowSx = {
    backgroundColor: rowSurface,
    '&:hover': {
      backgroundColor: rowHoverSurface,
    },
    '&:hover .roster-pinned-cell': {
      backgroundColor: rowHoverSurface,
    },
  };

  // Display the local value if being edited, otherwise show the saved value
  const displayAssignedTo = localAssignedTo !== null ? localAssignedTo : getAssignedTo(guardian);

  // Check if veteran and guardian have mismatched call assignments
  const veteranAssignedTo = getAssignedTo(veteran);
  const hasCallMismatch = guardian && veteranAssignedTo && displayAssignedTo && veteranAssignedTo !== displayAssignedTo;

  // Get column configuration for the current activity preset
  const columns = getColumnConfig(activityPreset, guardiansFocus, { compactRoster });
  const veteranRowLabel = veteran ? `${veteran.name_first} ${veteran.name_last}`.trim() : undefined;

  const handleSyncCallAssignment = async () => {
    // Sync guardian to veteran's call assignment
    if (veteranAssignedTo && guardian && onUpdate) {
      try {
        setLocalAssignedTo(veteranAssignedTo);
        await onUpdate(guardian.id, 'Guardian', { call: { assigned_to: veteranAssignedTo } });
        setLocalAssignedTo(null);
        toast.success('Call assignment synced');
      } catch (error) {
        setLocalAssignedTo(null);
        toast.error('Failed to sync call assignment');
      }
    }
  };

  const handleAssignedToCallChange = async (newValue) => {
    if (veteran && onUpdate) {
      try {
        // Update local state for immediate visual feedback
        setLocalAssignedTo(newValue);

        // Update the veteran
        await onUpdate(veteran.id, 'Veteran', { call: { assigned_to: newValue } });

        // Also update the paired guardian if one exists
        if (guardian) {
          await onUpdate(guardian.id, 'Guardian', { call: { assigned_to: newValue } });
        }

        // Clear local state after successful update
        setLocalAssignedTo(null);
        toast.success('Call assignment updated');
      } catch (error) {
        // Clear local state on error
        setLocalAssignedTo(null);
        toast.error('Failed to update call assignment');
      }
    }
  };

  const handleSeatChange = async (newValue, personId, personType) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, personType, { flight: { seat: newValue } });
        toast.success('Seat updated');
      } catch (error) {
        toast.error('Failed to update seat');
      }
    }
  };

  const handleBusChange = async (newValue, personId, personType) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, personType, { flight: { bus: newValue } });

        // If updating veteran's bus, also update guardian's bus
        if (personType === 'Veteran' && guardian && guardian.id) {
          await onUpdate(guardian.id, 'Guardian', { flight: { bus: newValue } });
          toast.success('Bus updated for both veteran and guardian');
        } else {
          toast.success('Bus updated');
        }
      } catch (error) {
        toast.error('Failed to update bus');
      }
    }
  };

  const handleAddGuardian = () => {
    // Open pairing dialog with the veteran pre-selected
    if (veteran) {
      onOpenPairingDialog(veteran);
    }
  };

  const handleMiddleNameChange = async (newValue, personId, personType) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, personType, { name: { middle: newValue } });
        toast.success('Middle name updated');
      } catch (error) {
        toast.error('Failed to update middle name');
      }
    }
  };

  const handleMobilePhoneChange = async (newValue, personId, personType) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, personType, { address: { phone_mbl: newValue } });
        toast.success('Mobile phone updated');
      } catch (error) {
        toast.error('Failed to update mobile phone');
      }
    }
  };

  const handleTrainingCompleteChange = async (nextValue, personId) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, 'Guardian', { flight: { training_complete: nextValue } });
        toast.success('Training updated');
      } catch (error) {
        toast.error('Failed to update training');
        throw error;
      }
    }
  };

  const handleTrainingNotesChange = async (newValue, personId) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, 'Guardian', { flight: { training_notes: newValue } });
        toast.success('Training notes updated');
      } catch (error) {
        toast.error('Failed to update training notes');
      }
    }
  };

  const handleApparelNotesChange = async (newValue, personId, personType) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, personType, { apparel_notes: newValue });
        toast.success('Apparel notes updated');
      } catch (error) {
        toast.error('Failed to update apparel notes');
      }
    }
  };

  const handleApparelShirtSizeChange = async (newValue, personId, personType) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, personType, {
          apparel_shirt_size: normalizeApparelSizeValue(newValue),
        });
        toast.success('Apparel shirt size updated');
      } catch (error) {
        toast.error('Failed to update apparel shirt size');
      }
    }
  };

  const handleApparelJacketSizeChange = async (newValue, personId, personType) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, personType, {
          apparel_jacket_size: normalizeApparelSizeValue(newValue),
        });
        toast.success('Apparel jacket size updated');
      } catch (error) {
        toast.error('Failed to update apparel jacket size');
      }
    }
  };

  const handleWaiverChange = async (nextValue, personId) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, 'Guardian', { flight_waiver: nextValue });
        toast.success('Waiver updated');
      } catch (error) {
        toast.error('Failed to update waiver');
        throw error;
      }
    }
  };

  const handleTrainingSeeDocChange = async (nextValue, personId) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, 'Guardian', { flight_training_see_doc: nextValue });
        toast.success('See Medical updated');
      } catch (error) {
        toast.error('Failed to update See Medical');
        throw error;
      }
    }
  };

  const handleMailCallReceivedChange = async (nextValue, personId) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, 'Veteran', { mail_call_received: nextValue });
        toast.success('Mail call received updated');
      } catch (error) {
        toast.error('Failed to update mail call received');
        throw error;
      }
    }
  };

  const handleMailCallAdoptChange = async (nextValue, personId) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, 'Veteran', { mail_call_adopt: nextValue });
        toast.success('Mail call adoption updated');
      } catch (error) {
        toast.error('Failed to update mail call adoption');
        throw error;
      }
    }
  };

  const handleMailCallNotesChange = async (newValue, personId) => {
    if (onUpdate) {
      try {
        await onUpdate(personId, 'Veteran', { mail_call_notes: newValue });
        toast.success('Mail call notes updated');
      } catch (error) {
        toast.error('Failed to update mail call notes');
      }
    }
  };

  // Stable component types plus a disabled flag. Inline wrappers such as
  // `(props) => <Component {...props} disabled />` are a new component type
  // on every render and remount the memoized selects.
  const handlers = {
    EditableField,
    EditableCheckbox,
    BusSelector,
    ApparelShirtSizeSelect,
    ApparelJacketSizeSelect,
    readOnly,
    handleSeatChange,
    handleBusChange,
    handleAssignedToCallChange,
    handleSyncCallAssignment,
    handleMiddleNameChange,
    handleMobilePhoneChange,
    handleTrainingCompleteChange,
    handleTrainingNotesChange,
    handleApparelNotesChange,
    handleApparelShirtSizeChange,
    handleApparelJacketSizeChange,
    handleWaiverChange,
    handleTrainingSeeDocChange,
    handleMailCallReceivedChange,
    handleMailCallAdoptChange,
    handleMailCallNotesChange,
  };

  // Guardians focus keeps the guardian row as the one staff see first. A veteran
  // row stays when that pair has no guardian, so unpaired veterans can still be edited.
  const showVeteranRow = !guardiansFocus || (Boolean(veteran) && !guardian);

  const pinnedBodySx = (left) =>
    stickyEnabled
      ? {
          position: 'sticky',
          left,
          zIndex: PINNED_BODY_Z_INDEX,
          backgroundColor: rowSurface,
        }
      : {};

  const renderLeadingCells = (isPrimary) => (
    <>
      <TableCell
        className={stickyEnabled ? 'roster-pinned-cell' : undefined}
        sx={{
          borderBottom: 'none',
          ...leadingColumnBox(EXPAND_COL_WIDTH_PX),
          ...pinnedBodySx(0),
        }}
      >
        {isPrimary ? (
          <IconButton aria-label="expand row" size="small" onClick={() => setOpen(!open)}>
            {open ? <CaretUpIcon /> : <CaretDownIcon />}
          </IconButton>
        ) : null}
      </TableCell>
      <TableCell
        className={stickyEnabled ? 'roster-pinned-cell' : undefined}
        sx={{
          textAlign: 'center',
          borderBottom: 'none',
          ...leadingColumnBox(INDEX_COL_WIDTH_PX),
          ...pinnedBodySx(PINNED_INDEX_LEFT_PX),
        }}
      >
        {isPrimary ? (
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {index + 1}
          </Typography>
        ) : null}
      </TableCell>
    </>
  );

  return (
    <>
      {/* Veteran Row */}
      {showVeteranRow && (
        <TableRow sx={pairRowSx} aria-label={veteranRowLabel}>
          {renderLeadingCells(true)}
          <TableCell
            className={stickyEnabled ? 'roster-pinned-cell' : undefined}
            sx={{
              borderBottom: 'none',
              ...(stickyEnabled && {
                position: 'sticky',
                left: PINNED_NAME_LEFT_PX,
                zIndex: PINNED_BODY_Z_INDEX,
                backgroundColor: rowSurface,
              }),
            }}
          >
            <PersonDisplay person={veteran} type="Veteran" />
          </TableCell>
          {columns.map((column) => (
            <TableCell
              key={column.id}
              sx={{
                borderBottom: 'none',
                width: column.width,
                minWidth: column.minWidth ?? column.width,
                textAlign: column.align || 'left',
                ...(stickyEnabled && { position: 'relative', zIndex: 0 }),
              }}
            >
              {renderActivityCell(column.id, veteran, pair, 'Veteran', handlers, localAssignedTo, hasCallMismatch)}
            </TableCell>
          ))}
        </TableRow>
      )}

      {/* Guardian Row (if guardian exists) - same background as veteran */}
      {guardian && (
        <TableRow sx={pairRowSx}>
          {renderLeadingCells(!showVeteranRow)}
          <TableCell
            className={stickyEnabled ? 'roster-pinned-cell' : undefined}
            sx={{
              borderBottom: 'none',
              ...(stickyEnabled && {
                position: 'sticky',
                left: PINNED_NAME_LEFT_PX,
                zIndex: PINNED_BODY_Z_INDEX,
                backgroundColor: rowSurface,
              }),
            }}
          >
            <PersonDisplay person={guardian} type="Guardian" />
          </TableCell>
          {columns.map((column) => (
            <TableCell
              key={column.id}
              sx={{
                borderBottom: 'none',
                width: column.width,
                minWidth: column.minWidth ?? column.width,
                textAlign: column.align || 'left',
                ...(stickyEnabled && { position: 'relative', zIndex: 0 }),
              }}
            >
              {renderActivityCell(column.id, guardian, pair, 'Guardian', handlers, localAssignedTo, hasCallMismatch)}
            </TableCell>
          ))}
        </TableRow>
      )}

      {/* Add Guardian button row if no guardian */}
      {!guardian && !readOnly && (
        <TableRow sx={pairRowSx}>
          <TableCell
            className={stickyEnabled ? 'roster-pinned-cell' : undefined}
            sx={{
              borderBottom: 'none',
              ...leadingColumnBox(EXPAND_COL_WIDTH_PX),
              ...pinnedBodySx(0),
            }}
          />
          <TableCell
            className={stickyEnabled ? 'roster-pinned-cell' : undefined}
            sx={{
              borderBottom: 'none',
              ...leadingColumnBox(INDEX_COL_WIDTH_PX),
              ...pinnedBodySx(PINNED_INDEX_LEFT_PX),
            }}
          />
          <TableCell
            className={stickyEnabled ? 'roster-pinned-cell' : undefined}
            sx={{
              borderBottom: 'none',
              ...pinnedBodySx(PINNED_NAME_LEFT_PX),
            }}
          >
            <Button startIcon={<PlusIcon size={16} />} size="small" variant="outlined" onClick={handleAddGuardian}>
              Add Guardian
            </Button>
          </TableCell>
          {columns.map((column) => (
            <TableCell
              key={column.id}
              sx={{
                borderBottom: 'none',
                ...(stickyEnabled && { position: 'relative', zIndex: 0 }),
              }}
            />
          ))}
        </TableRow>
      )}

      {/* Expandable Details Row */}
      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={3 + columns.length}>
          {open && (
            <Box sx={{ margin: 2 }}>
              <Stack spacing={2}>
                {veteran && (
                  <Box>
                    <Typography variant="h6" sx={{ mb: 1 }}>
                      Veteran: {veteran.name_first} {veteran.name_last}
                    </Typography>
                    <Stack direction="row" spacing={3} sx={{ flexWrap: 'wrap' }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          City
                        </Typography>
                        <Typography variant="body2">{veteran.city}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Bus / Seat
                        </Typography>
                        <Typography variant="body2">
                          {veteran.bus} / {veteran.seat}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Shirt Size
                        </Typography>
                        <Typography variant="body2">{veteran.shirt}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Med Limits
                        </Typography>
                        <Typography variant="body2">{veteran.med_limits}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          No Fly
                        </Typography>
                        <Typography variant="body2">{veteran.nofly ? 'Yes' : 'No'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Confirmed
                        </Typography>
                        <Typography variant="body2">{veteran.confirmed ? 'Yes' : 'No'}</Typography>
                      </Box>
                      {veteran.group && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Group
                          </Typography>
                          <Typography variant="body2">{veteran.group}</Typography>
                        </Box>
                      )}
                    </Stack>
                  </Box>
                )}
                {guardian && (
                  <Box>
                    <Typography variant="h6" sx={{ mb: 1 }}>
                      Guardian: {guardian.name_first} {guardian.name_last}
                    </Typography>
                    <Stack direction="row" spacing={3} sx={{ flexWrap: 'wrap' }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          City
                        </Typography>
                        <Typography variant="body2">{guardian.city}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Bus / Seat
                        </Typography>
                        <Typography variant="body2">
                          {guardian.bus} / {guardian.seat}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Shirt Size
                        </Typography>
                        <Typography variant="body2">{guardian.shirt}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Med Exp.
                        </Typography>
                        <Typography variant="body2">{guardian.med_exprnc}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Training
                        </Typography>
                        <Typography variant="body2">{guardian.training}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          No Fly
                        </Typography>
                        <Typography variant="body2">{guardian.nofly ? 'Yes' : 'No'}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Confirmed
                        </Typography>
                        <Typography variant="body2">{guardian.confirmed ? 'Yes' : 'No'}</Typography>
                      </Box>
                    </Stack>
                  </Box>
                )}
                {pair.missingPairedPerson && !guardian && (
                  <Alert severity="warning">Guardian is missing for this pair</Alert>
                )}
                {pair.missingPairedPerson && !veteran && (
                  <Alert severity="warning">Veteran is missing for this pair</Alert>
                )}
              </Stack>
            </Box>
          )}
        </TableCell>
      </TableRow>
    </>
  );
});

const HEADER_Z_INDEX = 3;
const PINNED_HEADER_Z_INDEX = 4;
const PINNED_BODY_Z_INDEX = 3;
const ROW_SURFACE_DEFAULT = 'var(--mui-palette-background-default)';
const ROW_SURFACE_PAPER = 'var(--mui-palette-background-paper)';
const HEADER_SURFACE = 'var(--mui-palette-background-paper)';

/** Solid hover fill for pinned cells (action.hover is translucent). */
function opaqueRowHoverSurface(rowSurface) {
  return `color-mix(in srgb, var(--mui-palette-text-primary) 7%, ${rowSurface})`;
}

const INTERACTIVE_KEYBOARD_TARGET_SELECTOR =
  'button, a, [role=button], [role=combobox], [role=menuitem], [role=option], [contenteditable=true]';

function readMainNavHeightPx() {
  // GlobalStyles defines --MainNav-height on <body>, not <html>.
  const raw = getComputedStyle(document.body).getPropertyValue('--MainNav-height').trim();
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 61;
}

function isStickyChromeStuck(stickyChromeElement) {
  if (!stickyChromeElement) {
    return true;
  }
  const navHeight = readMainNavHeightPx();
  return stickyChromeElement.getBoundingClientRect().top <= navHeight + 0.5;
}

/** Includes cell padding; used for horizontal sticky offsets. */
const EXPAND_COL_WIDTH_PX = 48;
const INDEX_COL_WIDTH_PX = 40;
const PINNED_INDEX_LEFT_PX = EXPAND_COL_WIDTH_PX;
const PINNED_NAME_LEFT_PX = EXPAND_COL_WIDTH_PX + INDEX_COL_WIDTH_PX;

function leadingColumnBox(width) {
  return {
    width,
    minWidth: width,
    maxWidth: width,
    boxSizing: 'border-box',
  };
}

function RosterMobileCardList({
  pairs,
  readOnly,
  onEditPair,
  onAddGuardian,
  activityPreset,
}) {
  const showEdit = activityPreset !== ACTIVITY_PRESETS.MEDICAL;
  return (
    <Box component="ul" aria-label="Roster" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {pairs.map((pair) => {
        const veteran = pair.people.find((person) => person.type === 'Veteran');
        const guardian = pair.people.find((person) => person.type === 'Guardian');
        const label = veteran ? `${veteran.name_first} ${veteran.name_last}`.trim() : 'Roster entry';
        const veteranBusLabel = veteran?.bus ? formatBusDisplay(veteran.bus) : null;
        const guardianBusLabel =
          guardian?.bus && guardian.bus !== veteran?.bus ? formatBusDisplay(guardian.bus) : null;

        return (
          <Box component="li" key={pair.pairId} sx={{ mb: 1.5 }}>
            <Card component="article" aria-label={label} variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={1}>
                <PersonDisplay person={veteran} type="Veteran" tapTarget44 />
                {guardian ? <PersonDisplay person={guardian} type="Guardian" tapTarget44 /> : null}
                <ReadinessLabel pair={pair} />
                {veteranBusLabel ? <Typography variant="body2">{veteranBusLabel}</Typography> : null}
                {guardianBusLabel ? <Typography variant="body2">{guardianBusLabel}</Typography> : null}
                {!readOnly && veteran && showEdit ? (
                  <Button
                    variant="outlined"
                    fullWidth
                    aria-label={`Edit ${label}`}
                    onClick={(event) => onEditPair(pair, event.currentTarget)}
                    sx={{ '--Button-minHeight': '44px', ...TOUCH_TARGET_SX }}
                  >
                    Edit
                  </Button>
                ) : null}
                {!readOnly && veteran && !guardian ? (
                  <Button
                    startIcon={<PlusIcon size={16} />}
                    variant="outlined"
                    fullWidth
                    onClick={() => onAddGuardian(veteran)}
                    sx={TOUCH_TARGET_SX}
                  >
                    Add Guardian
                  </Button>
                ) : null}
              </Stack>
            </Card>
          </Box>
        );
      })}
    </Box>
  );
}

// Main FlightDetailsGrid component
export function FlightDetailsGrid({
  pairs,
  onUpdate,
  nameFilter,
  statusFilter,
  busFilter,
  onPairingComplete,
  flightId,
  flightName,
  activityPreset = ACTIVITY_PRESETS.OPS,
  guardiansFocus = false,
  readOnly = false,
  compactRoster = false,
  onRosterSheetDirtyChange,
  stickyChromeHeight = 0,
  stickyChromeRef = null,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery('(max-width:899px)');
  const columns = getColumnConfig(activityPreset, guardiansFocus, { compactRoster });
  const headerBackground = HEADER_SURFACE;
  const stickyEnabled = !isMobile;
  const scrollerRef = React.useRef(null);
  const [theadScrollPaddingPx, setTheadScrollPaddingPx] = React.useState(40);
  const [pairingDialogOpen, setPairingDialogOpen] = React.useState(false);
  const [selectedVeteranForPairing, setSelectedVeteranForPairing] = React.useState(null);
  const [editingPair, setEditingPair] = React.useState(null);
  const editReturnFocusRef = React.useRef(null);

  React.useLayoutEffect(() => {
    if (isMobile) {
      return undefined;
    }

    const scroller = scrollerRef.current;
    if (!scroller) {
      return undefined;
    }

    const measureThead = () => {
      const head = scroller.querySelector('thead');
      if (head) {
        setTheadScrollPaddingPx(Math.ceil(head.getBoundingClientRect().height));
      }
    };

    measureThead();

    const getStickyChrome = () => stickyChromeRef?.current ?? null;

    const nudgePageScrollWhileChromeUnset = (deltaY) => {
      const chrome = getStickyChrome();
      if (deltaY <= 0 || isStickyChromeStuck(chrome)) {
        return false;
      }
      if (!chrome) {
        return false;
      }
      const gap = chrome.getBoundingClientRect().top - readMainNavHeightPx();
      if (gap <= 0) {
        return false;
      }
      window.scrollBy(0, Math.min(gap, deltaY));
      return true;
    };

    const onWheel = (event) => {
      if (event.deltaY <= 0) {
        return;
      }
      if (isStickyChromeStuck(getStickyChrome())) {
        return;
      }
      event.preventDefault();
      nudgePageScrollWhileChromeUnset(event.deltaY);
    };

    const onKeyDown = (event) => {
      if (!scroller.contains(document.activeElement)) {
        return;
      }
      if (event.defaultPrevented) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }
      if (target.closest(INTERACTIVE_KEYBOARD_TARGET_SELECTOR)) {
        return;
      }
      const pageKeys = ['PageDown', ' ', 'ArrowDown'];
      if (!pageKeys.includes(event.key)) {
        return;
      }
      if (isStickyChromeStuck(getStickyChrome())) {
        return;
      }
      const deltaY = event.key === 'PageDown' ? window.innerHeight * 0.85 : event.key === ' ' ? window.innerHeight * 0.5 : 48;
      event.preventDefault();
      nudgePageScrollWhileChromeUnset(deltaY);
    };

    scroller.addEventListener('wheel', onWheel, { passive: false });
    scroller.addEventListener('keydown', onKeyDown);

    return () => {
      scroller.removeEventListener('wheel', onWheel);
      scroller.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobile, pairs.length, activityPreset, stickyChromeHeight, stickyChromeRef]);

  const gridMaxHeightCss =
    stickyChromeHeight > 0
      ? `calc(100dvh - var(--MainNav-height) - ${stickyChromeHeight}px - 1px)`
      : 'calc(100dvh - var(--MainNav-height) - var(--FlightDetails-rosterStickyHeight, 12rem) - 1px)';

  const handleOpenPairingDialog = React.useCallback((veteran) => {
    setSelectedVeteranForPairing(veteran);
    setPairingDialogOpen(true);
  }, []);
  const handleOpenEditPair = React.useCallback((pair, trigger) => {
    editReturnFocusRef.current = trigger instanceof HTMLElement ? trigger : null;
    setEditingPair(pair);
  }, []);
  const handleCloseEditSheet = React.useCallback(() => {
    setEditingPair(null);
    editReturnFocusRef.current = null;
  }, []);

  if (pairs.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography color="text.secondary">No results found</Typography>
      </Box>
    );
  }

  return (
    <>
      <GlobalStyles styles={ROSTER_INPUT_KEYFRAMES} />
      <Box component="section" aria-label="Roster grid" sx={{ width: '100%' }}>
        {isMobile ? (
          <RosterMobileCardList
            pairs={pairs}
            readOnly={readOnly}
            onEditPair={handleOpenEditPair}
            onAddGuardian={readOnly ? undefined : handleOpenPairingDialog}
            activityPreset={activityPreset}
          />
        ) : (
          <Box
            ref={scrollerRef}
            data-scroll-container="true"
            tabIndex={-1}
            sx={{
              width: '100%',
              overflow: 'auto',
              maxHeight: gridMaxHeightCss,
              scrollPaddingTop: `${theadScrollPaddingPx}px`,
            }}
          >
            <Table stickyHeader size={compactRoster ? 'small' : 'medium'}>
              <TableHead
                data-header-surface="opaque"
                data-header-background={headerBackground}
                data-header-shadow="true"
                data-z-index={String(HEADER_Z_INDEX)}
                sx={stickyEnabled ? { boxShadow: '0 1px 0 var(--mui-palette-divider)' } : undefined}
              >
                <TableRow>
                  <TableCell
                    sx={
                      stickyEnabled
                        ? {
                            ...leadingColumnBox(EXPAND_COL_WIDTH_PX),
                            position: 'sticky',
                            top: 0,
                            left: 0,
                            zIndex: PINNED_HEADER_Z_INDEX,
                            backgroundColor: headerBackground,
                          }
                        : leadingColumnBox(EXPAND_COL_WIDTH_PX)
                    }
                  />
                  <TableCell
                    sx={
                      stickyEnabled
                        ? {
                            ...leadingColumnBox(INDEX_COL_WIDTH_PX),
                            position: 'sticky',
                            top: 0,
                            left: PINNED_INDEX_LEFT_PX,
                            zIndex: PINNED_HEADER_Z_INDEX,
                            backgroundColor: headerBackground,
                          }
                        : leadingColumnBox(INDEX_COL_WIDTH_PX)
                    }
                  />
                  <TableCell
                    component="th"
                    scope="col"
                    role="columnheader"
                    data-pinned={stickyEnabled ? 'true' : undefined}
                    data-sticky={stickyEnabled ? 'true' : 'false'}
                    sx={{
                      fontWeight: 600,
                      minWidth: 216,
                      ...(stickyEnabled && {
                        position: 'sticky',
                        top: 0,
                        zIndex: PINNED_HEADER_Z_INDEX,
                        left: PINNED_NAME_LEFT_PX,
                        backgroundColor: headerBackground,
                      }),
                    }}
                  >
                    Veteran/Guardian
                  </TableCell>
                  {columns.map((column) => (
                    <TableCell
                      key={column.id}
                      component="th"
                      scope="col"
                      role="columnheader"
                      data-sticky={stickyEnabled ? 'true' : 'false'}
                      sx={{
                        fontWeight: 600,
                        width: column.width,
                        minWidth: column.minWidth ?? column.width,
                        textAlign: column.align || 'left',
                        ...(stickyEnabled && {
                          position: 'sticky',
                          top: 0,
                          zIndex: HEADER_Z_INDEX,
                          backgroundColor: headerBackground,
                        }),
                      }}
                    >
                      {column.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {pairs.map((pair, index) => (
                  <PairRowStacked
                    key={pair.pairId}
                    pair={pair}
                    index={index}
                    onUpdate={onUpdate}
                    nameFilter={nameFilter}
                    statusFilter={statusFilter}
                    busFilter={busFilter}
                    activityPreset={activityPreset}
                    guardiansFocus={guardiansFocus}
                    onOpenPairingDialog={readOnly ? undefined : handleOpenPairingDialog}
                    readOnly={readOnly}
                    compactRoster={compactRoster}
                    stickyEnabled={stickyEnabled}
                    headerZIndex={PINNED_HEADER_Z_INDEX}
                    headerBackground={headerBackground}
                  />
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
      </Box>

      {isMobile || editingPair ? (
        <RosterMobileEditSheet
          pair={editingPair}
          open={Boolean(editingPair)}
          onClose={handleCloseEditSheet}
          onUpdate={onUpdate}
          onDirtyChange={onRosterSheetDirtyChange}
          returnFocusRef={editReturnFocusRef}
          activityPreset={activityPreset}
          guardiansFocus={guardiansFocus}
        />
      ) : null}

      {/* Veteran Guardian Search Dialog */}
      <VeteranGuardianSearchDialog
        open={pairingDialogOpen}
        onClose={() => {
          setPairingDialogOpen(false);
          setSelectedVeteranForPairing(null);
        }}
        onApply={async (selectedGuardian) => {
          if (selectedVeteranForPairing && selectedGuardian) {
            try {
              // Get the guardian ID from the search result (which has id property)
              const guardianId = selectedGuardian.id;

              // Get the full guardian record
              const fullGuardian = await api.getGuardian(guardianId);

              // Build veteran pairing object
              const veteranPairing = {
                id: selectedVeteranForPairing.id,
                name: `${selectedVeteranForPairing.name_first} ${selectedVeteranForPairing.name_last}`.trim(),
              };

              // Get the veteran's flight assignment to add the guardian to the same flight
              const veteranFlightId = selectedVeteranForPairing.flight?.id;

              // veteran.pairings is the guardian's full list. Add this veteran
              // without dropping pairings that already exist.
              const existingPairings = Array.isArray(fullGuardian.veteran?.pairings)
                ? fullGuardian.veteran.pairings
                : [];
              const alreadyPaired = existingPairings.some((pairing) => pairing?.id === veteranPairing.id);
              const pairings = alreadyPaired ? existingPairings : [...existingPairings, veteranPairing];

              // Update guardian's veteran.pairings array and flight assignment
              const updatedGuardian = {
                ...fullGuardian,
                veteran: {
                  ...fullGuardian.veteran,
                  pairings,
                },
              };

              // Add guardian to the flight (use current flightName from page, fall back to veteran's flight)
              const guardianFlightName = flightName || selectedVeteranForPairing.flight?.name;
              if (guardianFlightName) {
                updatedGuardian.flight = {
                  ...updatedGuardian.flight,
                  id: guardianFlightName,
                };
              }

              // Save the updated guardian
              await api.updateGuardian(guardianId, updatedGuardian);

              setPairingDialogOpen(false);
              setSelectedVeteranForPairing(null);
              toast.success('Guardian paired successfully');

              // Trigger parent component to refresh flight data
              if (onPairingComplete) {
                await onPairingComplete();
              }
            } catch (error) {
              toast.error('Failed to pair guardian');
              logger.error('Guardian pairing error:', error);
            }
          }
        }}
        veteran={selectedVeteranForPairing}
        currentGuardian={null}
      />
    </>
  );
}
