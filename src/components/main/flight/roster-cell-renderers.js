/**
 * Cell renderer functions for flight roster grid columns
 */

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import { rosterOutlinedSemanticChipSx } from '@/components/main/flight/roster-accessible-chips';
import { rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';
import { controls } from '@/styles/theme/controls';
import { Bus as BusIcon } from '@phosphor-icons/react/dist/ssr/Bus';
import { CheckCircle as CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';
import { XCircle as XCircleIcon } from '@phosphor-icons/react/dist/ssr/XCircle';

import { formatLegacyPhoneDisplay } from '@/lib/format-phone-number';
import { formatBusDisplay, getBusSwatch } from '@/lib/bus-display';
import { busAssignmentColors } from '@/lib/bus-assignment-colors';
import { RosterMobilePhoneField } from '@/components/main/shared/roster-mobile-phone-field';
import { normalizeApparelSizeValue } from '@/constants/apparel-size-options';

import { ACTIVITY_PRESETS, getColumnConfig } from './column-configs';
import { formatRosterBirthDate } from './roster-format';
import { getAssignedTo, getPairStatusIssues, getVeteranGroup, normalizeMedExprnc } from './roster-helpers';
import { ReadinessChipsCell } from './roster-readiness';
import {
  clickToEditEditorProps,
  RosterClickToEditCell,
  rosterCellKey,
  rosterPersonName,
  useRosterClickToEdit,
  useRosterClickToEditCell,
} from './roster-click-to-edit-cell';

const rosterWrapTextSx = {
  display: 'block',
  minWidth: 0,
  maxWidth: '100%',
  overflow: 'hidden',
  whiteSpace: 'normal',
  overflowWrap: 'normal',
  wordBreak: 'normal',
};

function RosterWrappingText({ value, placeholder = '—' }) {
  const text = value == null || String(value).trim() === '' ? placeholder : String(value);
  return (
    <Typography variant="body2" sx={rosterWrapTextSx}>
      {text}
    </Typography>
  );
}

/**
 * Render seat cell (editable for veteran and guardian)
 */
export function renderSeatCell(person, personType, handlers) {
  if (!person) return null;

  const { EditableField, handleSeatChange, readOnly } = handlers;
  return (
    <EditableField
      value={person.seat || ''}
      onBlur={(newValue) => handleSeatChange(newValue, person.id, personType)}
      placeholder="04A"
      maxWidth={112}
      minWidth={72}
      disabled={readOnly}
      inputProps={{
        style: { minWidth: '4.5ch', textAlign: 'center' },
        'aria-label': `${personType} seat assignment`,
      }}
    />
  );
}

/**
 * Render bus cell (selector for veteran, display for guardian)
 */
export function renderBusCell(person, personType, handlers) {
  if (!person) return null;

  if (personType === 'Veteran') {
    const { BusSelector, handleBusChange, readOnly } = handlers;
    const name = `${person.name_first ?? ''} ${person.name_last ?? ''}`.trim();
    return (
      <BusSelector
        value={person.bus}
        onChange={handleBusChange}
        personId={person.id}
        personType={personType}
        disabled={readOnly}
        ariaLabel={name ? `Bus for ${name}` : `${personType} bus`}
      />
    );
  }

  const isNone = person.bus === 'None' || !person.bus;
  const swatch = getBusSwatch(person.bus);
  const label = isNone ? 'None' : formatBusDisplay(person.bus);
  return (
    <Stack
      direction="row"
      spacing={0.75}
      sx={{
        alignItems: 'center',
        display: 'inline-flex',
        maxWidth: '100%',
        minWidth: 0,
      }}
      title="Guardian bus follows the veteran's bus"
    >
      {swatch ? (
        <Box
          component="span"
          aria-hidden
          sx={{
            width: 10,
            height: 10,
            borderRadius: '2px',
            bgcolor: swatch.hex,
            border: swatch.colorName === 'White' ? '1px solid rgba(0,0,0,0.2)' : 'none',
            flexShrink: 0,
          }}
        />
      ) : null}
      {isNone ? <XIcon size={14} weight="bold" /> : <BusIcon size={14} weight="fill" />}
      <Typography variant="body2" component="span" sx={{ minWidth: 0, whiteSpace: 'nowrap' }}>
        {label}
      </Typography>
    </Stack>
  );
}

function PairStatusChips({ pair }) {
  const theme = useTheme();
  const issues = getPairStatusIssues(pair);

  if (issues.length === 0) {
    return (
      <Chip
        label="OK"
        size="small"
        variant="outlined"
        sx={rosterOutlinedSemanticChipSx(theme, 'success')}
      />
    );
  }

  return (
    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
      {issues.map((issue) => (
        <Chip
          key={issue.id}
          label={issue.label}
          size="small"
          variant="outlined"
          sx={{
            ...rosterOutlinedSemanticChipSx(theme, issue.severity === 'error' ? 'error' : 'warning'),
            fontSize: '0.75rem',
            height: 'auto',
            py: 0.25,
          }}
        />
      ))}
    </Stack>
  );
}

/**
 * Render status cell (only on veteran row)
 * Shows issue chips or OK when no issues exist
 */
export function renderStatusCell(pair) {
  return <PairStatusChips pair={pair} />;
}

/**
 * Render veteran flight group (read-only; guardians show em dash)
 */
export function renderGroupCell(person, personType) {
  if (!person) return null;

  if (personType !== 'Veteran') {
    return <Typography variant="body2">—</Typography>;
  }

  const group = getVeteranGroup(person);
  return (
    <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
      {group || '—'}
    </Typography>
  );
}

/**
 * Render guardian medical experience (Ops column); veterans show em dash.
 */
export function renderMedExprncCell(person, personType) {
  if (!person) return null;

  if (personType !== 'Guardian') {
    return <Typography variant="body2">—</Typography>;
  }

  const medExprnc = normalizeMedExprnc(person.med_exprnc);
  return <RosterWrappingText value={medExprnc} />;
}

/**
 * Combined Ops column: veteran flight group or guardian med experience (#260).
 */
export function renderFltGrpMedExpCell(person, personType) {
  if (!person) return null;

  if (personType === 'Veteran') {
    return renderGroupCell(person, personType);
  }

  return renderMedExprncCell(person, personType);
}

/**
 * Render guardian crew position; veterans and non-crew guardians show an em dash.
 */
export function renderCrewCell(person, personType) {
  if (!person) return null;

  if (personType !== 'Guardian') {
    return <Typography variant="body2">—</Typography>;
  }

  const position = person.crew?.crew_position;
  if (typeof position !== 'string') {
    return <Typography variant="body2">—</Typography>;
  }

  const trimmed = position.trim();
  return <RosterWrappingText value={trimmed} />;
}

/**
 * Veteran med_limits is built as "[" + level + "/" + alt_level + "] " + limitations.
 * Return the bracket when at least one side has a level; otherwise "".
 * @param {string|undefined|null} medLimits
 * @returns {string}
 */
function veteranMedLevelBracket(medLimits) {
  if (typeof medLimits !== 'string') return '';

  const match = medLimits.trim().match(/^\[([^\]]*)\]/);
  if (!match) return '';

  const inner = match[1];
  const slashIndex = inner.indexOf('/');
  if (slashIndex === -1) return '';

  const level = inner.slice(0, slashIndex).trim();
  const alt = inner.slice(slashIndex + 1).trim();
  if (!level && !alt) return '';

  return `[${level}/${alt}]`;
}

/**
 * Ops Med Lvl column (#264). Veterans show the bracketed level from med_limits.
 * Guardians show medical_level (A–D). Empty values show an em dash.
 */
export function renderMedLvlCell(person, personType) {
  if (!person) return null;

  if (personType === 'Veteran') {
    const level = veteranMedLevelBracket(person.med_limits);
    return <Typography variant="body2">{level || '—'}</Typography>;
  }

  if (personType === 'Guardian') {
    const letter = typeof person.medical_level === 'string' ? person.medical_level.trim() : '';
    return <Typography variant="body2">{letter || '—'}</Typography>;
  }

  return <Typography variant="body2">—</Typography>;
}

/**
 * Render assigned-to cell (editable for veteran, display with sync for guardian)
 */
export function renderAssignedToCell(person, pair, personType, handlers, localAssignedTo, hasCallMismatch) {
  if (!person) return null;

  if (personType === 'Veteran') {
    const { EditableField, handleAssignedToCallChange, readOnly } = handlers;
    return (
      <EditableField
        value={getAssignedTo(person)}
        onBlur={handleAssignedToCallChange}
        placeholder="Unassigned"
        maxWidth={150}
        disabled={readOnly}
      />
    );
  }

  const displayAssignedTo = String(localAssignedTo !== null ? localAssignedTo : getAssignedTo(person)).trim();
  const { handleSyncCallAssignment } = handlers;

  if (!displayAssignedTo) {
    return (
      <Typography variant="body2" color="text.secondary">
        Unassigned
      </Typography>
    );
  }

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Chip
        label={displayAssignedTo}
        size="small"
        variant="outlined"
        sx={(theme) => ({
          fontWeight: 500,
          backgroundColor: hasCallMismatch
            ? alpha(theme.palette.warning.main, theme.palette.mode === 'dark' ? 0.18 : 0.1)
            : 'transparent',
        })}
      />
      {hasCallMismatch && (
        <Button
          size="small"
          variant="outlined"
          onClick={handleSyncCallAssignment}
          sx={(theme) => ({
            fontSize: '0.75rem',
            padding: '4px 8px',
            minHeight: { xs: controls.minTouchTarget, md: 'auto' },
            minWidth: { xs: controls.minTouchTarget, md: 'unset' },
            ...rosterOutlinedPrimarySx(theme),
          })}
        >
          Sync
        </Button>
      )}
    </Stack>
  );
}

