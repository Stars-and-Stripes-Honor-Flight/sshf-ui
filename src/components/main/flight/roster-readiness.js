import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Check as CheckIcon } from '@phosphor-icons/react/dist/ssr/Check';

import { getPairStatusIssues, veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';

const READY_FILL = '#e8f5e9';
const READY_TEXT = '#2e7d32';
const AMBER_DOT = '#ed6c02';
const RED_DOT = '#d32f2f';
const CHIP_BORDER = '1px solid rgba(0,0,0,0.12)';

/**
 * @param {import('@/components/main/flight/roster-helpers').Pair} pair
 * @returns {string[]}
 */
export function getRosterReadinessLabels(pair) {
  const labels = [];
  const usedIds = new Set();

  if (veteranHasNoGuardian(pair)) {
    labels.push('Needs guardian');
    usedIds.add('noGuardian');
  }
  if (pair.busMismatch) {
    labels.push('Bus mismatch');
    usedIds.add('busMismatch');
  }

  const allIssues = getPairStatusIssues(pair);
  const mailIssue = allIssues.find((issue) => issue.id === 'veteranMissingMail');
  if (mailIssue) {
    labels.push(mailIssue.label);
    usedIds.add(mailIssue.id);
  }

  for (const issue of allIssues) {
    if (usedIds.has(issue.id)) {
      continue;
    }
    labels.push(issue.label);
    usedIds.add(issue.id);
  }

  if (labels.length === 0) {
    return ['Ready'];
  }

  return labels;
}

/**
 * @param {import('@/components/main/flight/roster-helpers').Pair} pair
 * @returns {{ primary: string, extraCount: number }}
 */
export function getRosterReadiness(pair) {
  const labels = getRosterReadinessLabels(pair);
  if (labels.length === 1 && labels[0] === 'Ready') {
    return { primary: 'Ready', extraCount: 0 };
  }
  return {
    primary: labels[0],
    extraCount: Math.max(0, labels.length - 1),
  };
}

/** @param {string} label */
export function readinessChipTone(label) {
  if (label === 'Ready') {
    return 'ready';
  }
  if (label === 'Needs guardian') {
    return 'red';
  }
  return 'amber';
}

/**
 * @param {import('@/components/main/flight/roster-helpers').Pair} pair
 * @returns {'ready' | 'red' | 'amber'}
 */
export function getPairReadinessAccent(pair) {
  const labels = getRosterReadinessLabels(pair);
  if (labels.length === 1 && labels[0] === 'Ready') {
    return 'ready';
  }
  if (labels[0] === 'Needs guardian') {
    return 'red';
  }
  return 'amber';
}

function ReadinessChip({ label, ellipsis = false }) {
  const tone = readinessChipTone(label);
  if (tone === 'ready') {
    return (
      <Box
        component="span"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          flex: 'none',
          px: 1,
          py: 0.25,
          borderRadius: '999px',
          bgcolor: READY_FILL,
          color: READY_TEXT,
          fontWeight: 500,
          fontSize: '0.8125rem',
          lineHeight: 1.4,
          whiteSpace: 'nowrap',
          minWidth: ellipsis ? 0 : undefined,
          maxWidth: ellipsis ? '100%' : undefined,
          overflow: ellipsis ? 'hidden' : undefined,
          textOverflow: ellipsis ? 'ellipsis' : undefined,
        }}
      >
        <CheckIcon size={14} weight="bold" aria-hidden />
        <span>{label}</span>
      </Box>
    );
  }

  const dotColor = tone === 'red' ? RED_DOT : AMBER_DOT;
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        flex: 'none',
        px: 1,
        py: 0.25,
        borderRadius: '999px',
        border: CHIP_BORDER,
        bgcolor: 'background.paper',
        fontWeight: 700,
        fontSize: '0.8125rem',
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        minWidth: ellipsis ? 0 : undefined,
        maxWidth: ellipsis ? '100%' : undefined,
        overflow: ellipsis ? 'hidden' : undefined,
        textOverflow: ellipsis ? 'ellipsis' : undefined,
      }}
    >
      <Box
        component="span"
        aria-hidden
        sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          bgcolor: dotColor,
          flexShrink: 0,
        }}
      />
      <span>{label}</span>
    </Box>
  );
}

