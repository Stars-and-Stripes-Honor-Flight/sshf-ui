import * as React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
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
const chipWidthCache = new Map();

/** @internal test helper */
export function resetReadinessChipMeasureCache() {
  chipWidthCache.clear();
}

function measureChipLabelWidth(label) {
  if (chipWidthCache.has(label)) {
    return chipWidthCache.get(label);
  }
  if (typeof document === 'undefined') {
    return 96;
  }
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(host);
  const root = createRoot(host);
  flushSync(() => {
    root.render(<ReadinessChip label={label} />);
  });
  const width = host.firstElementChild?.getBoundingClientRect().width ?? 0;
  root.unmount();
  host.remove();
  chipWidthCache.set(label, width);
  return width;
}

function measureOverflowBadgeWidth(hiddenCount = 9) {
  const key = `+${hiddenCount}`;
  if (chipWidthCache.has(key)) {
    return chipWidthCache.get(key);
  }
  if (typeof document === 'undefined') {
    return 40;
  }
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden';
  document.body.appendChild(host);
  const root = createRoot(host);
  flushSync(() => {
    root.render(<OverflowBadge hiddenLabels={Array.from({ length: hiddenCount }, () => 'x')} />);
  });
  const width = host.firstElementChild?.getBoundingClientRect().width ?? 40;
  root.unmount();
  host.remove();
  chipWidthCache.set(key, width);
  return width;
}

/**
 * @param {number[]} chipWidths
 * @param {number} badgeWidth
 * @param {number} available
 */
export function computeReadinessVisibleChipCount(chipWidths, badgeWidth, available) {
  if (available <= 0 || chipWidths.length === 0) {
    return chipWidths.length;
  }
  const gap = 6;
  const badgeReserve = badgeWidth + gap;
  let used = 0;
  let count = 0;
  for (let i = 0; i < chipWidths.length; i += 1) {
    const chipWidth = chipWidths[i] ?? 0;
    const next = chipWidth + (count > 0 ? gap : 0);
    const remaining = chipWidths.length - (i + 1);
    const reserveBadge = remaining > 0 ? badgeReserve : 0;
    if (used + next + reserveBadge <= available || count === 0) {
      used += next;
      count += 1;
    } else {
      break;
    }
  }
  return Math.max(1, Math.min(count, chipWidths.length));
}

export function ReadinessChipsCell({ pair }) {
  const labelsKey = getRosterReadinessLabels(pair).join('|');
  const labels = React.useMemo(() => getRosterReadinessLabels(pair), [labelsKey]);
  const containerRef = React.useRef(null);
  const [visibleCount, setVisibleCount] = React.useState(() => labels.length);

  const recompute = React.useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const available = container.clientWidth;
    if (available <= 0) {
      return;
    }
    const chipWidths = labels.map((label) => measureChipLabelWidth(label));
    const badgeWidth = measureOverflowBadgeWidth(9);
    const next = computeReadinessVisibleChipCount(chipWidths, badgeWidth, available);
    setVisibleCount((prev) => (prev === next ? prev : next));
  }, [labelsKey, labels.length]);

  React.useLayoutEffect(() => {
    setVisibleCount((prev) => (prev === labels.length ? prev : labels.length));
  }, [labelsKey, labels.length]);

  React.useLayoutEffect(() => {
    recompute();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(() => recompute());
    observer.observe(container);
    return () => observer.disconnect();
  }, [labelsKey, recompute]);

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
      {labels.slice(0, visibleCount).map((label, index) => (
        <Box
          key={label}
          sx={{
            display: 'inline-flex',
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