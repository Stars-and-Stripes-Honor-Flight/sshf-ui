'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  activityChangeFallbackLabel,
  formatActivityChangeValue,
  isActivityChangeEmpty,
  parseActivityFieldChange,
} from '@/lib/activity-change';

function ChangeValuePill({ value, variant }) {
  const text = formatActivityChangeValue(value);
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

export function ActivityChangeDisplay({ change, viewType }) {
  const parsed = parseActivityFieldChange(change);

  if (parsed) {
    return (
      <Stack spacing={0.75} sx={{ minWidth: 0 }}>
        <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>
          {parsed.field}
        </Typography>
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
          <ChangeValuePill value={parsed.from} variant="old" />
          <Typography component="span" variant="body2" color="text.secondary" aria-hidden>
            →
          </Typography>
          <ChangeValuePill value={parsed.to} variant="new" />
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