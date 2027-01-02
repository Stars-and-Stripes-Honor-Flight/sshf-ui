import React from 'react';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';

import { VeteranEditForm } from '../veteran-edit-form';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { renderWithUser } from '@/test/render-with-user';
import { responsiveToken } from '@/test/theme-render';
import { createTheme } from '@/styles/theme/create-theme';

/**
 * #327 — section jump links and scroll-to-first-error.
 * Targets are the real veteran edit sections. Medical and Flight already
 * have ids; the others are the ids the jump nav should scroll to.
 */
const SECTIONS = [
  ['Essential', 'essential-section'],
  ['Medical', 'medical-section'],
  ['Call Center', 'call-center-section'],
  ['Flight', 'flight-section'],
  ['Contact', 'contact-section'],
  ['Pairing', 'pairing-section'],
  ['Mail/Apparel', 'mail-apparel-section'],
];

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

jest.mock('@/lib/api', () => ({
  api: {
    updateVeteran: jest.fn(),
    getVeteran: jest.fn(),
    searchVeterans: jest.fn(),
  },
}));

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), back: jest.fn() })),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/hooks/use-navigation-back', () => ({
  useNavigationBack: jest.fn(() => jest.fn()),
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const fictionalVeteran = {
  _id: 'veteran-riley-quinn',
  _rev: '1-fictional',
  type: 'Veteran',
  name: { first: 'Riley', middle: 'Q', last: 'Quinn', nickname: '' },
  address: {
    street: '100 Example Lane',
    city: 'Sampletown',
    state: 'WI',
    zip: '53703',
    county: 'Example County',
    phone_day: '608-555-0100',
    phone_mbl: '',
    phone_eve: '',
    email: 'riley.quinn@example.com',
  },
  service: { branch: 'Army', rank: 'E5', dates: '1968-1970', activity: 'Fictional unit' },
  vet_type: 'Vietnam',
  birth_date: '1948-04-02',
  gender: 'F',
  app_date: '2024-01-01',
  weight: '',
  medical: {
    level: '1',
    alt_level: '',
    food_restriction: 'None',
    limitations: '',
    review: '',
    usesCane: false,
    usesWalker: false,
    usesWheelchair: false,
    usesScooter: false,
    isWheelchairBound: false,
    requiresOxygen: false,
    examRequired: false,
    release: false,
    form: false,
  },
  flight: {
    status: 'Active',
    group: '',
    bus: '',
    seat: '',
    waiver: false,
    status_note: '',
    confirmed_date: '',
    confirmed_by: '',
    mediaWaiver: false,
    vaccinated: false,
    infection_test: false,
    nofly: false,
    history: [],
  },
  emerg_contact: {
    name: 'Avery Quinn',
    relation: 'Sibling',
    address: {
      street: '200 Example Lane',
      city: 'Sampletown',
      state: 'WI',
      zip: '53703',
      phone: '608-555-0199',
      phone_mbl: '',
      email: 'avery.quinn@example.com',
    },
  },
  guardian: { name: '', id: '', pref_notes: '', history: [] },
  mail_call: { name: '', relation: '', notes: '', received: false, adopt: false, address: { phone: '', email: '' } },
  call: { assigned_to: '', notes: '', fm_number: '', mail_sent: false, email_sent: false, history: [] },
  shirt: { size: 'L' },
  apparel: { jacket_size: 'L', delivery: '', item: '', shirt_size: 'L', date: '', by: '', notes: '' },
  media_newspaper_ok: '',
  media_interview_ok: '',
  accommodations: {},
  homecoming: { destination: '' },
  metadata: {},
};

function queryMatches(query, width, reducedMotion) {
  if (query.includes('prefers-reduced-motion')) {
    return reducedMotion;
  }
  const normalized = query.replace(/\s/g, '');
  const mins = [...normalized.matchAll(/min-width:(\d+(?:\.\d+)?)px/g)].map((match) => Number(match[1]));
  const maxes = [...normalized.matchAll(/max-width:(\d+(?:\.\d+)?)px/g)].map((match) => Number(match[1]));
  if (mins.length === 0 && maxes.length === 0) {
    return false;
  }
  return mins.every((min) => width >= min) && maxes.every((max) => width <= max);
}

function installMatchMedia({ width = 390, reducedMotion = false } = {}) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: queryMatches(query, width, reducedMotion),
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

