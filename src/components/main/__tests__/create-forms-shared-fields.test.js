import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { FlightCreateForm } from '@/components/main/flight/flight-create-form';
import { GuardianCreateForm } from '@/components/main/guardian/guardian-create-form';
import { VeteranCreateForm } from '@/components/main/veteran/veteran-create-form';

const textFieldCalls = [];
const selectFieldCalls = [];

jest.mock('@/lib/api', () => ({
  api: {
    createVeteran: jest.fn(),
    createGuardian: jest.fn(),
    createFlight: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}));

jest.mock('@/components/main/shared/form-text-field', () => {
  const React = require('react');
  const actual = jest.requireActual('@/components/main/shared/form-text-field');
  return {
    FormTextField: (props) => {
      textFieldCalls.push(props);
      return React.createElement(actual.FormTextField, props);
    },
  };
});

jest.mock('@/components/main/shared/form-select-field', () => {
  const React = require('react');
  const actual = jest.requireActual('@/components/main/shared/form-select-field');
  return {
    FormSelectField: (props) => {
      selectFieldCalls.push(props);
      return React.createElement(actual.FormSelectField, props);
    },
  };
});

function expectDefaultHeight(name) {
  const control = document.querySelector(`[name="${name}"]`);
  expect(control).not.toBeNull();
  expect(control.closest('.MuiInputBase-root')).not.toHaveClass('MuiInputBase-sizeSmall');
}

function names(calls) {
  return calls.map((props) => props.name);
}

function expectSizeApi(props, { min, max }) {
  const size = props.gridProps?.size;
  expect(size?.xs).toBe(12);
  expect(size?.md).toBeGreaterThanOrEqual(min);
  expect(size?.md).toBeLessThanOrEqual(max);
  expect(props.gridProps?.xs).toBeUndefined();
  expect(props.gridProps?.md).toBeUndefined();
}

function expectStickyActionBar(submitName) {
  const bar = screen.getByTestId('create-form-actions');
  expect(bar).toHaveStyle({ position: 'sticky' });
  expect(bar.closest('.MuiCard-root')).toBeNull();
  const form = bar.closest('form');
  expect(form).not.toBeNull();
  expect(bar).toHaveTextContent('Cancel');
  expect(bar).toHaveTextContent(submitName);

  const controls = bar.querySelectorAll('button, a');
  expect(controls.length).toBeGreaterThanOrEqual(2);
  for (const control of controls) {
    expect(control).toHaveStyle({ minHeight: '44px' });
  }
}

beforeEach(() => {
  textFieldCalls.length = 0;
  selectFieldCalls.length = 0;
});

function clickCancel() {
  const cancel =
    screen.queryByRole('link', { name: 'Cancel' }) || screen.getByRole('button', { name: 'Cancel' });
  return cancel;
}

describe('Create forms use shared fields (#335)', () => {
  test('Veteran create form renders basic fields through FormTextField and FormSelectField', () => {
    render(<VeteranCreateForm />);

    expect(names(textFieldCalls)).toEqual(expect.arrayContaining(['name.first', 'name.last', 'birth_date']));
    expect(names(selectFieldCalls)).toEqual(expect.arrayContaining(['gender', 'service.branch', 'vet_type']));

    const first = textFieldCalls.find((props) => props.name === 'name.first');
    const branch = selectFieldCalls.find((props) => props.name === 'service.branch');
    expectSizeApi(first, { min: 4, max: 6 });
    expectSizeApi(branch, { min: 2, max: 3 });
    // 40px height stays in the wrapper; this call site does not pass size.
    expect(first.size).toBeUndefined();
    expect(branch.size).toBeUndefined();
    expectDefaultHeight('name.first');
    expect(screen.getByRole('button', { name: 'Create Veteran' })).toBeInTheDocument();
  });

  test('Guardian create form renders name and gender through the shared fields', () => {
    render(<GuardianCreateForm />);

    expect(names(textFieldCalls)).toEqual(expect.arrayContaining(['name.first', 'name.last', 'birth_date']));
    expect(names(selectFieldCalls)).toEqual(expect.arrayContaining(['gender']));
    const first = textFieldCalls.find((props) => props.name === 'name.first');
    expectSizeApi(first, { min: 4, max: 6 });
    expect(first.size).toBeUndefined();
    expectDefaultHeight('name.first');
    expect(screen.getByRole('button', { name: 'Create Guardian' })).toBeInTheDocument();
  });

  test('Flight create form renders its inputs through FormTextField', () => {
    render(<FlightCreateForm />);

    expect(names(textFieldCalls)).toEqual(expect.arrayContaining(['name', 'flight_date', 'capacity']));
    const name = textFieldCalls.find((props) => props.name === 'name');
    expectSizeApi(name, { min: 4, max: 12 });
    expect(name.size).toBeUndefined();
    expectDefaultHeight('name');
    expect(screen.getByRole('button', { name: 'Create Flight' })).toBeInTheDocument();
  });
});

describe('Create forms sticky mobile actions (#338)', () => {
  test('Veteran create form pins Cancel and Create Veteran', () => {
    render(<VeteranCreateForm />);
    expectStickyActionBar('Create Veteran');
  });

  test('Guardian create form pins Cancel and Create Guardian', () => {
    render(<GuardianCreateForm />);
    expectStickyActionBar('Create Guardian');
  });

  test('Flight create form pins Cancel and Create Flight', () => {
    render(<FlightCreateForm />);
    expectStickyActionBar('Create Flight');
  });
});

describe('Create forms unsaved changes (#338)', () => {
  test('Veteran create form asks before leaving a dirty form', async () => {
    const user = userEvent.setup();
    render(<VeteranCreateForm />);
    await user.type(document.querySelector('input[name="name.first"]'), 'Riley');
    await user.click(clickCancel());
    expect(await screen.findByRole('heading', { name: 'Unsaved Changes' })).toBeInTheDocument();
  });

  test('Guardian create form asks before leaving a dirty form', async () => {
    const user = userEvent.setup();
    render(<GuardianCreateForm />);
    await user.type(document.querySelector('input[name="name.first"]'), 'Jordan');
    await user.click(clickCancel());
    expect(await screen.findByRole('heading', { name: 'Unsaved Changes' })).toBeInTheDocument();
  });

  test('Flight create form asks before leaving a dirty form', async () => {
    const user = userEvent.setup();
    render(<FlightCreateForm />);
    await user.type(document.querySelector('input[name="name"]'), 'Spring 2027');
    await user.click(clickCancel());
    expect(await screen.findByRole('heading', { name: 'Unsaved Changes' })).toBeInTheDocument();
  });
});