/**
 * Render confirmed cell (boolean indicator)
 */
export function renderConfirmedCell(person) {
  if (!person) return null;

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
      {person.confirmed ? (
        <CheckCircleIcon size={20} weight="fill" color="green" />
      ) : (
        <XCircleIcon size={20} weight="regular" color="#999" />
      )}
    </Box>
  );
}

/**
 * Render phone cell (mobile phone number)
 */
export function renderPhoneCell(person) {
  if (!person) return null;
  const display =
    person.phone_mbl != null && person.phone_mbl !== '' ? formatLegacyPhoneDisplay(person.phone_mbl) : '—';
  return <Typography variant="body2">{display}</Typography>;
}

/**
 * Render FM # cell (family member number)
 */
export function renderFmNumberCell(person) {
  if (!person) return null;
  return <Typography variant="body2">{person.fm_number || '—'}</Typography>;
}

/**
 * Render med notes / experience cell (vet: medical_review, grd: med_exprnc)
 */
export function renderMedicalLevelCell(person, personType) {
  if (!person) return null;

  if (personType === 'Veteran') {
    return <Typography variant="body2">{person.medical_review || '—'}</Typography>;
  }

  return <Typography variant="body2">{person.med_exprnc || '—'}</Typography>;
}

/**
 * Render medical form complete cell (boolean indicator)
 */
