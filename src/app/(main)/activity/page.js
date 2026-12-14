'use client';

import { ActivityList } from '@/components/main/activity/activity-list';
import { ListPageLayout } from '@/components/main/layout/list-page-layout';

export default function Page() {
  return (
    <ListPageLayout
      title="Recent Activity"
      description="View recent changes to veterans, guardians, flights, and calls"
    >
      <ActivityList />
    </ListPageLayout>
  );
}