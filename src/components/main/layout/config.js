import { paths } from '@/paths';

export const layoutConfig = {
  navItems: [
    {
      key: 'search',
      title: 'Veterans & Guardians',
      icon: 'address-book',
      href: paths.main.search.list,
      items: [],
      matchers: [
        { type: 'equals', href: '/search' },
        { type: 'startsWith', href: '/veterans/details' },
        { type: 'startsWith', href: '/guardians/details' },
        { type: 'startsWith', href: '/veterans/create' },
        { type: 'startsWith', href: '/guardians/create' },
      ],
    },
    {
      key: 'search:flights',
      title: 'Flights',
      icon: 'airplane',
      href: paths.main.search.flights,
      items: [],
      matchers: [
        { type: 'equals', href: '/search-flights' },
        { type: 'startsWith', href: '/flights/details' },
        { type: 'startsWith', href: '/flights/create' },
      ],
    },
    {
      key: 'waitlist:list',
      title: 'Waitlist',
      icon: 'users',
      href: paths.main.waitlist.list,
      items: [],
      matcher: { type: 'startsWith', href: '/waitlist' },
    },
    {
      key: 'review:applications',
      title: 'Application Review',
      icon: 'file-dashed',
      href: paths.main.review.applications.list,
      items: [],
      matcher: { type: 'startsWith', href: '/review/applications' },
    },
    {
      key: 'activity:list',
      title: 'Activity Log',
      icon: 'history',
      href: paths.main.activity.list,
      items: [],
      matcher: { type: 'startsWith', href: '/activity' },
    },
    {
      key: 'reports',
      title: 'Reports',
      icon: 'file',
      href: paths.main.reports,
      items: [],
      matcher: { type: 'equals', href: '/reports' },
    },
    {
      key: 'tools:query',
      title: 'Ad-hoc Query',
      icon: 'database',
      href: paths.main.tools.query,
      items: [],
      matcher: { type: 'equals', href: '/tools/query' },
    },
  ],
};