export function renderMedicalFormCell(person) {
  if (!person) return null;

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
      {person.medical_form ? (
        <CheckCircleIcon size={20} weight="fill" color="green" />
      ) : (
        <XCircleIcon size={20} weight="regular" color="#999" />
      )}
    </Box>
  );
}

/**
 * Render limitations / no-fly cell (vet: limitations, both: nofly indicator)
 */
export function renderLimitationsCell(person, personType) {
  if (!person) return null;

  return (
    <Stack spacing={0.5}>
      {personType === 'Veteran' && person.med_limits && (
        <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
          {person.med_limits}
        </Typography>
      )}
      {person.nofly && <Chip label="No Fly" size="small" color="error" variant="outlined" />}
    </Stack>
  );
}

/**
 * Editable apparel shirt size (flight detail `apparel_shirt_size` only).
 */
export function renderShirtSizeCell(person, personType, handlers) {
  if (!person) return null;

  const { ApparelShirtSizeSelect, handleApparelShirtSizeChange, readOnly } = handlers;
  return (
    <ApparelShirtSizeSelect
      value={person.apparel_shirt_size}
      onChange={handleApparelShirtSizeChange}
      personId={person.id}
      personType={personType}
      disabled={readOnly}
    />
  );
}

/**
 * Editable apparel jacket size (flight detail `apparel_jacket_size` only).
 */