function sectionHeading(target) {
  if (/^H[1-6]$/.test(target.tagName)) {
    return target;
  }
  return target.querySelector('h1, h2, h3, h4, h5, h6');
}

function isSingleRow(nav) {
  const nodes = [nav, ...nav.querySelectorAll('ul, ol')];
  return nodes.some((node) => {
    const wrap = responsiveToken(node, 'flexWrap').xs;
    const whiteSpace = responsiveToken(node, 'whiteSpace').xs;
    const overflowX = responsiveToken(node, 'overflowX').xs;
    const nowrap = wrap === 'nowrap' || whiteSpace === 'nowrap';
    return nowrap && overflowX === 'auto';
  });
}

function renderForm(props = {}, permissions = [PERMISSIONS.RECORDS_WRITE]) {
  return renderWithUser(
    <ThemeProvider theme={theme}>
      <VeteranEditForm veteran={fictionalVeteran} {...props} />
    </ThemeProvider>,
    { permissions }
  );
}

describe('Veteran edit section jump links (#327)', () => {
  
  const scrolled = [];
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const originalMatchMedia = window.matchMedia;
  const originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');

  beforeEach(() => {
    scrolled.length = 0;
    installMatchMedia({ width: 390 });
    Element.prototype.scrollIntoView = function scrollIntoView(options) {
      scrolled.push({ el: this, options });
    };
    api.updateVeteran.mockResolvedValue({ ...fictionalVeteran });
    useRouter.mockReturnValue({ push: jest.fn(), back: jest.fn() });
    useNavigationBack.mockReturnValue(jest.fn());
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    window.matchMedia = originalMatchMedia;
    if (originalScrollY) {
      Object.defineProperty(window, 'scrollY', originalScrollY);
    } else {
      delete window.scrollY;
    }
  });

  test('shows sticky section nav, respects reduced motion, scrolls to each section, and keeps sticky Save/Cancel bar', async () => {
    const user = userEvent.setup();
    const push = jest.fn();
    const goBack = jest.fn();
    const onNavigationReady = jest.fn();
    useRouter.mockReturnValue({ push, back: jest.fn() });
    useNavigationBack.mockReturnValue(goBack);
    renderForm({ onNavigationReady });

    // Clean Save changes region is available before editing.
    const bar = screen.getByRole('region', { name: 'Save changes' });
    expect(within(bar).getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    expect(within(bar).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();

    act(() => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 240 });
      window.dispatchEvent(new Event('scroll'));
    });

    const header = await screen.findByTestId('sticky-header-bar');
    const nav = screen.getByRole('navigation', { name: 'Form sections' });
    const position = header.compareDocumentPosition(nav);

    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(position & Node.DOCUMENT_POSITION_CONTAINED_BY).toBe(0);
    expect(getComputedStyle(nav).position).toBe('sticky');
    expect(parseFloat(getComputedStyle(nav).top)).toBeGreaterThan(0);

    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(SECTIONS.length);
    SECTIONS.forEach(([label], index) => {
      expect(links[index]).toHaveAccessibleName(label);
    });
    expect(isSingleRow(nav)).toBe(true);

    for (const [label, id] of SECTIONS) {
      const link = within(nav).getByRole('link', { name: label });
      expect(link).toHaveAttribute('href', `#${id}`);
      expect(responsiveToken(link, 'minHeight')).toMatchObject({ xs: '44px', md: '40px' });
    }

    // Smooth scrolling when reduced motion is off.
    scrolled.length = 0;
    await user.click(within(nav).getByRole('link', { name: 'Essential' }));
    expect(scrolled).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          el: document.getElementById('essential-section'),
          options: expect.objectContaining({ behavior: 'smooth' }),
        }),
      ])
    );

    // Auto scrolling when reduced motion is requested (read live from matchMedia).
    installMatchMedia({ width: 390, reducedMotion: true });
    scrolled.length = 0;
    await user.click(within(nav).getByRole('link', { name: 'Medical' }));
    expect(scrolled).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          el: document.getElementById('medical-section'),
          options: expect.objectContaining({ behavior: 'auto' }),
        }),
      ])
    );

    // Dirty edit, jump through every section, and confirm sticky Save/Cancel bar + Cancel action.
    const street = screen.getAllByRole('textbox', {
      name: (_accessibleName, el) => el.getAttribute('name') === 'address.street',
    })[0];
    fireEvent.change(street, { target: { value: `${fictionalVeteran.address.street} Apt 2` } });

    for (const [label, id] of SECTIONS) {
      scrolled.length = 0;
      const link = within(nav).getByRole('link', { name: label });
      await user.click(link);
      const target = document.getElementById(id);
      expect(target).toEqual(expect.any(HTMLElement));
      expect(scrolled.map(({ el }) => el)).toContain(target);
      expect(link).toHaveAttribute('aria-current', 'location');
      expect(sectionHeading(target)).toHaveFocus();
    }

    expect(push).not.toHaveBeenCalled();
    expect(onNavigationReady).toHaveBeenLastCalledWith({ isDirty: true });
    expect(getComputedStyle(bar).position).toMatch(/^(fixed|sticky)$/);

    expect(within(bar).getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    await user.click(within(bar).getByRole('button', { name: 'Cancel' }));
    expect(goBack).toHaveBeenCalled();
  });

  test('scrolls to and focuses the first invalid text field on save (first name, zip, city) without saving', async () => {
    renderForm();

    const firstName = screen.getByRole('textbox', {
      name: (_accessibleName, el) => el.getAttribute('name') === 'name.first',
    });
    const zip = screen.getByRole('textbox', {
      name: (_accessibleName, el) => el.getAttribute('name') === 'address.zip',
    });
    const city = screen.getByRole('textbox', {
      name: (_accessibleName, el) => el.getAttribute('name') === 'address.city',
    });
    const save = screen.getByRole('button', { name: 'Save Changes' });

    // fireEvent skips userEvent's per-click timers. handleSubmit is async, so
    // wait for the same focus/scroll assertions instead of userEvent delays.
    fireEvent.change(firstName, { target: { value: '' } });
    scrolled.length = 0;
    fireEvent.click(save);
    await waitFor(() => {
      expect(firstName).toHaveFocus();
    });
    expect(scrolled.some(({ el }) => el === firstName || el.contains(firstName))).toBe(true);
    expect(api.updateVeteran).not.toHaveBeenCalled();

    fireEvent.change(firstName, { target: { value: fictionalVeteran.name.first } });
    fireEvent.change(zip, { target: { value: '123' } });
    scrolled.length = 0;
    fireEvent.click(save);
    await waitFor(() => {
      expect(zip).toHaveFocus();
    });
    expect(scrolled.some(({ el }) => el === zip || el.contains(zip))).toBe(true);
    expect(api.updateVeteran).not.toHaveBeenCalled();

    fireEvent.change(zip, { target: { value: fictionalVeteran.address.zip } });
    fireEvent.change(city, { target: { value: '' } });
    scrolled.length = 0;
    fireEvent.click(save);
    await waitFor(() => {
      expect(city).toHaveFocus();
    });
    expect(scrolled.some(({ el }) => el === city || el.contains(city))).toBe(true);
    expect(api.updateVeteran).not.toHaveBeenCalled();
  });

  test('blocks saving and focuses a missing required select field', async () => {
    const user = userEvent.setup();
    renderForm({ veteran: { ...fictionalVeteran, gender: '' } });

    const gender = screen
      .getAllByRole('combobox')
      .find((element) => element.getAttribute('data-form-field-name') === 'gender');
    expect(gender).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(gender).toHaveFocus();
    expect(scrolled.some(({ el }) => el === gender || el.contains(gender))).toBe(true);
    expect(api.updateVeteran).not.toHaveBeenCalled();
  });

  test('blocks saving and focuses a missing required flight status', async () => {
    const user = userEvent.setup();
    renderForm({
      veteran: {
        ...fictionalVeteran,
        flight: { ...fictionalVeteran.flight, status: '' },
      },
    });

    const status = screen
      .getAllByRole('combobox')
      .find((element) => element.getAttribute('data-form-field-name') === 'flight.status');
    expect(status).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(status).toHaveFocus();
    expect(scrolled.some(({ el }) => el === status || el.contains(status))).toBe(true);
    expect(api.updateVeteran).not.toHaveBeenCalled();
  });

  test('keeps the Save changes region available when the veteran is read-only', () => {
    renderForm({}, []);
    expect(screen.getByRole('region', { name: 'Save changes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });
});
