'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import { stickyHeaderBarSurfaceSx } from '@/components/main/shared/sticky-header-surface';

const HEADING_SELECTOR = 'h1, h2, h3, h4, h5, h6';

function getScrollBehavior() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function getFirstErrorFieldName(errors, prefix = '') {
  for (const [key, value] of Object.entries(errors || {})) {
    const fieldName = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && typeof value.type === 'string') {
      return fieldName;
    }

    if (value && typeof value === 'object') {
      const nestedFieldName = getFirstErrorFieldName(value, fieldName);
      if (nestedFieldName) {
        return nestedFieldName;
      }
    }
  }

  return null;
}

export function focusFormField(fieldName, setFocus) {
  setFocus(fieldName);

  const activeElement = document.activeElement;
  const field =
    activeElement instanceof HTMLElement && activeElement.getAttribute('name') === fieldName
      ? activeElement
      : [...document.querySelectorAll('[data-form-field-name]')].find(
          (element) => element.getAttribute('data-form-field-name') === fieldName
        ) ?? document.getElementsByName(fieldName)[0];

  if (field instanceof HTMLElement) {
    field.focus({ preventScroll: true });
    field.scrollIntoView?.({ behavior: getScrollBehavior(), block: 'center' });
  }
}

export function focusFirstInvalidField(errors, setFocus) {
  const fieldName = getFirstErrorFieldName(errors);
  if (fieldName) {
    focusFormField(fieldName, setFocus);
  }
}

export function FormSectionNavigation({ sections }) {
  const [activeSection, setActiveSection] = React.useState(null);
  const [stickyTopPx, setStickyTopPx] = React.useState(56);

  React.useEffect(() => {
    const readFallbackTop = () => {
      const fromVar = getComputedStyle(document.documentElement).getPropertyValue('--MainNav-height').trim();
      const parsed = parseFloat(fromVar);
      return Number.isFinite(parsed) ? parsed : 56;
    };

    const header = document.querySelector('[data-testid="main-nav-header"]');
    if (!header || typeof ResizeObserver === 'undefined') {
      setStickyTopPx(readFallbackTop());
      return undefined;
    }

    const syncOffset = () => {
      const height = header.getBoundingClientRect().height;
      setStickyTopPx(height > 0 ? height : readFallbackTop());
    };

    syncOffset();
    const observer = new ResizeObserver(syncOffset);
    observer.observe(header);
    window.addEventListener('resize', syncOffset);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncOffset);
    };
  }, []);

  const handleSectionClick = React.useCallback((event, sectionId) => {
    event.preventDefault();
    const target = document.getElementById(sectionId);
    if (!target) {
      return;
    }

    setActiveSection(sectionId);
    target.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
    const heading = target.matches(HEADING_SELECTOR) ? target : target.querySelector(HEADING_SELECTOR);
    heading?.focus({ preventScroll: true });
  }, []);

  return (
    <Box
      component="nav"
      aria-label="Form sections"
      sx={{
        position: 'sticky',
        top: `${stickyTopPx}px`,
        zIndex: (theme) => theme.zIndex.appBar,
        display: 'flex',
        flexWrap: 'nowrap',
        gap: 1,
        overflowX: 'auto',
        px: 2,
        py: 1,
        mb: 2,
        ...stickyHeaderBarSurfaceSx(false),
      }}
    >
      {sections.map(({ id, label }) => (
        <Button
          key={id}
          component="a"
          href={`#${id}`}
          onClick={(event) => handleSectionClick(event, id)}
          aria-current={activeSection === id ? 'location' : undefined}
          variant={activeSection === id ? 'contained' : 'text'}
          sx={{
            minHeight: { xs: '44px', md: '40px' },
            flexShrink: 0,
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </Button>
      ))}
    </Box>
  );
}