export function renderJacketSizeCell(person, personType, handlers) {
  if (!person) return null;

  const { ApparelJacketSizeSelect, handleApparelJacketSizeChange, readOnly } = handlers;
  return (
    <ApparelJacketSizeSelect
      value={person.apparel_jacket_size}
      onChange={handleApparelJacketSizeChange}
      personId={person.id}
      personType={personType}
      disabled={readOnly}
    />
  );
}

function RolePlaceholder() {
  return <Typography variant="body2">—</Typography>;
}

/**
 * Read-only date of birth for veteran and guardian.
 */
export function renderBirthDateCell(person) {
  if (!person) return null;
  return <Typography variant="body2">{formatRosterBirthDate(person.birth_date)}</Typography>;
}

/**
 * Editable middle name for veteran and guardian.
 */
export function renderMiddleNameCell(person, personType, handlers) {
  if (!person) return null;

  const { EditableField, handleMiddleNameChange, readOnly } = handlers;
  return (
    <EditableField
      value={person.name_middle || ''}
      onBlur={(newValue) => handleMiddleNameChange(newValue, person.id, personType)}
      placeholder="Middle"
      maxWidth={140}
      disabled={readOnly}
      inputProps={{ 'aria-label': 'Middle name' }}
    />
  );
}

/**
 * Editable mobile phone for veteran and guardian.
 */
export function renderMobilePhoneCell(person, personType, handlers) {
  if (!person) return null;

  const { handleMobilePhoneChange, readOnly } = handlers;
  return (
    <RosterMobilePhoneField
      value={person.phone_mbl || ''}
      onBlur={(newValue) => handleMobilePhoneChange(newValue, person.id, personType)}
      placeholder="Mobile"
      maxWidth={170}
      disabled={readOnly}
      inputProps={{ 'aria-label': 'Mobile phone' }}
    />
  );
}

/**
 * Guardian training type plus an editable training-complete checkbox.
 * Veterans show a read-only mail-call-received checkbox.
 */
export function renderTrainingCell(person, personType, handlers) {
  if (!person) return null;
  if (personType === 'Veteran') {
    const { EditableCheckbox, handleMailCallReceivedChange, readOnly } = handlers;
    return (
      <EditableCheckbox
        checked={Boolean(person.mail_call_received)}
        onChange={(next) => handleMailCallReceivedChange(next, person.id)}
        ariaLabel="Mail call received"
        disabled={readOnly}
      />
    );
  }
  if (personType !== 'Guardian') return <RolePlaceholder />;

  const { EditableCheckbox, handleTrainingCompleteChange, readOnly } = handlers;
  const typeLabel = (person.training || '').trim();

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Typography variant="body2">{typeLabel || '—'}</Typography>
      <EditableCheckbox
        checked={Boolean(person.training_complete)}
        onChange={(next) => handleTrainingCompleteChange(next, person.id)}
        ariaLabel="Training complete"
        disabled={readOnly}
      />
    </Stack>
  );
}

/**
 * Multiline training notes for guardians.
 * Veterans show a read-only mail-call-adoption checkbox.
 */
export function renderTrainingNotesCell(person, personType, handlers) {
  if (!person) return null;
  if (personType === 'Veteran') {
    const { EditableCheckbox, handleMailCallAdoptChange, readOnly } = handlers;
    return (
      <EditableCheckbox
        checked={Boolean(person.mail_call_adopt)}
        onChange={(next) => handleMailCallAdoptChange(next, person.id)}
        ariaLabel="Mail call adoption"
        disabled={readOnly}
      />
    );
  }
  if (personType !== 'Guardian') return <RolePlaceholder />;

  const { EditableField, handleTrainingNotesChange, readOnly } = handlers;
  return (
    <EditableField
      value={person.flight_training_notes || ''}
      onBlur={(newValue) => handleTrainingNotesChange(newValue, person.id)}
      placeholder="Training notes"
      multiline
      minRows={2}
      maxRows={4}
      maxWidth={280}
      minWidth={180}
      disabled={readOnly}
      inputProps={{ 'aria-label': 'Training notes' }}
    />
  );
}

