/**
 * Failing tests for the shared sticky-header table introduced by #340.
 *
 * jsdom does not compute MUI `sx`, so the contract is explicit attributes
 * on the shared DataTable (the roster and the other list screens build on it):
 *
 * - exactly one `[data-scroll-container="true"]` wrapper
 * - `data-header-surface="opaque"` on the header, whose
 *   `data-header-background` is a solid color (no color-mix, blur, or 42%)
 * - `data-pinned="true"` on the primary identifier column when asked
 * - `data-z-index` on the sticky header, lower than an open row menu's
 *   `data-z-index`, and the menu is not clipped inside the scroller
 * - `data-sticky="false"` below the mobile breakpoint so the column header
 *   does not lock on a phone
 */
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';

import '@testing-library/jest-dom';

import { DataTable } from '@/components/core/data-table';
import { emotionCss } from '@/test/theme-render';

function cssText(element) {
  return emotionCss(element)
    .map((rule) => rule.text)
    .join('\n');
}

function setWidth(width) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });
}

function RowMenu() {
  const [anchor, setAnchor] = React.useState(null);
  return (
    <>
      <button type="button" aria-label="Row actions for Ada Example" onClick={(event) => setAnchor(event.currentTarget)}>
        Actions
      </button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        slotProps={{ paper: { 'data-z-index': '1300' } }}
        PaperProps={{ 'data-z-index': '1300' }}
      >
        <MenuItem>Open</MenuItem>
      </Menu>
    </>
  );
}

const columns = [
  { name: 'Veteran / Guardian', field: 'name', width: '220px' },
  {
    name: 'Training',
    field: 'training',
    width: '160px',
    formatter: () => <RowMenu />,
  },
];

const rows = [
  { id: 'ada', name: 'Ada Example', training: 'Scheduled' },
  { id: 'uma', name: 'Uma Unpaired', training: 'Not started' },
];

function renderTable(width = 1280) {
  setWidth(width);
  return render(
    <DataTable
      boundedScroll
      pinFirstColumn
      columns={columns}
      rows={rows}
      hover
    />
  );
}

describe('Shared sticky scroll table (#340)', () => {
  test('uses one opaque sticky header and pins the identifier column', () => {
    renderTable(1280);

    const scrollers = document.querySelectorAll('[data-scroll-container="true"]');
    expect(scrollers).toHaveLength(1);
    expect(scrollers[0].querySelector('[data-scroll-container="true"]')).toBeNull();

    const header = screen.getByRole('columnheader', { name: 'Veteran / Guardian' });
    expect(header).toHaveAttribute('data-pinned', 'true');
    expect(header).toHaveAttribute('data-sticky', 'true');

    const head = header.closest('thead');
    expect(head).toHaveAttribute('data-header-surface', 'opaque');
    const background = head.getAttribute('data-header-background') || '';
    expect(background).not.toMatch(/transparent|color-mix|blur|42%/i);
    expect(background.length).toBeGreaterThan(0);
    expect(head).toHaveAttribute('data-header-shadow', 'true');
    expect(head).toHaveAttribute('data-sticky-header-border', 'true');
    expect(cssText(header)).toMatch(/inset 0 -1px 0 0/);
  });

  test('renders an open row menu above the sticky header and outside the scroller', async () => {
    const user = userEvent.setup();
    renderTable(1280);

    const header = screen.getByRole('columnheader', { name: 'Veteran / Guardian' });
    const [rowActions] = screen.getAllByRole('button', { name: 'Row actions for Ada Example' });
    await user.click(rowActions);
    const menu = screen.getByRole('menu');

    const scroller = document.querySelector('[data-scroll-container="true"]');
    expect(scroller).not.toBeNull();
    expect(scroller.contains(menu)).toBe(false);

    const headerZ = Number(header.closest('thead').getAttribute('data-z-index'));
    const menuZ = Number(menu.getAttribute('data-z-index') || menu.parentElement?.getAttribute('data-z-index'));
    expect(menuZ).toBeGreaterThan(headerZ);
  });

  test('does not lock the column header on a 390px viewport', () => {
    renderTable(390);

    const header = screen.getByRole('columnheader', { name: 'Veteran / Guardian' });
    expect(header).toHaveAttribute('data-sticky', 'false');
    expect(header).not.toHaveAttribute('data-pinned', 'true');
  });

  test('exposes the same scroll contract from the flight roster grid', async () => {
    const { FlightDetailsGrid } = await import('@/components/main/flight/flight-details-grid');
    setWidth(1280);
    render(
      <FlightDetailsGrid
        pairs={[{
          pairId: 'ready',
          busMismatch: false,
          missingPairedPerson: false,
          people: [{
            type: 'Veteran',
            id: 'vet-ada',
            name_first: 'Ada',
            name_last: 'Example',
            bus: 'Alpha4',
            seat: '1A',
            confirmed: true,
            medical_form: true,
            medical_level: 'Level 1',
            nofly: false,
            mail_call_received: true,
          }],
        }]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-340"
        flightName="Fall 2026 Flight"
      />
    );

    const region = screen.getByRole('region', { name: 'Roster grid' });
    const scrollers = within(region).getAllByRole('table').length;
    expect(region.querySelectorAll('[data-scroll-container="true"]')).toHaveLength(1);
    expect(scrollers).toBe(1);
    expect(within(region).getByRole('columnheader', { name: /Veteran\s*\/\s*Guardian/i })).not.toHaveAttribute(
      'data-pinned',
      'true'
    );
  });
});