'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';

import { config } from '@/config';
import { api } from '@/lib/api';
import { usePersonRecordDetail } from '@/hooks/use-person-record-detail';
import { PersonRecordDetailPage } from '@/components/main/shared/person-record-detail-page';
import { VeteranEditForm } from '@/components/main/veteran/veteran-edit-form';

export default function Page() {
  const searchParams = useSearchParams();
  const veteranId = searchParams.get('id');
  const detail = usePersonRecordDetail({
    id: veteranId,
    entityLabel: 'veteran',
    load: (id) => api.getVeteran(id),
  });

  React.useEffect(() => {
    document.title = `Veteran Details | ${config.site.name}`;
  }, []);

  return (
    <PersonRecordDetailPage
      id={veteranId}
      heading="Veteran Details"
      entityLabel="veteran"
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
      <VeteranEditForm
        veteran={detail.record}
        onNavigationReady={detail.handleNavigationReady}
        onNavigate={detail.handleGoBack}
      />
    </PersonRecordDetailPage>
  );
}