/**
 * Editable waiver checkbox for guardians. Veterans show an em dash.
 */
export function renderWaiverCell(person, personType, handlers) {
  if (!person) return null;
  if (personType !== 'Guardian') return <RolePlaceholder />;

  const { EditableCheckbox, handleWaiverChange, readOnly } = handlers;
  return (
    <EditableCheckbox
      checked={Boolean(person.flight_waiver)}
      onChange={(next) => handleWaiverChange(next, person.id)}
      ariaLabel="Waiver"
      disabled={readOnly}
    />
  );
}

/**
 * Editable see-doc checkbox for guardians. Veterans show an em dash.
 */
export function renderSeeDocCell(person, personType, handlers) {
  if (!person) return null;
  if (personType !== 'Guardian') return <RolePlaceholder />;

  const { EditableCheckbox, handleTrainingSeeDocChange, readOnly } = handlers;
  return (
    <EditableCheckbox
      checked={Boolean(person.flight_training_see_doc)}
      onChange={(next) => handleTrainingSeeDocChange(next, person.id)}
      ariaLabel="See medical"
      disabled={readOnly}
    />
  );
}

/**
 * Multiline apparel notes for veterans and guardians.
 */
export function renderNotesCell(person, personType, handlers) {
  if (!person) return null;

  const { EditableField, handleApparelNotesChange, readOnly } = handlers;
  return (
    <EditableField
      value={person.apparel_notes || ''}
      onBlur={(newValue) => handleApparelNotesChange(newValue, person.id, personType)}
      placeholder="Apparel notes"
      multiline
      minRows={2}
      maxRows={4}
      maxWidth={280}
      minWidth={180}
      disabled={readOnly}
      inputProps={{ 'aria-label': 'Apparel notes' }}
    />
  );
}

/**
 * Mail call received checkbox for veterans. Guardians show an em dash.
 */
export function renderMailCallReceivedCell(person, personType, handlers) {
  if (!person) return null;
  if (personType !== 'Veteran') return <RolePlaceholder />;

  const { EditableCheckbox, handleMailCallReceivedChange, readOnly } = handlers;
  return (
    <EditableCheckbox
      variant="toggle"
      label="Received"
      checked={Boolean(person.mail_call_received)}
      onChange={(next) => handleMailCallReceivedChange(next, person.id)}
      ariaLabel="Mail call received"
      disabled={readOnly}
    />
  );
}

/**
 * Mail call adoption checkbox for veterans. Guardians show an em dash.
 */
export function renderMailCallAdoptCell(person, personType, handlers) {
  if (!person) return null;
  if (personType !== 'Veteran') return <RolePlaceholder />;

  const { EditableCheckbox, handleMailCallAdoptChange, readOnly } = handlers;
  return (
    <EditableCheckbox
      variant="toggle"
      label="Adopted"
      checked={Boolean(person.mail_call_adopt)}
      onChange={(next) => handleMailCallAdoptChange(next, person.id)}
      ariaLabel="Mail call adopt"
      disabled={readOnly}
    />
  );
}

/**
 * Multiline mail call notes for veterans. Guardians show an em dash.
 */
export function renderMailCallNotesCell(person, personType, handlers) {
  if (!person) return null;
  if (personType !== 'Veteran') return <RolePlaceholder />;

  const { EditableField, handleMailCallNotesChange, readOnly } = handlers;
  return (
    <EditableField
      value={person.mail_call_notes || ''}
      onBlur={(newValue) => handleMailCallNotesChange(newValue, person.id)}
      placeholder="Mail call notes"
      multiline
      minRows={2}
      maxRows={4}
      maxWidth={280}
      minWidth={180}
      disabled={readOnly}
      inputProps={{ 'aria-label': 'Mail call notes' }}
    />
  );
}

