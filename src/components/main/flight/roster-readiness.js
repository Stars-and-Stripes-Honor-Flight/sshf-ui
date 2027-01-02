'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { Check as CheckIcon } from '@phosphor-icons/react/dist/ssr/Check';

import { getPairStatusIssues, veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';
import { kepple } from '@/styles/theme/colors';

const AMBER_DOT = '#ed6c02';
const RED_DOT = '#d32f2f';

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

/**
 * Ready-chip text. success.dark (kepple[600], #0e9382) is 3.40:1 on the
 * light fill (#e3f6f3). kepple[700] is 4.97:1. Dark mode stays on success.light.
 */
export function readyChipTextColor(isDark) {
  return isDark ? 'success.light' : kepple[700];
}

/** @param {string} label */
export function readinessChipTone(label) {
  if (label === 'Ready') {
    return 'ready';
  }
  if (label === 'Needs guardian' || label === 'Missing Person') {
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
  if (labels.some((label) => readinessChipTone(label) === 'red')) {
    return 'red';
  }
  return 'amber';
}

function ReadinessChip({ label, ellipsis = false }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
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
          bgcolor: alpha(theme.palette.success.main, isDark ? 0.2 : 0.12),
          color: readyChipTextColor(isDark),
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
        border: 1,
        borderColor: 'divider',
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
          border: 1,
          borderColor: 'divider',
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

const MEASURE_ROW_SX = {
  position: 'absolute',
  left: 0,
  top: 0,
  visibility: 'hidden',
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  height: 0,
  overflow: 'hidden',
  width: 'max-content',
  maxWidth: 'none',
  display: 'flex',
  flexWrap: 'nowrap',
  gap: '6px',
  alignItems: 'center',
};

/** Table cell horizontal padding (MUI small) reserved from chip row width. */
export const READINESS_CHIP_ROW_PADDING_PX = 16;

/** Fallback when layout metrics are unavailable (e.g. jsdom). */
function measureNodeWidth(node, fallback) {
  const width = node?.getBoundingClientRect().width ?? 0;
  return width > 0 ? width : fallback;
}

function fallbackChipWidth(label) {
  return Math.max(56, label.length * 7 + 44);
}

/** @internal test helper (no-op; kept for test imports) */
export function resetReadinessChipMeasureCache() {
  // Measurement is in-tree; nothing to reset.
}

/**
 * @param {number[]} chipWidths
 * @param {number} badgeWidth
 * @param {number} available
 */
function sumChipWidths(chipWidths, count, gap = 6) {
  let used = 0;
  for (let i = 0; i < count; i += 1) {
    used += (chipWidths[i] ?? 0) + (i > 0 ? gap : 0);
  }
  return used;
}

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
  let visible = Math.max(1, Math.min(count, chipWidths.length));
  while (visible > 1) {
    const hidden = chipWidths.length - visible;
    const badge = hidden > 0 ? badgeReserve : 0;
    if (sumChipWidths(chipWidths, visible, gap) + badge <= available) {
      break;
    }
    visible -= 1;
  }
  return visible;
}

export function ReadinessChipsCell({ pair }) {
  const labelsKey = getRosterReadinessLabels(pair).join('|');
  const labels = React.useMemo(() => getRosterReadinessLabels(pair), [labelsKey]);
  const containerRef = React.useRef(null);
  const measureChipRefs = React.useRef([]);
  const badgeMeasureRef = React.useRef(null);
  const widthsRef = React.useRef({ chipWidths: [], badgeWidth: 40 });
  const lastContainerWidthRef = React.useRef(0);
  const [measuring, setMeasuring] = React.useState(true);
  const [visibleCount, setVisibleCount] = React.useState(() => labels.length);

  const applyVisibleCountFromWidths = React.useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const available = Math.max(
      0,
      container.clientWidth - READINESS_CHIP_ROW_PADDING_PX
    );
    if (available <= 0) {
      return;
    }
    const { chipWidths, badgeWidth } = widthsRef.current;
    const widths =
      chipWidths.length === labels.length
        ? chipWidths
        : labels.map((label) => fallbackChipWidth(label));
    const badge = badgeWidth > 0 ? badgeWidth : 40;
    const next = computeReadinessVisibleChipCount(widths, badge, available);
    setVisibleCount((prev) => (prev === next ? prev : next));
  }, [labels.length, labelsKey]);

  const captureMeasureWidths = React.useCallback(() => {
    widthsRef.current = {
      chipWidths: labels.map((label, index) =>
        measureNodeWidth(measureChipRefs.current[index], fallbackChipWidth(label))
      ),
      badgeWidth: measureNodeWidth(badgeMeasureRef.current, 40),
    };
  }, [labels, labelsKey]);

  React.useLayoutEffect(() => {
    setMeasuring(true);
    setVisibleCount((prev) => (prev === labels.length ? prev : labels.length));
  }, [labelsKey, labels.length]);

  React.useLayoutEffect(() => {
    if (!measuring) {
      return;
    }
    captureMeasureWidths();
    applyVisibleCountFromWidths();
    setMeasuring(false);
  }, [measuring, captureMeasureWidths, applyVisibleCountFromWidths]);

  React.useLayoutEffect(() => {
    if (measuring) {
      return undefined;
    }
    applyVisibleCountFromWidths();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    lastContainerWidthRef.current = container.clientWidth;
    const observer = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      if (nextWidth <= 0 || nextWidth === lastContainerWidthRef.current) {
        return;
      }
      lastContainerWidthRef.current = nextWidth;
      setMeasuring(true);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [measuring, labelsKey, applyVisibleCountFromWidths]);

  const hidden = labels.slice(visibleCount);
  const ellipsisFirst = visibleCount === 1 && hidden.length > 0;

  return (
    <Stack
      ref={containerRef}
      direction="row"
      sx={{
        position: 'relative',
        flexWrap: 'nowrap',
        gap: '6px',
        alignItems: 'center',
        minWidth: 0,
        width: '100%',
        overflow: 'hidden',
      }}
    >
      {measuring ? (
        <div aria-hidden="true">
          <Box sx={MEASURE_ROW_SX}>
            {labels.map((label, index) => (
              <Box
                key={`measure-${label}-${index}`}
                ref={(element) => {
                  measureChipRefs.current[index] = element;
                }}
                sx={{ display: 'inline-flex', flex: 'none' }}
              >
                <ReadinessChip label={label} />
              </Box>
            ))}
            <Box ref={badgeMeasureRef} sx={{ display: 'inline-flex', flex: 'none' }}>
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  px: 1,
                  py: 0.25,
                  borderRadius: '999px',
                  border: 1,
                  borderColor: 'divider',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  lineHeight: 1.4,
                }}
              >
                +9
              </Box>
            </Box>
          </Box>
        </div>
      ) : null}
      {!measuring
        ? labels.slice(0, visibleCount).map((label, index) => (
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
          ))
        : null}
      {!measuring ? <OverflowBadge hiddenLabels={hidden} /> : null}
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