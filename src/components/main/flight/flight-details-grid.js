'use client';

import * as React from 'react';
import Link from 'next/link';
import { APPAREL_JACKET_SIZE_VALUES, APPAREL_SHIRT_SIZE_VALUES } from '@/constants/apparel-size-options';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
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
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme } from '@mui/material/styles';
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
import { formatBusDisplay, getBusSwatch } from '@/lib/bus-display';
import { busAssignmentColors } from '@/lib/bus-assignment-colors';
import { personIconColor } from '@/lib/person-icon-color';
import { logger } from '@/lib/default-logger';
import { toast } from '@/components/core/toaster';
import { ACTIVITY_PRESETS, getColumnConfig } from '@/components/main/flight/column-configs';
import { buildRosterTraversalCellKeys, RosterActivityCell } from '@/components/main/flight/roster-cell-renderers';
import {
  rosterCellKeyFromPoint,
  RosterClickToEditProvider,
  useRosterClickToEdit,
} from '@/components/main/flight/roster-click-to-edit-cell';
import { getAssignedTo, veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';
import { pairedRosterWrites, runRosterWrites } from '@/components/main/flight/roster-writes';
import { getPairReadinessAccent, ReadinessChipsCollapsed } from '@/components/main/flight/roster-readiness';
import { RosterFilterToggleButton } from '@/components/main/flight/roster-filter-toggle-button';
import { RosterNameLink } from '@/components/main/flight/roster-name-link';
import { RosterMobileEditSheet } from '@/components/main/flight/roster-mobile-edit-sheet';
import { rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';
import { VeteranGuardianSearchDialog } from '@/components/main/flight/veteran-guardian-search-dialog';
import { defaultRangeExtractor, useVirtualizer } from '@tanstack/react-virtual';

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

// Tooltip copies its title onto the child as aria-label. A plain span cannot
// carry aria-label (axe aria-prohibited-attr); role="img" makes the label valid.
function StatusGlyph({ label, children }) {
  return (
    <Tooltip title={label}>
      <span role="img" aria-label={label} style={{ display: 'flex', flexShrink: 0 }}>
        {children}
      </span>
    </Tooltip>
  );
}

// Helper component to render person name with status icons
function PersonDisplay({ person, type = 'Veteran', tapTarget44 = false }) {
  const theme = useTheme();
  if (!person) {
    return (
      <Typography variant="body2" color="text.secondary">
        N/A
      </Typography>
    );
  }

  const detailUrl =
    type === 'Veteran' ? paths.main.veterans.details(person.id) : paths.main.guardians.details(person.id);

  const crewPosition =
    type === 'Guardian' && typeof person.crew?.crew_position === 'string' ? person.crew.crew_position : '';
  const showCrewHeadset = crewPosition.trim() !== '';

  const fullName = `${person.name_first} ${person.name_last}`.trim();

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0, maxWidth: '100%' }}>
      {type === 'Veteran' ? (
        <StatusGlyph label="Veteran">
          <MedalMilitaryIcon size={18} weight="fill" color={personIconColor(theme, 'veteran')} />
        </StatusGlyph>
      ) : (
        <StatusGlyph label="Guardian">
          <UserIcon size={16} weight="regular" color={personIconColor(theme, 'guardian')} />
        </StatusGlyph>
      )}
      <RosterNameLink href={detailUrl} tapTarget44={tapTarget44}>
        {fullName}
      </RosterNameLink>
      {showCrewHeadset ? (
        <StatusGlyph label={crewPosition}>
          <HeadsetIcon size={16} weight="regular" />
        </StatusGlyph>
      ) : null}
      {!person.confirmed && (
        <StatusGlyph label="Not Confirmed - Needs to be called">
          <PhoneIcon size={16} weight="fill" color="red" />
        </StatusGlyph>
      )}
      {person.confirmed && (
        <StatusGlyph label="Confirmed">
          <CheckCircleIcon size={16} weight="fill" color="green" />
        </StatusGlyph>
      )}
      {person.nofly ? (
        <StatusGlyph label="No Fly: Yes - Ground transportation only">
          <CarIcon size={16} weight="fill" />
        </StatusGlyph>
      ) : (
        <StatusGlyph label={type === 'Veteran' ? 'Flying' : 'No Fly: No - Can fly'}>
          <AirplaneTiltIcon size={16} weight="fill" />
        </StatusGlyph>
      )}
    </Stack>
  );
}

function personInitials(person) {
  const first = person?.name_first?.[0] ?? '';
  const last = person?.name_last?.[0] ?? '';
  const initials = `${first}${last}`.toUpperCase();
  return initials || '?';
}

function RosterStatusIcons({ person, type, size = 16 }) {
  if (!person) {
    return null;
  }
  const crewPosition =
    type === 'Guardian' && typeof person.crew?.crew_position === 'string' ? person.crew.crew_position : '';
  const showCrewHeadset = crewPosition.trim() !== '';

  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
      {!person.confirmed ? (
        <StatusGlyph label="Not Confirmed - Needs to be called">
          <PhoneIcon size={size} weight="fill" color="red" />
        </StatusGlyph>
      ) : (
        <StatusGlyph label="Confirmed">
          <CheckCircleIcon size={size} weight="fill" color="green" />
        </StatusGlyph>
      )}
      {person.nofly ? (
        <StatusGlyph label="No Fly: Yes - Ground transportation only">
          <CarIcon size={size} weight="fill" />
        </StatusGlyph>
      ) : (
        <StatusGlyph label={type === 'Veteran' ? 'Flying' : 'No Fly: No - Can fly'}>
          <AirplaneTiltIcon size={size} weight="fill" />
        </StatusGlyph>
      )}
      {showCrewHeadset ? (
        <StatusGlyph label={crewPosition}>
          <HeadsetIcon size={size} weight="regular" />
        </StatusGlyph>
      ) : null}
    </Stack>
  );
}

function mobileCardSurfaceSx(theme, accent) {
  const isDark = theme.palette.mode === 'dark';
  const frame = {
    borderTop: '1px solid',
    borderRight: '1px solid',
    borderBottom: '1px solid',
    borderColor: 'divider',
  };
  if (accent === 'ready') {
    return {
      bgcolor: 'background.paper',
      border: '1px solid',
      borderColor: 'divider',
    };
  }
  if (accent === 'red') {
    return {
      ...frame,
      borderLeft: '4px solid',
      borderLeftColor: 'error.main',
      bgcolor: alpha(theme.palette.error.main, isDark ? 0.14 : 0.06),
    };
  }
  return {
    ...frame,
    borderLeft: '4px solid',
    borderLeftColor: 'warning.main',
    bgcolor: alpha(theme.palette.warning.main, isDark ? 0.14 : 0.07),
  };
}