function overlayOptimisticPerson(person, personType, columnId, ctx) {
  if (!person || !ctx) {
    return person;
  }
  const key = rosterCellKey(person.id, personType, columnId);
  if (!(key in (ctx.optimistic ?? {}))) {
    return person;
  }
  const next = ctx.optimistic[key];
  switch (columnId) {
    case 'seat':
      return { ...person, seat: next };
    case 'bus':
      return { ...person, bus: next };
    case 'assigned_to':
      return { ...person, assigned_to: next, call: { ...(person.call || {}), assigned_to: next } };
    case 'shirt_size':
      return { ...person, apparel_shirt_size: next };
    case 'jacket_size':
      return { ...person, apparel_jacket_size: next };
    case 'notes':
      return { ...person, apparel_notes: next };
    case 'name_middle':
      return { ...person, name_middle: next };
    case 'phone_mbl':
      return { ...person, phone_mbl: next };
    case 'training_notes':
      return { ...person, flight_training_notes: next };
    case 'mail_call_notes':
      return { ...person, mail_call_notes: next };
    default:
      return person;
  }
}

function BusReadPill({ bus }) {
  const theme = useTheme();
  const isNone = bus === 'None' || !bus;
  const pill = busAssignmentColors(theme, isNone);
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{
        alignItems: 'center',
        display: 'inline-flex',
        maxWidth: '100%',
        minWidth: 0,
        px: 0.75,
        py: 0.25,
        borderRadius: '16px',
        backgroundColor: pill.fill,
        color: pill.text,
        border: `1px solid ${pill.border}`,
      }}
    >
      {isNone ? <XIcon size={14} weight="bold" /> : <BusIcon size={14} weight="fill" />}
      <Typography variant="body2" component="span" sx={{ minWidth: 0, whiteSpace: 'nowrap', color: 'inherit' }}>
        {isNone ? 'None' : formatBusDisplay(bus)}
      </Typography>
    </Stack>
  );
}

function rawClickToEditValue(columnId, person) {
  switch (columnId) {
    case 'seat':
      return person?.seat || '';
    case 'bus':
      return person?.bus || 'None';
    case 'assigned_to':
      return getAssignedTo(person) || '';
    case 'shirt_size':
      return normalizeApparelSizeValue(person?.apparel_shirt_size);
    case 'jacket_size':
      return normalizeApparelSizeValue(person?.apparel_jacket_size);
    case 'notes':
      return person?.apparel_notes || '';
    case 'name_middle':
      return person?.name_middle || '';
    case 'phone_mbl':
      return person?.phone_mbl || '';
    case 'training_notes':
      return person?.flight_training_notes || '';
    case 'mail_call_notes':
      return person?.mail_call_notes || '';
    default:
      return '';
  }
}

export function clickToEditSpec(columnId, person, personType) {
  if (!person) {
    return null;
  }
  const personName = rosterPersonName(person);
  switch (columnId) {
    case 'seat':
      return {
        kind: 'text',
        fieldLabel: 'Seat',
        personName,
        displayValue: person.seat || '',
        placeholder: '—',
        selectOnFocus: true,
      };
    case 'bus':
      if (personType !== 'Veteran') {
        return null;
      }
      return {
        kind: 'select',
        fieldLabel: 'Bus',
        personName,
        displayValue: !person.bus || person.bus === 'None' ? 'None' : formatBusDisplay(person.bus),
        displayNode: <BusReadPill bus={person.bus} />,
        placeholder: 'None',
      };
    case 'assigned_to':
      if (personType !== 'Veteran') {
        return null;
      }
      return {
        kind: 'text',
        fieldLabel: 'Assigned to',
        personName,
        displayValue: getAssignedTo(person) || '',
        placeholder: 'Unassigned',
      };
    case 'shirt_size':
      return {
        kind: 'select',
        fieldLabel: 'Shirt size',
        personName,
        displayValue: normalizeApparelSizeValue(person.apparel_shirt_size),
        placeholder: 'None',
      };
    case 'jacket_size':
      return {
        kind: 'select',
        fieldLabel: 'Jacket size',
        personName,
        displayValue: normalizeApparelSizeValue(person.apparel_jacket_size),
        placeholder: 'None',
      };
    case 'notes':
      return {
        kind: 'multiline',
        fieldLabel: 'Apparel notes',
        personName,
        displayValue: person.apparel_notes || '',
        placeholder: 'Add…',
      };
    case 'name_middle':
      return {
        kind: 'text',
        fieldLabel: 'Middle name',
        personName,
        displayValue: person.name_middle || '',
        placeholder: '—',
      };
    case 'phone_mbl':
      return {
        kind: 'text',
        fieldLabel: 'Mobile phone',
        personName,
        displayValue: person.phone_mbl ? formatLegacyPhoneDisplay(person.phone_mbl) : '',
        placeholder: '—',
      };
    case 'training_notes':
      if (personType !== 'Guardian') {
        return null;
      }
      return {
        kind: 'multiline',
        fieldLabel: 'Training notes',
        personName,
        displayValue: person.flight_training_notes || '',
        placeholder: 'Add…',
      };
    case 'mail_call_notes':
      if (personType !== 'Veteran') {
        return null;
      }
      return {
        kind: 'multiline',
        fieldLabel: 'Mail call notes',
        personName,
        displayValue: person.mail_call_notes || '',
        placeholder: 'Add…',
      };
    default:
      return null;
  }
}

