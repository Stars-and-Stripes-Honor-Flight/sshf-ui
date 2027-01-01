'use client';

import { ErrorState } from '@/components/core/error-state';

/**
 * Shared full-page (or in-section) status layout. AccessDenied (#32) can reuse
 * this shell with its own title, illustration, and actions.
 *
 * `component` defaults to `main` for top-level pages. Pass `div` or `section`
 * when the fallback is already inside a `<main>` landmark.
 * `announce` is for runtime errors only: it wraps the title and message in
 * `role="alert"` and moves focus to the heading.
 */
export function ErrorFallbackLayout({
  title,
  message,
  illustration = '/assets/error.svg',
  illustrationAlt = '',
  icon,
  actions,
  notice,
  helper,
  children,
  component = 'main',
  announce = false,
  titleRef,
  titleTabIndex,
}) {
  return (
    <ErrorState
      illustrated
      title={title}
      message={message}
      illustration={illustration}
      illustrationAlt={illustrationAlt}
      icon={icon}
      helper={helper}
      actions={actions}
      notice={notice}
      component={component}
      announce={announce}
      titleRef={titleRef}
      titleTabIndex={titleTabIndex}
    >
      {children}
    </ErrorState>
  );
}

export function ErrorFallback({
  title,
  message,
  illustration = '/assets/error.svg',
  illustrationAlt = '',
  primaryAction,
  secondaryAction,
  helper,
  component = 'main',
  announce = false,
}) {
  return (
    <ErrorState
      illustrated
      title={title}
      message={message}
      illustration={illustration}
      illustrationAlt={illustrationAlt}
      helper={helper}
      component={component}
      announce={announce}
      primaryAction={primaryAction}
      secondaryAction={secondaryAction}
    />
  );
}