function MobileBusPill({ pair, veteran, guardian }) {
  if (!veteran?.bus || veteran.bus === 'None') {
    return <Box sx={{ minWidth: 0 }} />;
  }

  if (pair.busMismatch && guardian?.bus) {
    return (
      <Stack spacing={0.25} sx={{ minWidth: 0, maxWidth: 'calc(100% - 88px)' }}>
        <Chip
          size="small"
          variant="outlined"
          label={`Vet: ${formatBusDisplay(veteran.bus)}`}
          sx={{ maxWidth: '100%', '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' } }}
        />
        <Chip
          size="small"
          variant="outlined"
          color="warning"
          label={`Grd: ${formatBusDisplay(guardian.bus)}`}
          sx={{ maxWidth: '100%', '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' } }}
        />
      </Stack>
    );
  }

  const swatch = getBusSwatch(veteran.bus);
  return (
    <Chip
      size="small"
      variant="outlined"
      icon={<BusIcon size={14} weight="fill" />}
      label={formatBusDisplay(veteran.bus)}
      sx={{
        maxWidth: 'calc(100% - 88px)',
        '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' },
        ...(swatch && {
          borderColor: swatch.hex,
          '& .MuiChip-icon': { color: swatch.hex },
        }),
      }}
    />
  );
}