function wrapClickToEditCell(columnId, person, displayPerson, personType, handlers, editor) {
  if (!handlers?.clickToEdit || !editor) {
    return editor;
  }
  const spec = clickToEditSpec(columnId, displayPerson, personType);
  if (!spec) {
    return editor;
  }
  const ctx = handlers.clickToEditContext;
  const cellKey = rosterCellKey(person.id, personType, columnId);
  const readOnly = Boolean(handlers.readOnly || ctx?.readOnly);
  const editorProps = clickToEditEditorProps(ctx, cellKey);
  const editorNode =
    ctx && !readOnly && React.isValidElement(editor)
      ? React.cloneElement(editor, {
          ...editorProps,
          onOptimisticSave: (displayValue, baseline) => {
            ctx.setOptimisticValue(
              cellKey,
              displayValue,
              baseline ?? rawClickToEditValue(columnId, person)
            );
            ctx.setPendingSave(cellKey, true);
          },
          selectOnFocus: Boolean(spec.selectOnFocus),
          cursorAtEnd: spec.kind === 'multiline',
        })
      : editor;

  return (
    <RosterClickToEditCell
      cellKey={cellKey}
      kind={spec.kind}
      fieldLabel={spec.fieldLabel}
      personName={spec.personName}
      displayValue={spec.displayValue}
      displayNode={spec.displayNode}
      placeholder={spec.placeholder}
    >
      {editorNode}
    </RosterClickToEditCell>
  );
}

/**
 * Main cell renderer that routes to specific renderers based on column ID
 */
export function renderActivityCell(columnId, person, pair, personType, handlers, localAssignedTo, hasCallMismatch) {
  const ctx = handlers?.clickToEditContext;
  const displayPerson = overlayOptimisticPerson(person, personType, columnId, ctx);
  const editor = renderActivityCellEditor(
    columnId,
    displayPerson,
    pair,
    personType,
    handlers,
    localAssignedTo,
    hasCallMismatch
  );
  return wrapClickToEditCell(columnId, person, displayPerson, personType, handlers, editor);
}

function renderActivityCellEditor(columnId, person, pair, personType, handlers, localAssignedTo, hasCallMismatch) {
  switch (columnId) {
    case 'seat':
      return renderSeatCell(person, personType, handlers);
    case 'bus':
      return renderBusCell(person, personType, handlers);
    case 'status':
      return personType === 'Veteran' ? renderStatusCell(pair) : null;
    case 'readiness':
      return personType === 'Veteran' ? <ReadinessChipsCell pair={pair} /> : null;
    case 'group':
      return renderGroupCell(person, personType);
    case 'flt_grp_med_exp':
      return renderFltGrpMedExpCell(person, personType);
    case 'crew':
      return renderCrewCell(person, personType);
    case 'med_lvl':
      return renderMedLvlCell(person, personType);
    case 'med_exprnc':
      return renderMedExprncCell(person, personType);
    case 'assigned_to':
      return renderAssignedToCell(person, pair, personType, handlers, localAssignedTo, hasCallMismatch);
    case 'confirmed':
      return renderConfirmedCell(person);
    case 'phone':
      return renderPhoneCell(person);
    case 'fm_number':
      return renderFmNumberCell(person);
    case 'medical_level':
      return renderMedicalLevelCell(person, personType);
    case 'medical_form':
      return renderMedicalFormCell(person);
    case 'limitations':
      return renderLimitationsCell(person, personType);
    case 'shirt_size':
      return renderShirtSizeCell(person, personType, handlers);
    case 'jacket_size':
      return renderJacketSizeCell(person, personType, handlers);
    case 'notes':
      return renderNotesCell(person, personType, handlers);
    case 'name_middle':
      return renderMiddleNameCell(person, personType, handlers);
    case 'phone_mbl':
      return renderMobilePhoneCell(person, personType, handlers);
    case 'birth_date':
      return renderBirthDateCell(person);
    case 'training':
      return renderTrainingCell(person, personType, handlers);
    case 'training_notes':
      return renderTrainingNotesCell(person, personType, handlers);
    case 'flight_waiver':
      return renderWaiverCell(person, personType, handlers);
    case 'flight_training_see_doc':
      return renderSeeDocCell(person, personType, handlers);
    case 'mail_call_received':
      return renderMailCallReceivedCell(person, personType, handlers);
    case 'mail_call_adopt':
      return renderMailCallAdoptCell(person, personType, handlers);
    case 'mail_call_notes':
      return renderMailCallNotesCell(person, personType, handlers);
    default:
      return null;
  }
}

