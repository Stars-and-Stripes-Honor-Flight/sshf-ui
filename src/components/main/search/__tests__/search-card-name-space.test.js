import React from 'react';
import { screen, within } from '@testing-library/react';

import '@testing-library/jest-dom';

import { renderWithUser } from '@/test/render-with-user';

import { api } from '@/lib/api';
import { SearchPageView } from '@/components/main/search/search-page-view';

const mockReplace = jest.fn();
const mockSearchParamsGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
  }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    search: jest.fn(),
  },
}));

jest.mock('@/config', () => ({
  config: { site: { name: 'SSHF' } },
}));

const CASEY_QUINN = {
  id: 'person-casey-quinn',
  value: {
    id: 'person-casey-quinn',
    name: 'Casey',
    lastname: 'Quinn',
    type: 'Veteran',
    phone: '555-0100',
    city: 'Waukesha',
    flight: 'None',
    status: 'Active',
    pairing: 'None',
    appdate: '2024-03-01',
  },
};

const ALEX_QINN = {
  id: 'person-alex-qinn',
  value: {
    id: 'person-alex-qinn',
    name: 'Alex',
    lastname: 'Qinn',
    type: 'Guardian',
    phone: '555-0101',
    city: 'Milwaukee',
    flight: 'None',
    status: 'Active',
    pairing: 'None',
    appdate: '2024-03-02',
  },
};

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

function installViewport(width) {
  const compact = width <= 899;
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  installMatchMedia(compact);
}

function renderSearch() {
  return renderWithUser(<SearchPageView />);
}

function cardNameElement(card, fullName) {
  return within(card).getByText((_, element) => {
    return Boolean(element?.classList.contains('MuiTypography-body1') && element.textContent === fullName);
  });
}

function expectNonFlexDisplay(element) {
  const display = window.getComputedStyle(element).display;
  expect(display).not.toBe('inline-flex');
  expect(display).not.toBe('flex');
}

describe('Search result name spacing (#485)', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockSearchParamsGet.mockImplementation(() => null);
    api.search.mockReset();
    api.search.mockResolvedValue({
      rows: [CASEY_QUINN],
      total_rows: 1,
    });
    window.history.pushState({}, '', '/search');
    installViewport(1280);
  });

  test('keeps a space in a highlighted mobile card name after a last-name search', async () => {
    installViewport(390);
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    window.history.pushState({}, '', '/search?lastName=Quinn');

    renderSearch();

    const results = await screen.findByRole('list', { name: 'Search results' });
    const card = within(results).getByRole('link', { name: /Casey Quinn/ });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    const nameEl = cardNameElement(card, 'Casey Quinn');
    expectNonFlexDisplay(nameEl);
    expect(nameEl).toHaveTextContent(/^Casey Quinn$/);
    expect(within(nameEl).getByText('Quinn', { selector: 'strong' })).toBeInTheDocument();
  });

  test('keeps a space in a mobile card name after a phone search', async () => {
    installViewport(390);
    mockSearchParamsGet.mockImplementation((key) => (key === 'phoneNum' ? '5550100' : null));
    window.history.pushState({}, '', '/search?phoneNum=5550100');

    renderSearch();

    const results = await screen.findByRole('list', { name: 'Search results' });
    const card = within(results).getByRole('link', { name: /Casey Quinn/ });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    const nameEl = cardNameElement(card, 'Casey Quinn');
    expectNonFlexDisplay(nameEl);
    expect(nameEl).toHaveTextContent(/^Casey Quinn$/);
    expect(within(card).getByText('555-0100', { selector: 'strong' })).toBeInTheDocument();
  });

  test('keeps a space in a Similar matches card name', async () => {
    installViewport(390);
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    window.history.pushState({}, '', '/search?lastName=Quinn');
    api.search.mockResolvedValue({
      rows: [CASEY_QUINN, ALEX_QINN],
      total_rows: 2,
    });

    renderSearch();

    expect(await screen.findByText('Similar matches (1)')).toBeInTheDocument();
    const similarCard = screen.getByRole('link', { name: /Alex Qinn/ });
    expect(within(similarCard).getByText('Similar')).toBeInTheDocument();
    expect(cardNameElement(similarCard, 'Alex Qinn')).toHaveTextContent(/^Alex Qinn$/);
    expect(within(similarCard).queryByText('Qinn', { selector: 'strong' })).not.toBeInTheDocument();
  });

  test('keeps a space in an empty-query mobile card name', async () => {
    installViewport(390);

    renderSearch();

    const results = await screen.findByRole('list', { name: 'Search results' });
    const card = within(results).getByRole('link', { name: /Casey Quinn/ });
    expect(cardNameElement(card, 'Casey Quinn')).toHaveTextContent(/^Casey Quinn$/);
    expect(within(card).queryByText('Quinn', { selector: 'strong' })).not.toBeInTheDocument();
  });

  test('keeps a space in the desktop table name with the matched last name bolded', async () => {
    installViewport(1280);
    mockSearchParamsGet.mockImplementation((key) => (key === 'lastName' ? 'Quinn' : null));
    window.history.pushState({}, '', '/search?lastName=Quinn');

    renderSearch();

    expect(await screen.findByRole('table')).toBeInTheDocument();
    const nameLink = screen.getByRole('link', { name: 'Casey Quinn' });
    expect(nameLink).toHaveTextContent(/^Casey Quinn$/);
    expect(within(nameLink).getByText('Quinn', { selector: 'strong' })).toBeInTheDocument();
  });
});
