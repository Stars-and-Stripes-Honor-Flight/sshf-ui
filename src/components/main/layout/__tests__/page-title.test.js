import * as React from 'react';
import { render } from '@testing-library/react';

import { config } from '@/config';

import { PageTitle } from '../page-title';

describe('PageTitle', () => {
  afterEach(() => {
    document.title = '';
  });

  test('updates the browser title when the pathname changes', () => {
    const { rerender } = render(<PageTitle pathname="/search" />);

    expect(document.title).toBe(`Search Veterans & Guardians | ${config.site.name}`);

    rerender(<PageTitle pathname="/reports" />);

    expect(document.title).toBe(`Reports | ${config.site.name}`);

    rerender(<PageTitle pathname="/review/applications/detail" />);

    expect(document.title).toBe(`Review Application | ${config.site.name}`);

    rerender(<PageTitle pathname="/settings/data-export" />);

    expect(document.title).toBe(`Data Export | ${config.site.name}`);
  });

  test('resets to the site name for an unrecognized main route', () => {
    render(<PageTitle pathname="/unknown" />);

    expect(document.title).toBe(config.site.name);
  });
});
