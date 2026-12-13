'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { LinkBreak } from '@phosphor-icons/react/dist/ssr/LinkBreak';

import {
  PairingNotPairedIndicator,
  PairingPartnerIndicator,
} from '@/components/main/shared/pairing-status-visual';
import { PersonRoleMark } from '@/components/main/shared/person-role-mark';
import { SearchFlightChip } from '@/components/main/search/search-columns';
import {
  activityChangeFallbackLabel,
  formatActivityChangeDisplayValue,
  isActivityChangeEmpty,
  parseActivityFieldChange,
  parseActivityPairingChange,
  splitActivityChangeAttribution,
} from '@/lib/activity-change';

function ChangeValuePill({ value, variant }) {
  const text = formatActivityChangeDisplayValue(value);
  if (!text) {
    return (
      <Box
        component="span"
        sx={{
          display: 'inline-block',
          px: 1,
          py: 0.25,
          borderRadius: 1,
          bgcolor: 'action.hover',
          fontStyle: 'italic',
          color: 'text.secondary',
          fontSize: '0.8125rem',
          maxWidth: '100%',
          overflowWrap: 'anywhere',
        }}
      >
        empty
      </Box>
    );
  }

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        px: 1,
        py: 0.25,
        borderRadius: 1,
        bgcolor: variant === 'old' ? 'action.hover' : 'action.selected',
        color: variant === 'old' ? 'text.secondary' : 'text.primary',
        fontWeight: variant === 'new' ? 600 : 400,
        textDecoration: variant === 'old' ? 'line-through' : 'none',
        fontSize: '0.8125rem',
        maxWidth: '100%',
        overflowWrap: 'anywhere',
      }}
    >
      {text}
    </Box>
  );
}

function FieldValueDisplay({ field, value, variant }) {
  if (field?.toLowerCase() === 'flight') {
    const flightValue = value == null || String(value).trim() === '' ? 'None' : value;
    return <SearchFlightChip flight={flightValue} />;
  }
  return <ChangeValuePill value={value} variant={variant} />;
}

function FreeformChange({ text }) {
  const [expanded, setExpanded] = React.useState(false);
  const ref = React.useRef(null);
  const [clamped, setClamped] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || expanded) {
      return;
    }
    setClamped(el.scrollHeight > el.clientHeight + 1);
  }, [text, expanded]);

  return (
    <Stack spacing={0.5} sx={{ minWidth: 0 }}>
      <Typography
        ref={ref}
        variant="body2"
        sx={{
          minWidth: 0,
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
          ...(!expanded
            ? {
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }
            : {}),
        }}
      >
        {text}
      </Typography>
      {clamped && !expanded ? (
        <Button
          type="button"
          size="small"
          variant="text"
          onClick={() => setExpanded(true)}
          sx={{ alignSelf: 'flex-start', minHeight: 44, px: 1 }}
        >
          Show more
        </Button>
      ) : null}
    </Stack>
  );
}

function ActivityPairingChangeVisual({ pairing, subjectType }) {
  const partnerType = subjectType === 'Veteran' ? 'Guardian' : 'Veteran';
  const isUnpair = pairing.action === 'unpaired';

  if (isUnpair) {
    return (
      <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
        <LinkBreak size={18} color="var(--mui-palette-warning-main)" weight="regular" aria-hidden />
        <Typography component="span" variant="body2" sx={{ fontWeight: 600 }}>
          Unpaired from
        </Typography>
        <PersonRoleMark personType={partnerType} />
        <Typography component="span" variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
          {pairing.partnerName}
        </Typography>
      </Stack>
    );
  }

  return (
    <PairingPartnerIndicator
      subjectType={subjectType}
      partnerName={pairing.partnerName}
      actionLabel="Paired to"
    />
  );
}

function ChangeBody({ change, viewType, subjectType }) {
  const pairing = parseActivityPairingChange(change);
  if (pairing) {
    return <ActivityPairingChangeVisual pairing={pairing} subjectType={subjectType} />;
  }

  const parsed = parseActivityFieldChange(change);
  if (parsed) {
    return (
      <Stack spacing={0.75} sx={{ minWidth: 0 }}>
        <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>
          {parsed.field}
        </Typography>
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
          <FieldValueDisplay field={parsed.field} value={parsed.from} variant="old" />
          <Typography component="span" variant="body2" color="text.secondary" aria-hidden>
            →
          </Typography>
          <FieldValueDisplay field={parsed.field} value={parsed.to} variant="new" />
        </Stack>
      </Stack>
    );
  }

  if (!isActivityChangeEmpty(change)) {
    return <FreeformChange text={String(change)} />;
  }

  return (
    <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
      {activityChangeFallbackLabel(viewType)}
    </Typography>
  );
}

export function ActivityChangeDisplay({
  change,
  viewType,
  subjectType,
  showAttribution = false,
  attribution,
}) {
  const { body, byUser } = splitActivityChangeAttribution(change);
  const attributionText = attribution ?? byUser;

  return (
    <Stack spacing={0.5} sx={{ minWidth: 0 }}>
      <ChangeBody change={body} viewType={viewType} subjectType={subjectType} />
      {showAttribution && attributionText ? (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          by {attributionText}
        </Typography>
      ) : null}
    </Stack>
  );
}