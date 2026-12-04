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

function expectSmallInput(name) {
  const control = document.querySelector(`[name="${name}"]`);
  expect(control).not.toBeNull();
  expect(control.closest('.MuiInputBase-root')).toHaveClass('MuiInputBase-sizeSmall');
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

/**
 * jsdom does not apply media queries. A sticky mobile Save/Cancel bar is the
 * element that contains both actions and whose generated CSS sets
 * position:sticky or position:fixed (including inside a max-width query).
 */
function expectStickyActionBar(submitName) {
  const submit = screen.getByRole('button', { name: submitName });
  const css = [...document.querySelectorAll('style')].map((node) => node.textContent).join('\n');
  let node = submit.parentElement;
  let sticky = null;
  while (node && node !== document.body) {
    const positioned = [...node.classList].some((cls) =>
      new RegExp(`\\.${cls}(?:[^{]|\\n)*\\{[^}]*position:\\s*(sticky|fixed)`).test(css)
    );
    if (positioned) {
      sticky = node;
      break;
    }
    node = node.parentElement;
  }
  expect(sticky).not.toBeNull();
  expect(sticky).toHaveTextContent('Cancel');
  expect(sticky).toHaveTextContent(submitName);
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
    expectSmallInput('name.first');
    expect(screen.getByRole('button', { name: 'Create Veteran' })).toBeInTheDocument();
  });

  test('Guardian create form renders name and gender through the shared fields', () => {
    render(<GuardianCreateForm />);

    expect(names(textFieldCalls)).toEqual(expect.arrayContaining(['name.first', 'name.last', 'birth_date']));
    expect(names(selectFieldCalls)).toEqual(expect.arrayContaining(['gender']));
    const first = textFieldCalls.find((props) => props.name === 'name.first');
    expectSizeApi(first, { min: 4, max: 6 });
    expect(first.size).toBeUndefined();
    expectSmallInput('name.first');
    expect(screen.getByRole('button', { name: 'Create Guardian' })).toBeInTheDocument();
  });

  test('Flight create form renders its inputs through FormTextField', () => {
    render(<FlightCreateForm />);

    expect(names(textFieldCalls)).toEqual(expect.arrayContaining(['name', 'flight_date', 'capacity']));
    const name = textFieldCalls.find((props) => props.name === 'name');
    expectSizeApi(name, { min: 4, max: 12 });
    expect(name.size).toBeUndefined();
    expectSmallInput('name');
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
