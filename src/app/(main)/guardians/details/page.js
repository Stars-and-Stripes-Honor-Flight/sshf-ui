'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';

import { config } from '@/config';
import { api } from '@/lib/api';
import { usePersonRecordDetail } from '@/hooks/use-person-record-detail';
import { GuardianEditForm } from '@/components/main/guardian/guardian-edit-form';
import { PersonRecordDetailPage } from '@/components/main/shared/person-record-detail-page';

export default function Page() {
  const searchParams = useSearchParams();
  const guardianId = searchParams.get('id');
  const detail = usePersonRecordDetail({
    id: guardianId,
    entityLabel: 'guardian',
    load: (id) => api.getGuardian(id),
  });

  React.useEffect(() => {
    document.title = `Guardian Details | ${config.site.name}`;
  }, []);

  return (
    <PersonRecordDetailPage
      id={guardianId}
      heading="Guardian Details"
      entityLabel="guardian"
      record={detail.record}
      loading={detail.loading}
      error={detail.error}
      onRetry={detail.retry}
      handleGoBack={detail.handleGoBack}
      unsavedChangesDialogOpen={detail.unsavedChangesDialogOpen}
      onDiscardChanges={detail.handleDiscardChanges}
      onCloseDialog={detail.handleCloseDialog}
      entityType={detail.entityType}
    >
      <GuardianEditForm
        guardian={detail.record}
        onNavigationReady={detail.handleNavigationReady}
        onNavigate={detail.handleGoBack}
      />
    </PersonRecordDetailPage>
  );
}
