import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { logger } from '@/lib/default-logger';
import { SectionErrorBoundary } from '@/components/core/section-error-boundary';

jest.mock('@/lib/default-logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

function Boom({ crash, label }) {
  if (crash) {
    throw new Error('roster exploded with Casey Quinn details');
  }
  return <div>{label}</div>;
}

describe('SectionErrorBoundary (#469)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('logs allowlisted metadata and remounts when the key changes', () => {
    const { rerender } = render(
      <SectionErrorBoundary
        key="flight-469"
        title="This section couldn’t be displayed"
        message="Something went wrong while showing the roster. The rest of the page still works."
        component="section"
      >
        <Boom crash label="Roster A" />
      </SectionErrorBoundary>
    );

    expect(screen.getByRole('heading', { name: 'This section couldn’t be displayed' })).toBeInTheDocument();
    expect(screen.queryByText(/Casey Quinn/)).not.toBeInTheDocument();
    const logged = JSON.stringify(logger.error.mock.calls, (_key, value) => {
      if (value instanceof Error) {
        return { name: value.name, message: value.message, stack: value.stack };
      }
      return value;
    });
    expect(logged).not.toContain('Casey Quinn');
    expect(logged).not.toContain('roster exploded');
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    expect(document.querySelector('section')).toBeInTheDocument();

    rerender(
      <SectionErrorBoundary
        key="flight-470"
        title="This section couldn’t be displayed"
        message="Something went wrong while showing the roster. The rest of the page still works."
        component="section"
      >
        <Boom crash={false} label="Roster B" />
      </SectionErrorBoundary>
    );

    expect(screen.getByText('Roster B')).toBeInTheDocument();
  });
});