function mobileCardSurface(theme, pair) {
  const accent = getPairReadinessAccent(pair);
  return mobileCardSurfaceSx(theme, accent);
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
  autoFocus = false,
  selectOnFocus = false,
  cursorAtEnd = false,
  clickToEdit = false,
  onEditCancel,
  onEditComplete,
  onEditTab,
  onOptimisticSave,
  onOptimisticSettled,
}) {
  const [localValue, setLocalValue] = React.useState(value);
  const [isSaving, setIsSaving] = React.useState(false);
  const inputRef = React.useRef(null);
  const cancelledRef = React.useRef(false);
  const committedRef = React.useRef(false);
  const localValueRef = React.useRef(value);
  const baselineValueRef = React.useRef(value);

  localValueRef.current = localValue;
  baselineValueRef.current = value;

  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  React.useLayoutEffect(() => {
    if (!autoFocus) {
      return;
    }
    const node = inputRef.current;
    if (!node) {
      return;
    }
    node.focus();
    if (selectOnFocus && typeof node.select === 'function') {
      node.select();
    } else if (cursorAtEnd && typeof node.setSelectionRange === 'function') {
      const length = String(node.value ?? '').length;
      node.setSelectionRange(length, length);
    }
  }, [autoFocus, selectOnFocus, cursorAtEnd]);

  const commitRef = React.useRef(null);
  commitRef.current = async ({ tabDirection = 0 } = {}) => {
    if (cancelledRef.current || committedRef.current) {
      return;
    }
    committedRef.current = true;
    const nextValue = localValue;
    const changed = nextValue !== value;
    if (changed) {
      onOptimisticSave?.(nextValue);
    }
    if (tabDirection) {
      onEditTab?.(tabDirection);
    } else if (clickToEdit) {
      onEditComplete?.();
    }
    if (!changed) {
      return;
    }
    setIsSaving(true);
    try {
      await onBlur(nextValue);
      onOptimisticSettled?.(true);
    } catch (error) {
      onOptimisticSettled?.(false);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  React.useEffect(() => {
    if (!clickToEdit) {
      return undefined;
    }
    return () => {
      if (cancelledRef.current || committedRef.current) {
        return;
      }
      const draft = localValueRef.current;
      const baseline = baselineValueRef.current;
      if (draft === baseline) {
        return;
      }
      // Strict Mode runs this cleanup on the dev-only remount cycle; only persist a
      // changed draft and never deactivate the cell from effect teardown.
      onOptimisticSave?.(draft);
      void onBlur(draft)
        .then(() => {
          onOptimisticSettled?.(true);
        })
        .catch(() => {
          onOptimisticSettled?.(false);
        });
    };
  }, [clickToEdit, onBlur, onOptimisticSave, onOptimisticSettled]);

  const handleBlur = async () => {
    if (cancelledRef.current) {
      return;
    }
    try {
      await commitRef.current?.();
    } catch {
      // Row handlers already toast; keep the editor from crashing the grid.
    }
  };

  const handleKeyDown = async (event) => {
    if (!clickToEdit) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelledRef.current = true;
      setLocalValue(value);
      onEditCancel?.();
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      try {
        await commitRef.current?.({ tabDirection: event.shiftKey ? -1 : 1 });
      } catch {
        onEditTab?.(event.shiftKey ? -1 : 1);
      }
      return;
    }
    if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      try {
        await commitRef.current?.();
      } catch {
        onEditComplete?.();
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
      onKeyDown={handleKeyDown}
      disabled={disabled || isSaving}
      variant="outlined"
      multiline={multiline}
      inputRef={inputRef}
      // `rows` fixes the height. MUI ignores minRows/maxRows when rows is set
      // and warns on every render; that warning walks the component stack.
      rows={multiline && minRows != null ? minRows : undefined}
      minRows={multiline && minRows != null ? undefined : minRows}
      maxRows={multiline && minRows != null ? undefined : maxRows}
      fullWidth={Boolean(minWidth)}
      sx={{
        maxWidth,
        minWidth: minWidth ?? undefined,
        width: minWidth ? '100%' : undefined,
        position: 'relative',
        '& .MuiOutlinedInput-root': minWidth ? { minWidth } : undefined,
      }}
      slotProps={{
        htmlInput: inputProps,
        input: {
          disableInjectingGlobalStyles: true,
          endAdornment: isSaving ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null,
        },
      }}
    />
  );
}

function EditableCheckbox({
  checked,
  onChange,
  ariaLabel,
  disabled = false,
  variant = 'checkbox',
  label,
}) {
  const [localChecked, setLocalChecked] = React.useState(Boolean(checked));
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    setLocalChecked(Boolean(checked));
  }, [checked]);

  const applyChange = React.useCallback(
    async (next) => {
      setLocalChecked(next);
      setIsSaving(true);
      try {
        await onChange(next);
      } catch {
        setLocalChecked(Boolean(checked));
      } finally {
        setIsSaving(false);
      }
    },
    [checked, onChange]
  );

  const handleCheckboxChange = async (event) => {
    await applyChange(event.target.checked);
  };

  if (variant === 'toggle') {
    return (
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'center' }}>
        <RosterFilterToggleButton
          active={localChecked}
          onChange={applyChange}
          aria-label={ariaLabel}
          density="compact"
          disabled={disabled || isSaving}
        >
          {label}
        </RosterFilterToggleButton>
        {isSaving ? <CircularProgress size={12} aria-hidden /> : null}
      </Stack>
    );
  }

  return (
    <Checkbox
      size="small"
      checked={localChecked}
      onChange={handleCheckboxChange}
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
const BusSelector = React.memo(function BusSelector({
  value,
  onChange,
  personId,
  personType,
  disabled = false,
  ariaLabel,
  defaultOpen = false,
  clickToEdit = false,
  onEditCancel,
  onEditComplete,
  onEditTab,
  onOptimisticSave,
  onOptimisticSettled,
}) {
  const theme = useTheme();
  const isNone = value === 'None' || !value;
  const pill = busAssignmentColors(theme, isNone);
  const selected = value || 'None';
  const [open, setOpen] = React.useState(Boolean(defaultOpen));
  const [menuMounted, setMenuMounted] = React.useState(Boolean(defaultOpen));
  const ignoreCloseRef = React.useRef(Boolean(defaultOpen));
  const tabbingRef = React.useRef(false);
  const selectRef = React.useRef(null);
  const clickToEditCtx = useRosterClickToEdit();

  React.useEffect(() => {
    if (!defaultOpen) {
      return undefined;
    }
    ignoreCloseRef.current = true;
    const timer = window.setTimeout(() => {
      ignoreCloseRef.current = false;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [defaultOpen]);

  React.useLayoutEffect(() => {
    if (clickToEdit) {
      selectRef.current?.focus();
    }
  }, [clickToEdit]);

  React.useEffect(() => {
    return clickToEditCtx?.store?.subscribeScroll?.(() => {
      if (!open) {
        return;
      }
      ignoreCloseRef.current = true;
      setOpen(false);
      if (clickToEdit) {
        onEditComplete?.();
      }
      window.setTimeout(() => {
        ignoreCloseRef.current = false;
      }, 0);
    });
  }, [clickToEdit, clickToEditCtx, onEditComplete, open]);

  React.useEffect(() => {
    if (!open || !clickToEdit) {
      return undefined;
    }
    const onPointerDown = (event) => {
      if (!(event.target instanceof Element) || !event.target.classList.contains('MuiBackdrop-root')) {
        return;
      }
      const key = rosterCellKeyFromPoint(event.clientX, event.clientY, event.target);
      if (key) {
        clickToEditCtx?.notePending(key);
      }
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Tab') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      tabbingRef.current = true;
      setOpen(false);
      onEditTab?.(event.shiftKey ? -1 : 1);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, clickToEdit, clickToEditCtx, onEditTab]);

  const mountMenu = () => {
    setMenuMounted(true);
    setOpen(true);
  };

  const finishEdit = (restore = true) => {
    setOpen(false);
    if (clickToEdit && restore) {
      onEditComplete?.();
    }
  };

  const handleChange = async (event) => {
    const next = event.target.value;
    onOptimisticSave?.(next);
    try {
      await onChange(next, personId, personType);
      onOptimisticSettled?.(true);
    } catch {
      onOptimisticSettled?.(false);
    } finally {
      finishEdit(true);
    }
  };

  const handleMenuPointerDown = (event) => {
    const key = rosterCellKeyFromPoint(event.clientX, event.clientY, event.target);
    if (key) {
      clickToEditCtx?.notePending(key);
    }
  };

  const menuItems = menuMounted
    ? BUS_OPTIONS.map((bus) => (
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
      ))
    : [
        <MenuItem key={selected} value={selected} sx={{ display: 'none' }}>
          {selected}
        </MenuItem>,
      ];

  return (
    <Select
      size="small"
      disableInjectingGlobalStyles
      value={selected}
      open={open}
      onOpen={mountMenu}
      onClose={() => {
        if (ignoreCloseRef.current) {
          return;
        }
        if (tabbingRef.current) {
          tabbingRef.current = false;
          setOpen(false);
          return;
        }
        finishEdit(true);
      }}
      onChange={(event) => {
        void handleChange(event);
      }}
      onKeyDown={(event) => {
        if (!clickToEdit) {
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          setOpen(false);
          onEditCancel?.();
        }
        if (event.key === 'Tab') {
          event.preventDefault();
          tabbingRef.current = true;
          setOpen(false);
          onEditTab?.(event.shiftKey ? -1 : 1);
        }
      }}
      disabled={disabled}
      inputRef={selectRef}
      inputProps={{ 'aria-label': ariaLabel || `${personType} bus` }}
      MenuProps={{
        onKeyDown: (event) => {
          if (!clickToEdit || event.key !== 'Tab') {
            return;
          }
          event.preventDefault();
          tabbingRef.current = true;
          setOpen(false);
          onEditTab?.(event.shiftKey ? -1 : 1);
        },
        slotProps: {
          backdrop: {
            onPointerDown: handleMenuPointerDown,
          },
        },
      }}
      renderValue={(current) => (
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', display: 'flex' }}>
          {isNone ? (
            <>
              <XIcon size={14} weight="bold" />
              <span>None</span>
            </>
          ) : (
            <>
              <BusIcon size={14} weight="fill" />
              <span>{formatBusDisplay(current)}</span>
            </>
          )}
        </Stack>
      )}
      sx={{
        minWidth: 145,
        maxWidth: '100%',
        width: '100%',
        backgroundColor: pill.fill,
        '& .MuiSelect-select': {
          paddingRight: '32px !important',
          whiteSpace: 'nowrap',
        },
        color: pill.text,
        borderRadius: '16px',
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: pill.border,
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: pill.border,
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: pill.border,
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
  defaultOpen = false,
  clickToEdit = false,
  onEditCancel,
  onEditComplete,
  onEditTab,
  onOptimisticSave,
  onOptimisticSettled,
}) {
  const selected = normalizeApparelSizeValue(value);
  const menuOptions = React.useMemo(() => {
    if (options.includes(selected)) {
      return options;
    }
    return [selected, ...options];
  }, [options, selected]);
  const [open, setOpen] = React.useState(Boolean(defaultOpen));
  const [menuMounted, setMenuMounted] = React.useState(Boolean(defaultOpen));
  const ignoreCloseRef = React.useRef(Boolean(defaultOpen));
  const tabbingRef = React.useRef(false);
  const selectRef = React.useRef(null);
  const clickToEditCtx = useRosterClickToEdit();

  React.useEffect(() => {
    if (!defaultOpen) {
      return undefined;
    }
    ignoreCloseRef.current = true;
    const timer = window.setTimeout(() => {
      ignoreCloseRef.current = false;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [defaultOpen]);

  React.useLayoutEffect(() => {
    if (clickToEdit) {
      selectRef.current?.focus();
    }
  }, [clickToEdit]);

  React.useEffect(() => {
    return clickToEditCtx?.store?.subscribeScroll?.(() => {
      if (!open) {
        return;
      }
      ignoreCloseRef.current = true;
      setOpen(false);
      if (clickToEdit) {
        onEditComplete?.();
      }
      window.setTimeout(() => {
        ignoreCloseRef.current = false;
      }, 0);
    });
  }, [clickToEdit, clickToEditCtx, onEditComplete, open]);

  React.useEffect(() => {
    if (!open || !clickToEdit) {
      return undefined;
    }
    const onPointerDown = (event) => {
      if (!(event.target instanceof Element) || !event.target.classList.contains('MuiBackdrop-root')) {
        return;
      }
      const key = rosterCellKeyFromPoint(event.clientX, event.clientY, event.target);
      if (key) {
        clickToEditCtx?.notePending(key);
      }
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Tab') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      tabbingRef.current = true;
      setOpen(false);
      onEditTab?.(event.shiftKey ? -1 : 1);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, clickToEdit, clickToEditCtx, onEditTab]);

  const finishEdit = () => {
    setOpen(false);
    if (clickToEdit) {
      onEditComplete?.();
    }
  };

  const handleChange = async (event) => {
    const next = event.target.value;
    onOptimisticSave?.(next);
    try {
      await onChange(next, personId, personType);
      onOptimisticSettled?.(true);
    } catch {
      onOptimisticSettled?.(false);
    } finally {
      finishEdit();
    }
  };

  const handleMenuPointerDown = (event) => {
    const key = rosterCellKeyFromPoint(event.clientX, event.clientY, event.target);
    if (key) {
      clickToEditCtx?.notePending(key);
    }
  };

  const menuItems = menuMounted
    ? menuOptions.map((size) => (
        <MenuItem key={size} value={size}>
          {size}
        </MenuItem>
      ))
    : [
        <MenuItem key={selected} value={selected} sx={{ display: 'none' }}>
          {selected}
        </MenuItem>,
      ];

  return (
    <Select
      size="small"
      disableInjectingGlobalStyles
      value={selected}
      open={open}
      onOpen={() => {
        setMenuMounted(true);
        setOpen(true);
      }}
      onClose={() => {
        if (ignoreCloseRef.current) {
          return;
        }
        if (tabbingRef.current) {
          tabbingRef.current = false;
          setOpen(false);
          return;
        }
        finishEdit();
      }}
      onChange={(event) => {
        void handleChange(event);
      }}
      onKeyDown={(event) => {
        if (!clickToEdit) {
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          setOpen(false);
          onEditCancel?.();
        }
        if (event.key === 'Tab') {
          event.preventDefault();
          tabbingRef.current = true;
          setOpen(false);
          onEditTab?.(event.shiftKey ? -1 : 1);
        }
      }}
      disabled={disabled}
      inputRef={selectRef}
      inputProps={{ 'aria-label': ariaLabel }}
      MenuProps={{
        onKeyDown: (event) => {
          if (!clickToEdit || event.key !== 'Tab') {
            return;
          }
          event.preventDefault();
          tabbingRef.current = true;
          setOpen(false);
          onEditTab?.(event.shiftKey ? -1 : 1);
        },
        slotProps: {
          backdrop: {
            onPointerDown: handleMenuPointerDown,
          },
        },
      }}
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

const HEADER_Z_INDEX = 3;
const HEADER_SURFACE = 'var(--mui-palette-background-level1)';
const STICKY_HEADER_CELL_SX = {
  borderBottom: '1px solid var(--mui-palette-divider)',
  boxShadow: '0 2px 6px -2px rgba(16, 24, 40, 0.18)',
};

const EXPAND_COL_WIDTH_PX = 40;
const INDEX_COL_WIDTH_PX = 40;
const NAME_COL_WIDTH_PX = 232;
const NAME_COL_MIN_PX = 216;

function leadingColumnBox(width) {
  return {
    width,
    minWidth: width,
    maxWidth: width,
    boxSizing: 'border-box',
  };
}

function rosterDataColumnSx(column) {
  return {
    width: column.width,
    minWidth: column.minWidth ?? column.width,
    ...(column.maxWidth != null ? { maxWidth: column.maxWidth } : {}),
  };
}

const ROSTER_PAIR_ESTIMATE_PX = 136;
const ROSTER_VIRTUAL_OVERSCAN = 9;
const JSDOM_FALLBACK_SCROLL_RECT = {
  width: 1200,
  height: 800,
  left: 0,
  top: 0,
  right: 1200,
  bottom: 800,
};

function observeRosterScrollRect(instance, cb) {
  const target = instance.scrollElement;
  if (!target) {
    return undefined;
  }
  const read = () => {
    const rect = target.getBoundingClientRect();
    if (rect.height > 0 && rect.width > 0) {
      cb(rect);
    } else {
      cb(JSDOM_FALLBACK_SCROLL_RECT);
    }
  };
  read();
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(read);
    observer.observe(target);
    return () => {
      observer.disconnect();
    };
  }
  return undefined;
}

function rosterPairIndexForCellKey(pairs, cellKey) {
  if (!cellKey) {
    return -1;
  }
  const parts = cellKey.split(':');
  const personId = parts[1];
  if (!personId) {
    return -1;
  }
  return pairs.findIndex((pair) => pair.people?.some((person) => person.id === personId));
}

function useRosterVirtualScrollToCell(pairs, virtualizer, suppressNotifyRef) {
  const ctx = useRosterClickToEdit();
  const store = ctx?.store;

  React.useLayoutEffect(() => {
    if (!store || !virtualizer) {
      return undefined;
    }
    return store.subscribeScrollTarget((cellKey) => {
      const pairIndex = rosterPairIndexForCellKey(pairs, cellKey);
      if (pairIndex >= 0) {
        if (suppressNotifyRef) {
          suppressNotifyRef.current = true;
        }
        virtualizer.scrollToIndex(pairIndex, { align: 'auto' });
        window.queueMicrotask(() => {
          if (suppressNotifyRef) {
            suppressNotifyRef.current = false;
          }
        });
      }
    });
  }, [pairs, store, virtualizer, suppressNotifyRef]);
}

function RosterScrollSelectCloser({ scrollContainerRef, suppressNotifyRef }) {
  const ctx = useRosterClickToEdit();
  const store = ctx?.store;

  React.useEffect(() => {
    const element = scrollContainerRef.current;
    if (!element || !store) {
      return undefined;
    }
    const onScroll = () => {
      if (suppressNotifyRef?.current) {
        return;
      }
      store.notifyScroll();
    };
    element.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      element.removeEventListener('scroll', onScroll);
    };
  }, [scrollContainerRef, store]);

  return null;
}

function usePinnedPairIndices(pairs, store) {
  const activePairIndex = React.useSyncExternalStore(
    React.useCallback((onStoreChange) => store?.subscribeActive(onStoreChange) ?? (() => {}), [store]),
    () => rosterPairIndexForCellKey(pairs, store?.getActiveCellKey()),
    () => -1
  );
  const focusPairIndex = React.useSyncExternalStore(
    React.useCallback((onStoreChange) => store?.subscribeFocus(onStoreChange) ?? (() => {}), [store]),
    () => rosterPairIndexForCellKey(pairs, store?.getFocusKey()),
    () => -1
  );
  const pendingPairIndex = React.useSyncExternalStore(
    React.useCallback((onStoreChange) => store?.subscribeActive(onStoreChange) ?? (() => {}), [store]),
    () => rosterPairIndexForCellKey(pairs, store?.getPendingTabNavigation()?.key),
    () => -1
  );

  return React.useMemo(() => {
    const indices = new Set();
    [activePairIndex, focusPairIndex, pendingPairIndex].forEach((index) => {
      if (index >= 0) {
        indices.add(index);
      }
    });
    return indices;
  }, [activePairIndex, focusPairIndex, pendingPairIndex]);
}

function VirtualizedDesktopRosterPairs({
  pairs,
  scrollContainerRef,
  columnSpan,
  onUpdate,
  onOpenPairingDialog,
  activityPreset,
  guardiansFocus,
  veteransFocus,
  readOnly,
  compactRoster,
  stickyEnabled,
  expandedPairIds,
  onTogglePairExpanded,
  scrollPaddingStart,
  ariaRowCount,
  suppressScrollNotifyRef,
}) {
  const ctx = useRosterClickToEdit();
  const store = ctx?.store;
  const pinnedPairIndices = usePinnedPairIndices(pairs, store);

  React.useLayoutEffect(() => {
    if (!store) {
      return undefined;
    }
    store.setTraversalCellKeys(
      buildRosterTraversalCellKeys(pairs, {
        activityPreset,
        guardiansFocus,
        veteransFocus,
        readOnly,
      })
    );
    return undefined;
  }, [store, pairs, activityPreset, guardiansFocus, veteransFocus, readOnly]);

  const rangeExtractor = React.useCallback(
    (range) => {
      const next = new Set(defaultRangeExtractor(range));
      pinnedPairIndices.forEach((index) => {
        next.add(index);
      });
      return [...next].sort((left, right) => left - right);
    },
    [pinnedPairIndices]
  );

  const virtualizer = useVirtualizer({
    count: pairs.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => ROSTER_PAIR_ESTIMATE_PX,
    overscan: ROSTER_VIRTUAL_OVERSCAN,
    observeElementRect: observeRosterScrollRect,
    scrollPaddingStart,
    rangeExtractor,
  });

  const measureElementRef = React.useRef(virtualizer.measureElement);
  measureElementRef.current = virtualizer.measureElement;
  const measurePairBody = React.useCallback((node) => {
    measureElementRef.current?.(node);
  }, []);

  useRosterVirtualScrollToCell(pairs, virtualizer, suppressScrollNotifyRef);

  const renderPairRow = (pair, index, bodyRef) => (
    <PairRowStacked
      key={pair.pairId}
      pair={pair}
      index={index}
      onUpdate={onUpdate}
      activityPreset={activityPreset}
      guardiansFocus={guardiansFocus}
      veteransFocus={veteransFocus}
      onOpenPairingDialog={onOpenPairingDialog}
      readOnly={readOnly}
      compactRoster={compactRoster}
      stickyEnabled={stickyEnabled}
      bodyRef={bodyRef}
      bodyDataIndex={index}
      isExpanded={expandedPairIds.has(pair.pairId)}
      onToggleExpanded={onTogglePairExpanded}
      ariaRowIndex={index + 2}
    />
  );

  const virtualItems = virtualizer.getVirtualItems();
  const resolvedItems =
    virtualItems.length > 0
      ? virtualItems
      : pairs.map((_, index) => ({
          index,
          key: index,
          start: index * ROSTER_PAIR_ESTIMATE_PX,
          end: (index + 1) * ROSTER_PAIR_ESTIMATE_PX,
        }));

  const paddingTop = virtualItems.length > 0 ? resolvedItems[0].start : 0;
  const paddingBottom =
    virtualItems.length > 0 ? virtualizer.getTotalSize() - resolvedItems[resolvedItems.length - 1].end : 0;

  return (
    <>
      {paddingTop > 0 ? (
        <TableBody aria-hidden>
          <TableRow>
            <TableCell
              colSpan={columnSpan}
              sx={{ height: paddingTop, p: 0, border: 0, lineHeight: 0, verticalAlign: 'top' }}
            />
          </TableRow>
        </TableBody>
      ) : null}
      {resolvedItems.map((virtualRow) =>
        renderPairRow(pairs[virtualRow.index], virtualRow.index, measurePairBody)
      )}
      {paddingBottom > 0 ? (
        <TableBody aria-hidden>
          <TableRow>
            <TableCell
              colSpan={columnSpan}
              sx={{ height: paddingBottom, p: 0, border: 0, lineHeight: 0, verticalAlign: 'top' }}
            />
          </TableRow>
        </TableBody>
      ) : null}
    </>
  );
}

// Memoized so a parent render does not rebuild every visible row's inputs.
// Name, status, and bus filters stay on the section; they are not row props,
// so changing them does not invalidate rows whose pair data is unchanged.
export const PairRowStacked = React.memo(function PairRowStacked({
  pair,
  index,
  onUpdate,
  onOpenPairingDialog,
  activityPreset = ACTIVITY_PRESETS.OPS,
  guardiansFocus = false,
  veteransFocus = false,
  readOnly = false,
  compactRoster = false,
  stickyEnabled = false,
  bodyRef,
  bodyDataIndex,
  isExpanded = false,
  onToggleExpanded,
  ariaRowIndex,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [localAssignedTo, setLocalAssignedTo] = React.useState(null);
  const veteran = pair.people.find((p) => p.type === 'Veteran');
  const guardian = pair.people.find((p) => p.type === 'Guardian');

  const rowSurface = index % 2 === 0 ? ROW_SURFACE_DEFAULT : ROW_SURFACE_PAPER;
  const rowHoverSurface = opaqueRowHoverSurface(rowSurface);
  const readinessAccent =
    compactRoster && activityPreset === ACTIVITY_PRESETS.OPS ? getPairReadinessAccent(pair) : 'ready';
  const accentSx =
    readinessAccent === 'red'
      ? {
          borderLeft: '3px solid',
          borderLeftColor: 'error.main',
          backgroundColor: alpha(theme.palette.error.main, isDark ? 0.14 : 0.06),
        }
      : readinessAccent === 'amber'
        ? {
            borderLeft: '3px solid',
            borderLeftColor: 'warning.main',
            backgroundColor: alpha(theme.palette.warning.main, isDark ? 0.14 : 0.07),
          }
        : {};
  const pairRowSx = {
    backgroundColor: rowSurface,
    ...accentSx,
    '&:hover': {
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

  const handleSyncCallAssignment = React.useCallback(async () => {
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
  }, [guardian, onUpdate, veteranAssignedTo]);

  const handleAssignedToCallChange = React.useCallback(
    async (newValue) => {
      if (veteran && onUpdate) {
        try {
          setLocalAssignedTo(newValue);
          await runRosterWrites(
            onUpdate,
            pairedRosterWrites(veteran.id, 'Veteran', { call: { assigned_to: newValue } }, guardian)
          );
          setLocalAssignedTo(null);
          toast.success('Call assignment updated');
        } catch (error) {
          setLocalAssignedTo(null);
          toast.error('Failed to update call assignment');
          throw error;
        }
      }
    },
    [guardian, onUpdate, veteran]
  );

  const handleSeatChange = React.useCallback(
    async (newValue, personId, personType) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, personType, { flight: { seat: newValue } });
        toast.success('Seat updated');
      } catch (error) {
        toast.error('Failed to update seat');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleBusChange = React.useCallback(
    async (newValue, personId, personType) => {
      if (!onUpdate) {
        return;
      }
      const writes = pairedRosterWrites(personId, personType, { flight: { bus: newValue } }, guardian);
      try {
        await runRosterWrites(onUpdate, writes);
        toast.success(writes.length > 1 ? 'Bus updated for both veteran and guardian' : 'Bus updated');
      } catch (error) {
        toast.error('Failed to update bus');
        throw error;
      }
    },
    [guardian, onUpdate]
  );

  const handleAddGuardian = React.useCallback(() => {
    if (veteran) {
      onOpenPairingDialog(veteran);
    }
  }, [onOpenPairingDialog, veteran]);

  const handleMiddleNameChange = React.useCallback(
    async (newValue, personId, personType) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, personType, { name: { middle: newValue } });
        toast.success('Middle name updated');
      } catch (error) {
        toast.error('Failed to update middle name');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleMobilePhoneChange = React.useCallback(
    async (newValue, personId, personType) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, personType, { address: { phone_mbl: newValue } });
        toast.success('Mobile phone updated');
      } catch (error) {
        toast.error('Failed to update mobile phone');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleTrainingCompleteChange = React.useCallback(
    async (nextValue, personId) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, 'Guardian', { flight: { training_complete: nextValue } });
        toast.success('Training updated');
      } catch (error) {
        toast.error('Failed to update training');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleTrainingNotesChange = React.useCallback(
    async (newValue, personId) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, 'Guardian', { flight: { training_notes: newValue } });
        toast.success('Training notes updated');
      } catch (error) {
        toast.error('Failed to update training notes');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleApparelNotesChange = React.useCallback(
    async (newValue, personId, personType) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, personType, { apparel_notes: newValue });
        toast.success('Apparel notes updated');
      } catch (error) {
        toast.error('Failed to update apparel notes');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleApparelShirtSizeChange = React.useCallback(
    async (newValue, personId, personType) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, personType, {
          apparel_shirt_size: normalizeApparelSizeValue(newValue),
        });
        toast.success('Apparel shirt size updated');
      } catch (error) {
        toast.error('Failed to update apparel shirt size');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleApparelJacketSizeChange = React.useCallback(
    async (newValue, personId, personType) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, personType, {
          apparel_jacket_size: normalizeApparelSizeValue(newValue),
        });
        toast.success('Apparel jacket size updated');
      } catch (error) {
        toast.error('Failed to update apparel jacket size');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleWaiverChange = React.useCallback(
    async (nextValue, personId) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, 'Guardian', { flight_waiver: nextValue });
        toast.success('Waiver updated');
      } catch (error) {
        toast.error('Failed to update waiver');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleTrainingSeeDocChange = React.useCallback(
    async (nextValue, personId) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, 'Guardian', { flight_training_see_doc: nextValue });
        toast.success('See Medical updated');
      } catch (error) {
        toast.error('Failed to update See Medical');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleMailCallReceivedChange = React.useCallback(
    async (nextValue, personId) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, 'Veteran', { mail_call_received: nextValue });
        toast.success('Mail call received updated');
      } catch (error) {
        toast.error('Failed to update mail call received');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleMailCallAdoptChange = React.useCallback(
    async (nextValue, personId) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, 'Veteran', { mail_call_adopt: nextValue });
        toast.success('Mail call adoption updated');
      } catch (error) {
        toast.error('Failed to update mail call adoption');
        throw error;
      }
    },
    [onUpdate]
  );

  const handleMailCallNotesChange = React.useCallback(
    async (newValue, personId) => {
      if (!onUpdate) {
        return;
      }
      try {
        await onUpdate(personId, 'Veteran', { mail_call_notes: newValue });
        toast.success('Mail call notes updated');
      } catch (error) {
        toast.error('Failed to update mail call notes');
        throw error;
      }
    },
    [onUpdate]
  );

  const handlers = React.useMemo(
    () => ({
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
    }),
    [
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
    ]
  );

  // Guardians focus keeps the guardian row as the one staff see first. A veteran
  // row stays when that pair has no guardian, so unpaired veterans can still be edited.
  const showVeteranRow = !guardiansFocus || (Boolean(veteran) && !guardian);
  const showGuardianRow = Boolean(guardian) && !(veteransFocus && veteran);

  const renderLeadingCells = (isPrimary) => (
    <>
      <TableCell
        sx={{
          borderBottom: 'none',
          ...leadingColumnBox(EXPAND_COL_WIDTH_PX),
        }}
      >
        {isPrimary ? (
          <IconButton
            aria-label="expand row"
            aria-expanded={isExpanded}
            size="small"
            onClick={() => onToggleExpanded?.(pair.pairId)}
          >
            {isExpanded ? <CaretUpIcon /> : <CaretDownIcon />}
          </IconButton>
        ) : null}
      </TableCell>
      <TableCell
        sx={{
          textAlign: 'center',
          borderBottom: 'none',
          ...leadingColumnBox(INDEX_COL_WIDTH_PX),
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
    <TableBody ref={bodyRef} data-index={bodyDataIndex} data-testid={`roster-pair-${pair.pairId}`}>
      {/* Veteran Row */}
      {showVeteranRow && (
        <TableRow sx={pairRowSx} aria-label={veteranRowLabel} aria-rowindex={ariaRowIndex}>
          {renderLeadingCells(true)}
          <TableCell
            sx={{
              borderBottom: 'none',
              width: NAME_COL_WIDTH_PX,
              minWidth: NAME_COL_MIN_PX,
              maxWidth: NAME_COL_WIDTH_PX,
            }}
          >
            <PersonDisplay person={veteran} type="Veteran" />
          </TableCell>
          {columns.map((column) => (
            <TableCell
              key={column.id}
              sx={{
                borderBottom: 'none',
                ...rosterDataColumnSx(column),
                textAlign: column.align || 'left',
                ...(stickyEnabled && { position: 'relative', zIndex: 0 }),
              }}
            >
              <RosterActivityCell
                columnId={column.id}
                person={veteran}
                pair={pair}
                personType="Veteran"
                handlers={handlers}
                localAssignedTo={localAssignedTo}
                hasCallMismatch={hasCallMismatch}
              />
            </TableCell>
          ))}
        </TableRow>
      )}

      {/* Guardian Row (if guardian exists) - same background as veteran */}
      {showGuardianRow && (
        <TableRow sx={pairRowSx}>
          {renderLeadingCells(!showVeteranRow)}
          <TableCell
            sx={{
              borderBottom: 'none',
              width: NAME_COL_WIDTH_PX,
              minWidth: NAME_COL_MIN_PX,
              maxWidth: NAME_COL_WIDTH_PX,
            }}
          >
            <PersonDisplay person={guardian} type="Guardian" />
          </TableCell>
          {columns.map((column) => (
            <TableCell
              key={column.id}
              sx={{
                borderBottom: 'none',
                ...rosterDataColumnSx(column),
                textAlign: column.align || 'left',
                ...(stickyEnabled && { position: 'relative', zIndex: 0 }),
              }}
            >
              <RosterActivityCell
                columnId={column.id}
                person={guardian}
                pair={pair}
                personType="Guardian"
                handlers={handlers}
                localAssignedTo={localAssignedTo}
                hasCallMismatch={hasCallMismatch}
              />
            </TableCell>
          ))}
        </TableRow>
      )}

      {/* Add Guardian button row if no guardian */}
      {!guardian && !readOnly && (
        <TableRow sx={pairRowSx}>
          <TableCell sx={{ borderBottom: 'none', ...leadingColumnBox(EXPAND_COL_WIDTH_PX) }} />
          <TableCell sx={{ borderBottom: 'none', ...leadingColumnBox(INDEX_COL_WIDTH_PX) }} />
          <TableCell sx={{ borderBottom: 'none' }}>
            <Button
              startIcon={<PlusIcon size={16} />}
              size="small"
              variant="outlined"
              onClick={handleAddGuardian}
              sx={rosterOutlinedPrimarySx(theme)}
            >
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
          {isExpanded ? (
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
                {showGuardianRow && (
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
          ) : null}
        </TableCell>
      </TableRow>
    </TableBody>
  );
});

const ROW_SURFACE_DEFAULT = 'var(--mui-palette-background-default)';
const ROW_SURFACE_PAPER = 'var(--mui-palette-background-paper)';

/** Solid hover fill for striped rows (action.hover is translucent). */
function opaqueRowHoverSurface(rowSurface) {
  return `color-mix(in srgb, var(--mui-palette-text-primary) 7%, ${rowSurface})`;
}

function GuardianTrainingCardChips({ guardian }) {
  if (!guardian) {
    return null;
  }
  const chips = [];
  chips.push({
    key: 'trained',
    label: guardian.training_complete === true ? 'Trained' : 'Needs Training',
    color: guardian.training_complete === true ? 'success' : 'warning',
  });
  if (guardian.flight_waiver === true) {
    chips.push({ key: 'waiver', label: 'Waiver', color: 'default' });
  }
  if (guardian.flight_training_see_doc === true) {
    chips.push({ key: 'see', label: 'See Medical', color: 'info' });
  }
  return (
    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5, mt: 0.75, minWidth: 0 }}>
      {chips.map((chip) => (
        <Chip key={chip.key} size="small" label={chip.label} color={chip.color} variant="outlined" />
      ))}
    </Stack>
  );
}

function RosterMobileCardList({
  pairs,
  readOnly,
  onEditPair,
  onAddGuardian,
  activityPreset,
  guardiansFocus = false,
  veteransFocus = false,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const showEdit = activityPreset !== ACTIVITY_PRESETS.MEDICAL;
  const isTrainingView = activityPreset === ACTIVITY_PRESETS.TRAINING;
  return (
    <Box component="ul" aria-label="Roster" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {pairs.map((pair) => {
        const veteran = pair.people.find((person) => person.type === 'Veteran');
        const guardian = pair.people.find((person) => person.type === 'Guardian');
        const label = veteran ? `${veteran.name_first} ${veteran.name_last}`.trim() : 'Roster entry';
        const unpaired = veteranHasNoGuardian(pair);
        const veteranUrl = veteran ? paths.main.veterans.details(veteran.id) : '#';
        const guardianUrl = guardian ? paths.main.guardians.details(guardian.id) : '#';
        const showGuardianBlock = Boolean(guardian) && !(veteransFocus && veteran);
        const showVeteranBlock = Boolean(veteran) && !(guardiansFocus && guardian);

        return (
          <Box component="li" key={pair.pairId} sx={{ mb: 1.5 }}>
            <Card
              component="article"
              aria-label={label}
              variant="outlined"
              sx={{
                p: 1.5,
                overflow: 'hidden',
                ...mobileCardSurface(theme, pair),
              }}
            >
              <Stack spacing={0} sx={{ minWidth: 0 }}>
                {showVeteranBlock ? (
                  <>
                    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
                      <Avatar
                        aria-hidden
                        sx={{
                          width: 34,
                          height: 34,
                          fontSize: '0.8125rem',
                          fontWeight: 700,
                          bgcolor: alpha(theme.palette.info.main, isDark ? 0.22 : 0.12),
                          color: isDark ? theme.palette.info.light : theme.palette.info.dark,
                          flexShrink: 0,
                        }}
                      >
                        {personInitials(veteran)}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}>
                        <RosterNameLink href={veteranUrl} tapTarget44>
                          {label}
                        </RosterNameLink>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{ alignItems: 'center', mt: 0.25, flexWrap: 'wrap', rowGap: 0.25 }}
                        >
                          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                            Veteran
                          </Typography>
                          <RosterStatusIcons person={veteran} type="Veteran" size={14} />
                        </Stack>
                      </Box>
                    </Stack>

                    <Stack
                      direction="row"
                      sx={{
                        flexWrap: 'wrap',
                        gap: 0.5,
                        mt: 1,
                        minWidth: 0,
                        maxWidth: '100%',
                      }}
                    >
                      <ReadinessChipsCollapsed pair={pair} />
                    </Stack>
                  </>
                ) : null}

                {showGuardianBlock ? (
                  <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', mt: 1.25, pt: 1.25 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                      <StatusGlyph label="Guardian">
                        <UserIcon size={16} weight="regular" color={personIconColor(theme, 'guardian')} />
                      </StatusGlyph>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <RosterNameLink
                          href={guardianUrl}
                          tapTarget44
                          aria-label={`${guardian.name_first} ${guardian.name_last}`.trim()}
                        >
                          {`${guardian.name_first} ${guardian.name_last}`.trim()}
                        </RosterNameLink>
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 0.25 }}>
                          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                            Guardian
                          </Typography>
                          <RosterStatusIcons person={guardian} type="Guardian" size={14} />
                        </Stack>
                        {isTrainingView ? <GuardianTrainingCardChips guardian={guardian} /> : null}
                      </Box>
                    </Stack>
                  </Box>
                ) : unpaired ? (
                  <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', mt: 1.25, pt: 1.25 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}
                    >
                      <Typography variant="body2" sx={{ color: '#d32f2f', fontWeight: 600 }}>
                        No guardian assigned
                      </Typography>
                      {!readOnly && onAddGuardian && veteran ? (
                        <Button
                          startIcon={<PlusIcon size={16} />}
                          variant="outlined"
                          size="small"
                          onClick={() => onAddGuardian(veteran)}
                          sx={{
                            ...TOUCH_TARGET_SX,
                            '--Button-minHeight': '44px',
                            flexShrink: 0,
                            ...rosterOutlinedPrimarySx(theme),
                          }}
                        >
                          Add Guardian
                        </Button>
                      ) : null}
                    </Stack>
                  </Box>
                ) : null}

                <Stack
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mt: 1.5,
                    minWidth: 0,
                    gap: 1,
                  }}
                >
                  <MobileBusPill pair={pair} veteran={veteran} guardian={guardian} />
                  {!readOnly && veteran && showEdit ? (
                    <Button
                      variant="outlined"
                      aria-label={`Edit ${label}`}
                      onClick={(event) => onEditPair(pair, event.currentTarget)}
                      sx={{
                        ...TOUCH_TARGET_SX,
                        '--Button-minHeight': '44px',
                        minHeight: 44,
                        minWidth: 72,
                        flexShrink: 0,
                        ...rosterOutlinedPrimarySx(theme),
                      }}
                    >
                      Edit
                    </Button>
                  ) : null}
                </Stack>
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
  onRosterRefresh,
  onPairingComplete,
  flightName,
  flightId,
  activityPreset = ACTIVITY_PRESETS.OPS,
  guardiansFocus = false,
  veteransFocus = false,
  readOnly = false,
  compactRoster: compactRosterProp,
  onRosterSheetDirtyChange,
  desktopScrollInStickyUnit = false,
  mainNavHeightPx = 56,
  rosterToolbarHeight = 0,
}) {
  const isMobile = useMediaQuery('(max-width:899px)');
  const stickyEnabled = !isMobile;
  const compactRoster =
    compactRosterProp ?? (!isMobile && activityPreset === ACTIVITY_PRESETS.OPS);
  const columns = getColumnConfig(activityPreset, guardiansFocus, { compactRoster });
  const headerBackground = HEADER_SURFACE;

  const gridMaxHeightCss =
    rosterToolbarHeight > 0
      ? `calc(100dvh - ${mainNavHeightPx}px - ${rosterToolbarHeight}px - 16px)`
      : `calc(100dvh - ${mainNavHeightPx}px - 12rem - 16px)`;
  const [pairingDialogOpen, setPairingDialogOpen] = React.useState(false);
  const [selectedVeteranForPairing, setSelectedVeteranForPairing] = React.useState(null);
  const [editingPair, setEditingPair] = React.useState(null);
  const editReturnFocusRef = React.useRef(null);
  const scrollContainerRef = React.useRef(null);
  const suppressScrollNotifyRef = React.useRef(false);
  const tableHeadRef = React.useRef(null);
  const [scrollPaddingStart, setScrollPaddingStart] = React.useState(0);
  const [expandedPairIds, setExpandedPairIds] = React.useState(() => new Set());
  const rosterColumnSpan = 3 + columns.length;
  const ariaRowCount = pairs.length + 1;

  const onTogglePairExpanded = React.useCallback((pairId) => {
    setExpandedPairIds((current) => {
      const next = new Set(current);
      if (next.has(pairId)) {
        next.delete(pairId);
      } else {
        next.add(pairId);
      }
      return next;
    });
  }, []);

  React.useLayoutEffect(() => {
    const head = tableHeadRef.current;
    if (!head || isMobile) {
      return undefined;
    }
    const measure = () => {
      setScrollPaddingStart(head.getBoundingClientRect().height);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(head);
    return () => {
      observer.disconnect();
    };
  }, [isMobile, columns, compactRoster]);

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
      <Box
        component="section"
        aria-label="Roster grid"
        data-sticky={stickyEnabled ? 'true' : 'false'}
        sx={{
          width: '100%',
          ...(desktopScrollInStickyUnit && {
            flex: '1 1 auto',
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
          }),
        }}
      >
        {isMobile ? (
          <RosterMobileCardList
            pairs={pairs}
            readOnly={readOnly}
            onEditPair={handleOpenEditPair}
            onAddGuardian={readOnly ? undefined : handleOpenPairingDialog}
            activityPreset={activityPreset}
            guardiansFocus={guardiansFocus}
            veteransFocus={veteransFocus}
          />
        ) : (
          <RosterClickToEditProvider readOnly={readOnly} activityPreset={activityPreset} flightId={flightId}>
          <RosterScrollSelectCloser
            scrollContainerRef={scrollContainerRef}
            suppressNotifyRef={suppressScrollNotifyRef}
          />
          <Box
            ref={scrollContainerRef}
            data-scroll-container="true"
            data-testid="roster-scroll-container"
            data-sticky="true"
            sx={{
              width: '100%',
              overflow: 'auto',
              overscrollBehavior: 'auto',
              ...(desktopScrollInStickyUnit
                ? {
                    flex: '1 1 auto',
                    minHeight: 0,
                    maxHeight: 'none',
                    borderTop: 1,
                    borderBottom: 1,
                    borderColor: 'divider',
                    borderBottomLeftRadius: 'inherit',
                    borderBottomRightRadius: 'inherit',
                  }
                : {
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    maxHeight: gridMaxHeightCss,
                    minHeight: '360px',
                  }),
            }}
          >
            <Table
              stickyHeader
              size={compactRoster ? 'small' : 'medium'}
              aria-rowcount={ariaRowCount}
              sx={{ tableLayout: 'fixed', width: '100%' }}
            >
              <TableHead
                ref={tableHeadRef}
                data-header-surface="opaque"
                data-header-background={headerBackground}
                data-header-shadow="true"
                data-z-index={String(HEADER_Z_INDEX)}
              >
                <TableRow>
                  <TableCell
                    data-sticky="true"
                    sx={{
                      ...leadingColumnBox(EXPAND_COL_WIDTH_PX),
                      ...(stickyEnabled && {
                        position: 'sticky',
                        top: 0,
                        zIndex: HEADER_Z_INDEX,
                        backgroundColor: headerBackground,
                        ...STICKY_HEADER_CELL_SX,
                      }),
                    }}
                  />
                  <TableCell
                    data-sticky="true"
                    sx={{
                      ...leadingColumnBox(INDEX_COL_WIDTH_PX),
                      ...(stickyEnabled && {
                        position: 'sticky',
                        top: 0,
                        zIndex: HEADER_Z_INDEX,
                        backgroundColor: headerBackground,
                        ...STICKY_HEADER_CELL_SX,
                      }),
                    }}
                  />
                  <TableCell
                    component="th"
                    scope="col"
                    role="columnheader"
                    data-sticky={stickyEnabled ? 'true' : 'false'}
                    sx={{
                      fontWeight: 600,
                      width: NAME_COL_WIDTH_PX,
                      minWidth: NAME_COL_MIN_PX,
                      maxWidth: NAME_COL_WIDTH_PX,
                      ...(stickyEnabled && {
                        position: 'sticky',
                        top: 0,
                        zIndex: HEADER_Z_INDEX,
                        backgroundColor: headerBackground,
                        ...STICKY_HEADER_CELL_SX,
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
                        ...rosterDataColumnSx(column),
                        textAlign: column.align || 'left',
                        ...(stickyEnabled && {
                          position: 'sticky',
                          top: 0,
                          zIndex: HEADER_Z_INDEX,
                          backgroundColor: headerBackground,
                          ...STICKY_HEADER_CELL_SX,
                        }),
                      }}
                    >
                      {column.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <VirtualizedDesktopRosterPairs
                pairs={pairs}
                scrollContainerRef={scrollContainerRef}
                columnSpan={rosterColumnSpan}
                onUpdate={onUpdate}
                activityPreset={activityPreset}
                guardiansFocus={guardiansFocus}
                veteransFocus={veteransFocus}
                onOpenPairingDialog={readOnly ? undefined : handleOpenPairingDialog}
                readOnly={readOnly}
                compactRoster={compactRoster}
                stickyEnabled={stickyEnabled}
                expandedPairIds={expandedPairIds}
                onTogglePairExpanded={onTogglePairExpanded}
                scrollPaddingStart={scrollPaddingStart}
                ariaRowCount={ariaRowCount}
                suppressScrollNotifyRef={suppressScrollNotifyRef}
              />
            </Table>
          </Box>
          </RosterClickToEditProvider>
        )}
      </Box>

      {isMobile || editingPair ? (
        <RosterMobileEditSheet
          pair={editingPair}
          open={Boolean(editingPair)}
          onClose={handleCloseEditSheet}
          onUpdate={onUpdate}
          onRosterRefresh={onRosterRefresh}
          onDirtyChange={onRosterSheetDirtyChange}
          returnFocusRef={editReturnFocusRef}
          activityPreset={activityPreset}
          guardiansFocus={guardiansFocus}
          veteransFocus={veteransFocus}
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