/** Desktop roster cell that reads click-to-edit state from context. */
export function RosterActivityCell({
  columnId,
  person,
  pair,
  personType,
  handlers,
  localAssignedTo,
  hasCallMismatch,
}) {
  const clickToEditContext = useRosterClickToEdit();
  const cellKey = person ? rosterCellKey(person.id, personType, columnId) : null;
  const cellState = useRosterClickToEditCell(cellKey);
  React.useEffect(() => {
    if (!clickToEditContext || !person || !cellKey) {
      return;
    }
    clickToEditContext.reconcileOptimisticValue?.(cellKey, rawClickToEditValue(columnId, person));
  }, [clickToEditContext, columnId, person, personType, cellKey, cellState.pending, cellState.hasOptimistic]);
  const mergedClickToEditContext = clickToEditContext
    ? {
        ...clickToEditContext,
        activeCellKey: cellState.isActive ? cellKey : null,
        activation: cellState.activation ?? clickToEditContext.getActivation?.() ?? null,
        optimistic: cellState.hasOptimistic ? { [cellKey]: cellState.optimistic } : {},
        pendingSaves: cellState.pending ? { [cellKey]: true } : {},
      }
    : null;
  return renderActivityCell(
    columnId,
    person,
    pair,
    personType,
    {
      ...handlers,
      clickToEdit: Boolean(clickToEditContext),
      clickToEditContext: mergedClickToEditContext,
    },
    localAssignedTo,
    hasCallMismatch
  );
}

/** Document order of editable roster cells for Tab traversal across virtualization. */
export function buildRosterTraversalCellKeys(
  pairs,
  { activityPreset = ACTIVITY_PRESETS.OPS, guardiansFocus = false, veteransFocus = false, readOnly = false } = {}
) {
  if (readOnly || !pairs?.length) {
    return [];
  }
  const columns = getColumnConfig(activityPreset, guardiansFocus, {});
  const keys = [];
  pairs.forEach((pair) => {
    const veteran = pair.people?.find((person) => person.type === 'Veteran');
    const guardian = pair.people?.find((person) => person.type === 'Guardian');
    const showVeteranRow = !guardiansFocus || (Boolean(veteran) && !guardian);
    const showGuardianRow = Boolean(guardian) && !(veteransFocus && veteran);
    if (showVeteranRow && veteran) {
      columns.forEach((column) => {
        if (clickToEditSpec(column.id, veteran, 'Veteran')) {
          keys.push(rosterCellKey(veteran.id, 'Veteran', column.id));
        }
      });
    }
    if (showGuardianRow && guardian) {
      columns.forEach((column) => {
        if (clickToEditSpec(column.id, guardian, 'Guardian')) {
          keys.push(rosterCellKey(guardian.id, 'Guardian', column.id));
        }
      });
    }
  });
  return keys;
}

export function rosterCellKeyOpensSelect(cellKey) {
  const columnId = cellKey?.split(':')[2];
  return columnId === 'bus' || columnId === 'shirt_size' || columnId === 'jacket_size';
}