function OverflowBadge({ hiddenLabels }) {
  const n = hiddenLabels.length;
  if (n === 0) {
    return null;
  }
  const ariaLabel = `${n} more: ${hiddenLabels.join(', ')}`;
  const tooltip = (
    <Stack component="span" spacing={0.25}>
      {hiddenLabels.map((label) => (
        <span key={label}>{label}</span>
      ))}
    </Stack>
  );

  return (
    <Tooltip title={tooltip} placement="top" arrow>
      <Box
        component="span"
        tabIndex={0}
        role="status"
        aria-label={ariaLabel}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          flex: 'none',
          px: 1,
          py: 0.25,
          borderRadius: '999px',
          border: CHIP_BORDER,
          bgcolor: 'background.paper',
          fontWeight: 600,
          fontSize: '0.8125rem',
          lineHeight: 1.4,
          cursor: 'default',
        }}
      >
        {`+${n}`}
      </Box>
    </Tooltip>
  );
}

/**
 * Desktop Readiness cell: show all chips when they fit; collapse trailing into +N.
 */
export function ReadinessChipsCell({ pair }) {
  const labels = getRosterReadinessLabels(pair);
  const containerRef = React.useRef(null);
  const chipRefs = React.useRef([]);
  const [visibleCount, setVisibleCount] = React.useState(labels.length);

  const recompute = React.useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const available = container.clientWidth;
    if (available <= 0) {
      return;
    }
    const chipWidths = labels.map((_label, index) => chipRefs.current[index]?.offsetWidth ?? 0);
    const gap = 6;
    const badgeReserve = 40 + gap;
    let used = 0;
    let count = 0;
    for (let i = 0; i < chipWidths.length; i += 1) {
      const next = chipWidths[i] + (count > 0 ? gap : 0);
      const remaining = chipWidths.length - (i + 1);
      const reserveBadge = remaining > 0 ? badgeReserve : 0;
      if (used + next + reserveBadge <= available || count === 0) {
        used += next;
        count += 1;
      } else {
        break;
      }
    }
    setVisibleCount(Math.max(1, Math.min(count, labels.length)));
  }, [labels]);

  React.useLayoutEffect(() => {
    setVisibleCount(labels.length);
  }, [labels.join('|')]);

  React.useLayoutEffect(() => {
    recompute();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(() => recompute());
    observer.observe(container);
    return () => observer.disconnect();
  }, [labels.join('|'), recompute]);

  const hidden = labels.slice(visibleCount);
  const ellipsisFirst = visibleCount === 1 && hidden.length > 0;

  return (
    <Stack
      ref={containerRef}
      direction="row"
      sx={{
        flexWrap: 'nowrap',
        gap: '6px',
        alignItems: 'center',
        minWidth: 0,
        width: '100%',
      }}
    >
      {labels.map((label, index) => (
        <Box
          key={label}
          ref={(element) => {
            chipRefs.current[index] = element;
          }}
          sx={{
            display: index < visibleCount ? 'inline-flex' : 'none',
            minWidth: index === 0 && ellipsisFirst ? 0 : undefined,
            maxWidth: index === 0 && ellipsisFirst ? '100%' : undefined,
            flex: index === 0 && ellipsisFirst ? '1 1 auto' : 'none',
          }}
        >
          <ReadinessChip label={label} ellipsis={index === 0 && ellipsisFirst} />
        </Box>
      ))}
      <OverflowBadge hiddenLabels={hidden} />
    </Stack>
  );
}

/**
 * Mobile cards: primary chip plus +N for the rest.
 */
export function ReadinessChipsCollapsed({ pair }) {
  const { primary, extraCount } = getRosterReadiness(pair);
  const labels = getRosterReadinessLabels(pair);
  const hidden = extraCount > 0 ? labels.slice(1) : [];

  return (
    <Stack direction="row" sx={{ flexWrap: 'nowrap', gap: '6px', alignItems: 'center', minWidth: 0 }}>
      <ReadinessChip label={primary} />
      <OverflowBadge hiddenLabels={hidden} />
    </Stack>
  );
}

/**
 * @deprecated Prefer ReadinessChipsCollapsed; kept for simple text assertions in legacy paths.
 */
export function ReadinessLabel({ pair }) {
  return <ReadinessChipsCollapsed pair={pair} />;
}