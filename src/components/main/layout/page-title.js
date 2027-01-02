'use client';

import * as React from 'react';

import { config } from '@/config';

const pageTitles = {
  '/': 'Welcome',
  '/activity': 'Recent Activity',
  '/exports/callcenterfollowup': 'Reports',
  '/exports/flight': 'Reports',
  '/exports/tourlead': 'Reports',
  '/flights': 'Search Flights',
  '/flights/create': 'Create Flight',
  '/flights/details': 'Flight Details',
  '/guardians': 'Search Veterans & Guardians',
  '/guardians/create': 'Create Guardian',
  '/guardians/details': 'Guardian Details',
  '/reports': 'Reports',
  '/review/applications': 'Application Review',
  '/review/applications/detail': 'Review Application',
  '/search': 'Search Veterans & Guardians',
  '/search-flights': 'Search Flights',
  '/settings/account': 'Account',
  '/settings/data-export': 'Data Export',
  '/tools/query': 'Ad-hoc Query',
  '/veterans': 'Search Veterans & Guardians',
  '/veterans/create': 'Create Veteran',
  '/veterans/details': 'Veteran Details',
  '/waitlist': 'Waitlist',
};

function getPageTitle(pathname) {
  const normalizedPath = pathname?.replace(/\/+$/, '') || '/';
  const route = Object.keys(pageTitles)
    .sort((a, b) => b.length - a.length)
    .find((path) => normalizedPath === path || (path !== '/' && normalizedPath.startsWith(`${path}/`)));

  return route ? `${pageTitles[route]} | ${config.site.name}` : config.site.name;
}

export function PageTitle({ pathname }) {
  React.useEffect(() => {
    document.title = getPageTitle(pathname);
  }, [pathname]);

  return null;
}
