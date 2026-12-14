import React from 'react';
import { screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';

import '@testing-library/jest-dom';

import { renderWithTheme } from '@/test/theme-render';

import { RecordAppDateField, RecordMetadataCard } from '../record-metadata-card';

function renderCard(props = {}) {
  return renderWithTheme(
    <RecordMetadataCard
      id="veteran-info"
      firstName="Robert"
      lastName="Miller"
      status="Active"
      getStatusColor={() => 'success'}
      medicalLevel="C"
      getMedicalLevelColor={() => 'warning'}
      mobileMedia={<div>Branch image</div>}
      footer={<div>Application footer</div>}
      {...props}
    >
      <div>Service details</div>
    </RecordMetadataCard>
  );
}

describe('RecordMetadataCard', () => {
  test('shows the legal name, status, and medical level when there is no nickname', () => {
    renderCard();

    expect(screen.getByText('Robert Miller')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Medical Level: C')).toBeInTheDocument();
    expect(screen.getByText('Branch image')).toBeInTheDocument();
    expect(screen.getByText('Service details')).toBeInTheDocument();
    expect(screen.getByText('Application footer')).toBeInTheDocument();
  });

  test('shows a nickname as the heading and the legal name under it', () => {
    renderCard({ nickname: 'Bob' });

    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Robert Miller')).toBeInTheDocument();
  });
});

function AppDateHarness({ error, disabled = false }) {
  const { control } = useForm({ defaultValues: { app_date: '2020-04-01' } });
  return <RecordAppDateField control={control} error={error} disabled={disabled} />;
}

describe('RecordAppDateField', () => {
  test('renders the application date and its error', () => {
    renderWithTheme(<AppDateHarness error={{ message: 'Application date is required' }} />);

    expect(screen.getByText('Application Date')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2020-04-01')).toHaveAttribute('type', 'date');
    expect(screen.getByText('Application date is required')).toBeInTheDocument();
  });
});
