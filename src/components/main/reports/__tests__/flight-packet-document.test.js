import React from 'react';
import { render } from '@testing-library/react';

import '@testing-library/jest-dom';

jest.mock('@react-pdf/renderer', () => {
  const ReactLib = require('react');
  const el = (tag) =>
    function PdfNode({ children, ...props }) {
      return ReactLib.createElement(
        'div',
        { 'data-pdf': tag, 'data-props': JSON.stringify(props) },
        children
      );
    };
  return {
    Document: el('Document'),
    Page: el('Page'),
    View: el('View'),
    Text: el('Text'),
    StyleSheet: { create: (styles) => styles },
    pdf: jest.fn(),
    Font: { register: jest.fn() },
  };
});

function propsFor(node) {
  return JSON.parse(node.getAttribute('data-props') || '{}');
}

function sampleModel() {
  const rosterColumns = [
    { id: 'seat', label: 'Seat' },
    { id: 'tip', label: '$' },
    { id: 'stop_1', label: 'IAD' },
    { id: 'warning', label: 'Warning' },
  ];
  return {
    banner: ['Alex Example is paired on two buses'],
    buses: [
      {
        meta: {
          flightDate: '2026-05-01',
          flightName: 'May 2026',
          bus: 'Alpha2',
          busLabel: 'Alpha White',
          company: 'North Bus Co',
          color: 'White',
          stops: ['IAD'],
          busCaptain: 'Casey Example',
          busDriver: '',
          returnTime: '',
        },
        dateLabel: 'May 01, 2026',
        cellBusLabel: 'ALPHA WHITE',
        rosterColumns,
        rosterRows: [
          { kind: 'pair', veteran_last: 'Rivera', guardian_last: 'Nguyen' },
          { marker: 'gap' },
          { kind: 'unpaired', guardian_last: 'Quinn' },
        ],
        crew: { rows: [{ position: 'Medical Team', last: 'Example', first: 'Pat' }] },
        cell: {
          columns: [{ id: 'cell', label: 'Cell number' }],
          rows: [{ guardian_last: 'Nguyen', cell: '555-0100' }],
        },
      },
      {
        meta: {
          flightDate: '2026-05-01',
          flightName: 'May 2026',
          bus: 'Alpha4',
          busLabel: 'Alpha Green',
          company: 'North Bus Co',
          color: 'Green',
          stops: ['IAD'],
          busCaptain: 'Jordan Example',
          busDriver: '',
          returnTime: '',
        },
        dateLabel: 'May 01, 2026',
        cellBusLabel: 'ALPHA GREEN',
        rosterColumns,
        rosterRows: [{ kind: 'pair', veteran_last: 'Stone', guardian_last: 'Park' }],
        crew: null,
        cell: {
          columns: [{ id: 'cell', label: 'Cell number' }],
          rows: [{ guardian_last: 'Park', cell: '555-0101' }],
        },
      },
    ],
  };
}

function renderDocument(model = sampleModel()) {
  const { FlightPacketDocument } = require('@/components/main/reports/flight-packet-document');
  return render(<FlightPacketDocument model={model} />);
}

describe('FlightPacketDocument', () => {
  test('uses a landscape US Letter page in Helvetica', () => {
    renderDocument();

    const page = document.querySelector('[data-pdf="Page"]');
    const props = propsFor(page);
    expect(props).toEqual(expect.objectContaining({ size: 'LETTER', orientation: 'landscape' }));
    expect(props.style).toEqual(expect.objectContaining({ fontFamily: 'Helvetica' }));
  });

  test('prints a roster page and then a cell page for each bus', () => {
    renderDocument();

    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    expect(pages).toHaveLength(4);
    expect(pages[0]).toHaveTextContent('Rivera');
    expect(pages[0]).not.toHaveTextContent('ALPHA WHITE');
    expect(pages[1]).toHaveTextContent('ALPHA WHITE');
    expect(pages[2]).toHaveTextContent('Stone');
    expect(pages[3]).toHaveTextContent('ALPHA GREEN');
  });

  test('prints crew on the last roster page, with blank driver and return-time lines', () => {
    renderDocument();

    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    expect(pages[0]).toHaveTextContent('Medical Team');
    expect(pages[0]).toHaveTextContent('Bus Driver Name:');
    expect(pages[0]).toHaveTextContent('Return time:');
    expect(pages[1]).not.toHaveTextContent('Medical Team');
  });

  test('prints the warning banner once', () => {
    renderDocument();

    const hits = [...document.querySelectorAll('[data-pdf="Page"]')].filter((page) =>
      page.textContent.includes('Alex Example is paired on two buses')
    );
    expect(hits).toHaveLength(1);
  });

  test('paints a color swatch from meta.color, with a border on White', () => {
    renderDocument();

    const swatches = [...document.querySelectorAll('[data-pdf="View"]')].map(propsFor);
    const white = swatches.find((props) => props.style?.backgroundColor === '#FFFFFF');
    const green = swatches.find((props) => props.style?.backgroundColor === '#00843D');

    expect(white?.style?.border).toBeTruthy();
    expect(green).toBeTruthy();
  });
});
