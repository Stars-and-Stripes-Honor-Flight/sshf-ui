'use client';

import { EmptyState } from '@/components/core/empty-state';

/** Empty grid state. Names what was searched and can offer Clear filters. */
export function GridEmptyState({ message, actionLabel, onAction }) {
  return <EmptyState message={message} actionLabel={actionLabel} onAction={onAction} />;
}
