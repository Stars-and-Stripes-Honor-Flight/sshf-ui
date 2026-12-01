import React from 'react';
import { renderFlightPacketDocument } from './flight-packet-dom-render';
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

const LETTER_WIDTH = 792;

const STOP_LABELS = ['IAD', 'ANC', 'TBD', 'MARINES', 'L/K/V', 'FDR/MLK', 'DCA', 'BWI', 'ORF', 'PHL'];

function propsFor(node) {
  return JSON.parse(node.getAttribute('data-props') || '{}');
}

function flatStyle(props) {
  const style = props?.style;
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.filter(Boolean));
  }
  return style || {};
}

function textNodes(root) {
  return [...root.querySelectorAll('[data-pdf="Text"]')];
}

function directTexts(view) {
  return [...view.children].filter((child) => child.getAttribute('data-pdf') === 'Text');
}

function rosterColumns(stopLabels) {
  return [
    { id: 'conflict', label: 'Conflict' },
    { id: 'branch', label: 'Branch' },
    { id: 'seat', label: 'Seat' },
    { id: 'medLevel', label: 'Med Level' },
    { id: 'veteranLast', label: 'Veteran Last' },
    { id: 'veteranFirst', label: 'Veteran First' },
    { id: 'guardianLast', label: 'Guardian Last' },
    { id: 'guardianFirst', label: 'Guardian First' },
    { id: 'tip', label: '$' },
    ...stopLabels.map((label, index) => ({ id: `stop_${index + 1}`, label })),
    { id: 'warning', label: 'Warning' },
  ];
}

function printableColumns(columns) {
  return columns.filter((column) => column.id !== 'warning' && column.label !== 'Warning' && column.id !== 'tip' && column.label !== '$');
}

function stopColumns(columns) {
  return columns.filter((column) => String(column.id).startsWith('stop_'));
}

function sampleModel() {
  const columns = rosterColumns(['IAD']);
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
        mismatchLegend: '* Bus mismatch',
        rosterColumns: columns,
        rosterRows: [
          {
            kind: 'pair',
            mismatch: true,
            veteranLast: 'Rivera',
            veteranFirst: 'Alex',
            guardianLast: 'Nguyen',
            guardianFirst: 'Blair',
            warning: 'Rivera is on Alpha White but paired guardian Nguyen is on Bravo Red.',
          },
          { marker: 'gap' },
          { kind: 'unpaired', mismatch: false, guardianLast: 'Quinn', guardianFirst: 'Drew', warning: '' },
        ],
        crew: { rows: [{ position: 'Medical Team', last: 'Example', first: 'Pat' }] },
        cell: {
          columns: [
            { id: 'seat', label: 'Seat' },
            { id: 'last', label: 'Guardian Last' },
            { id: 'cellPhone', label: 'Cell number' },
          ],
          rows: [{ seat: '1', last: 'Nguyen', cellPhone: '555-0100' }],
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
        mismatchLegend: '',
        rosterColumns: columns,
        rosterRows: [
          {
            kind: 'pair',
            mismatch: false,
            veteranLast: 'Stone',
            veteranFirst: 'Riley',
            guardianLast: 'Park',
            guardianFirst: 'Avery',
            warning: '',
          },
        ],
        crew: null,
        cell: {
          columns: [
            { id: 'seat', label: 'Seat' },
            { id: 'last', label: 'Guardian Last' },
            { id: 'cellPhone', label: 'Cell number' },
          ],
          rows: [{ seat: '2', last: 'Park', cellPhone: '555-0101' }],
        },
      },
    ],
  };
}

function zeroStopModel() {
  const columns = rosterColumns([]);
  return {
    banner: [],
    buses: [
      {
        meta: {
          flightDate: '2026-05-01',
          flightName: 'May 2026',
          bus: 'Alpha1',
          busLabel: 'Alpha Red',
          company: 'North Bus Co',
          color: 'Red',
          stops: [],
          busCaptain: 'Casey Example',
          busDriver: '',
          returnTime: '',
        },
        dateLabel: 'May 01, 2026',
        cellBusLabel: 'ALPHA RED',
        mismatchLegend: '',
        rosterColumns: columns,
        rosterRows: [
          {
            kind: 'pair',
            mismatch: false,
            veteranLast: 'Abendroth',
            veteranFirst: 'Example',
            warning: '',
          },
        ],
        crew: null,
        cell: { columns: [{ id: 'cellPhone', label: 'Cell number' }], rows: [] },
      },
    ],
  };
}

function tenStopModel() {
  const columns = rosterColumns(STOP_LABELS);
  return {
    banner: [],
    buses: [
      {
        meta: {
          flightDate: '2026-05-01',
          flightName: 'May 2026',
          bus: 'Alpha1',
          busLabel: 'Alpha Red',
          company: 'North Bus Co',
          color: 'Red',
          stops: STOP_LABELS,
          busCaptain: 'Casey Example',
          busDriver: '',
          returnTime: '',
        },
        dateLabel: 'May 01, 2026',
        cellBusLabel: 'ALPHA RED',
        mismatchLegend: '',
        rosterColumns: columns,
        rosterRows: [
          {
            kind: 'pair',
            mismatch: false,
            veteranLast: 'Abendroth',
            veteranFirst: 'Example',
            guardianLast: 'Parker',
            guardianFirst: 'Quinn',
            warning: '',
          },
        ],
        crew: null,
        cell: { columns: [{ id: 'cellPhone', label: 'Cell number' }], rows: [] },
      },
    ],
  };
}

function renderDocument(model = sampleModel()) {
  const { FlightPacketDocument } = require('@/components/main/reports/flight-packet-document');
  return renderFlightPacketDocument(<FlightPacketDocument model={model} />);
}

function headerLabelNodes(page) {
  return textNodes(page).filter((node) =>
    printableColumns(rosterColumns(['IAD'])).some((column) => column.label === node.textContent)
  );
}

function widthForLabel(page, label) {
  const node = textNodes(page).find((item) => item.textContent === label);
  return flatStyle(propsFor(node)).width;
}

function horizontalPadding(page) {
  const style = flatStyle(propsFor(page));
  if (style.paddingHorizontal) return style.paddingHorizontal * 2;
  return (style.paddingLeft || 0) + (style.paddingRight || 0);
}

function viewWithLabels(page, labels) {
  return [...page.querySelectorAll('[data-pdf="View"]')].find((view) => {
    const texts = directTexts(view).map((node) => node.textContent);
    return labels.every((label) => texts.includes(label));
  });
}

function expectGridBorders(node) {
  const style = flatStyle(propsFor(node));
  expect(style.borderRightWidth).toBeGreaterThan(0);
  expect(style.borderBottomWidth).toBeGreaterThan(0);
  expect(style.width).toEqual(expect.any(Number));
}

function expectReturnTimeRow(page, columns) {
  const stops = stopColumns(columns);
  const headerRow = viewWithLabels(page, ['Seat', stops[0].label]);
  const returnRow = viewWithLabels(page, ['Return Time']);
  expect(headerRow).toBeTruthy();
  expect(returnRow).toBeTruthy();
  expect(returnRow.compareDocumentPosition(headerRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  const cells = directTexts(returnRow);
  expect(cells.map((node) => node.textContent)).toEqual([
    'Return Time',
    ...Array(stops.length - 1).fill(''),
  ]);
  for (const cell of cells) {
    expectGridBorders(cell);
  }
  expect(flatStyle(propsFor(cells[0])).width).toBe(widthForLabel(page, stops[0].label));

  for (const child of returnRow.children) {
    if (child.getAttribute('data-pdf') !== 'View') continue;
    const style = flatStyle(propsFor(child));
    expect(style.borderRightWidth || 0).toBe(0);
    expect(style.borderBottomWidth || 0).toBe(0);
  }
  const returnLabels = cells.map((node) => node.textContent);
  for (const column of printableColumns(columns)) {
    if (String(column.id).startsWith('stop_')) continue;
    expect(returnLabels).not.toContain(column.label);
  }
}

function expectSpreadsheetGrid(page) {
  const label = textNodes(page).find((node) => node.textContent === 'Seat' || node.textContent === 'Cell number');
  expect(label).toBeTruthy();
  const row = label.parentElement;
  const cells = directTexts(row);
  expect(cells.length).toBeGreaterThan(1);
  for (const cell of cells) {
    const style = flatStyle(propsFor(cell));
    expect(style.borderRightWidth).toBeGreaterThan(0);
    expect(style.borderBottomWidth).toBeGreaterThan(0);
    expect(style.width).toEqual(expect.any(Number));
    expect(propsFor(cell).wrap).not.toBe(false);
  }
}

describe('FlightPacketDocument', () => {
  test('sets a readable PDF title from the flight name', () => {
    renderDocument();

    expect(propsFor(document.querySelector('[data-pdf="Document"]')).title).toBe('May 2026 flight packet');
  });

  test('uses a fallback PDF title when the flight name is missing or blank', () => {
    const missing = sampleModel();
    missing.buses.forEach((bus) => {
      bus.meta.flightName = '';
    });
    renderDocument(missing);
    expect(propsFor(document.querySelector('[data-pdf="Document"]')).title).toBe('Flight packet');

    const blank = sampleModel();
    blank.buses.forEach((bus) => {
      bus.meta.flightName = '   ';
    });
    renderDocument(blank);
    expect(propsFor(document.querySelector('[data-pdf="Document"]')).title).toBe('Flight packet');

    renderDocument({ banner: [], buses: [] });
    expect(propsFor(document.querySelector('[data-pdf="Document"]')).title).toBe('Flight packet');
  });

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

  test('prints each roster column header once and omits the tip column the API sends', () => {
    renderDocument();

    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    const labels = textNodes(pages[0]).map((node) => node.textContent);
    expect(labels).not.toContain('$');
    for (const column of printableColumns(rosterColumns(['IAD']))) {
      expect(labels.filter((label) => label === column.label)).toHaveLength(1);
    }

    const nameRow = [...pages[0].querySelectorAll('[data-pdf="View"]')].find((view) =>
      directTexts(view).some((text) => text.textContent === 'Rivera' || text.textContent === 'Rivera *')
    );
    expect(directTexts(nameRow)).toHaveLength(printableColumns(rosterColumns(['IAD'])).length);
  });

  test('prints crew on the last roster page, with blank driver and return-time lines', () => {
    renderDocument();

    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    expect(pages[0]).toHaveTextContent('Medical Team');
    expect(pages[0]).toHaveTextContent('Bus Driver Name:');
    expect(pages[0]).toHaveTextContent('Return time:');
    expect(pages[1]).not.toHaveTextContent('Medical Team');
  });

  test('lays out Date, Captain, Group, and Color on their own lines, with room to write driver and return time', () => {
    renderDocument();

    const page = document.querySelector('[data-pdf="Page"]');
    const lines = textNodes(page).map((node) => node.textContent);

    expect(lines.some((line) => /^Date\b/.test(line) && !/Captain|Group|Color/.test(line))).toBe(true);
    expect(lines.some((line) => /^Captain\b/.test(line) && !/Group|Color/.test(line))).toBe(true);
    expect(lines.some((line) => /^Group\b/.test(line) && !/Color|Captain/.test(line))).toBe(true);
    expect(lines.some((line) => /^Color\b/.test(line) && !/Captain|Group/.test(line))).toBe(true);
    expect(lines.some((line) => /Captain/.test(line) && /Group/.test(line) && /Color/.test(line))).toBe(false);

    for (const label of ['Bus Driver Name:', 'Return time:']) {
      const node = textNodes(page).find((item) => item.textContent.startsWith(label));
      expect(flatStyle(propsFor(node)).minHeight).toBeGreaterThanOrEqual(16);
    }
  });

  test('draws vertical and horizontal grid lines on roster and cell tables', () => {
    renderDocument();

    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    expectSpreadsheetGrid(pages[0]);
    expectSpreadsheetGrid(pages[1]);

    const dataRow = [...pages[0].querySelectorAll('[data-pdf="View"]')].find((view) =>
      directTexts(view).some((text) => text.textContent.startsWith('Rivera'))
    );
    for (const cell of directTexts(dataRow)) {
      const style = flatStyle(propsFor(cell));
      expect(style.borderRightWidth).toBeGreaterThan(0);
      expect(style.borderBottomWidth).toBeGreaterThan(0);
    }
  });

  test('sizes columns so ten stop headers fit on the page without overlapping the names', () => {
    renderDocument(tenStopModel());

    const page = document.querySelector('[data-pdf="Page"]');
    expect(widthForLabel(page, 'Conflict')).toBeLessThanOrEqual(32);
    expect(widthForLabel(page, 'Branch')).toBeLessThanOrEqual(32);
    expect(widthForLabel(page, 'Seat')).toBeLessThanOrEqual(28);
    expect(widthForLabel(page, 'Med Level')).toBeLessThanOrEqual(36);
    expect(textNodes(page).map((node) => node.textContent)).not.toContain('$');
    expect(widthForLabel(page, 'Veteran Last')).toBeGreaterThanOrEqual(60);
    expect(widthForLabel(page, 'Guardian Last')).toBeGreaterThanOrEqual(60);
    expect(widthForLabel(page, 'Veteran First')).toBeGreaterThanOrEqual(48);
    expect(widthForLabel(page, 'Guardian First')).toBeGreaterThanOrEqual(48);

    for (const label of STOP_LABELS) {
      const width = widthForLabel(page, label);
      expect(width).toBeGreaterThanOrEqual(30);
      expect(width).toBeLessThanOrEqual(40);
    }

    const printed = printableColumns(rosterColumns(STOP_LABELS));
    const sum = printed.reduce((total, column) => total + widthForLabel(page, column.label), 0);
    expect(sum + horizontalPadding(page)).toBeLessThanOrEqual(LETTER_WIDTH);
    expect(sum + horizontalPadding(page)).toBeGreaterThanOrEqual(LETTER_WIDTH - 2);
  });

  test('prints a Return Time write-in row above the stop headers and leaves the other stop cells blank', () => {
    renderDocument();
    const oneStop = document.querySelector('[data-pdf="Page"]');
    expectReturnTimeRow(oneStop, rosterColumns(['IAD']));

    renderDocument(tenStopModel());
    const tenStop = document.querySelector('[data-pdf="Page"]');
    expectReturnTimeRow(tenStop, rosterColumns(STOP_LABELS));
  });

  test('does not print a Return Time row when the roster has no stops', () => {
    renderDocument(zeroStopModel());

    const page = document.querySelector('[data-pdf="Page"]');
    const labels = textNodes(page).map((node) => node.textContent);
    expect(labels).not.toContain('$');
    expect(labels).not.toContain('Return Time');
  });

  test('prints the warning banner once', () => {
    renderDocument();

    const hits = [...document.querySelectorAll('[data-pdf="Page"]')].filter((page) =>
      page.textContent.includes('Alex Example is paired on two buses')
    );
    expect(hits).toHaveLength(1);
  });

  test('drops the Warning column and marks a bus mismatch with an asterisk and a legend', () => {
    renderDocument();

    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    expect(headerLabelNodes(pages[0]).map((node) => node.textContent)).not.toContain('Warning');
    expect(pages[0]).toHaveTextContent('Rivera *');
    expect(pages[0]).toHaveTextContent('* Bus mismatch');
    expect(pages[0]).not.toHaveTextContent('paired guardian Nguyen');
    expect(pages[2]).not.toHaveTextContent('Stone *');
    expect(pages[2]).not.toHaveTextContent('* Bus mismatch');
  });

  test('paints a color swatch from meta.color, with a border on White', () => {
    renderDocument();

    const swatches = [...document.querySelectorAll('[data-pdf="View"]')].map(propsFor);
    const white = swatches.find((props) => props.style?.backgroundColor === '#FFFFFF');
    const green = swatches.find((props) => props.style?.backgroundColor === '#00843D');

    expect(white?.style?.border).toBeTruthy();
    expect(green).toBeTruthy();
  });

  test('marks a bus mismatch on the guardian last name when the veteran last name is blank', () => {
    const model = sampleModel();
    model.buses[0].rosterRows = [
      {
        kind: 'unpaired',
        mismatch: true,
        veteranLast: '',
        veteranFirst: '',
        guardianLast: 'Quinn',
        guardianFirst: 'Drew',
        warning: 'Rivera is on Alpha White but paired guardian Quinn is on Bravo Red.',
      },
    ];
    model.buses[0].mismatchLegend = '* Bus mismatch';
    renderDocument(model);

    const page = document.querySelector('[data-pdf="Page"]');
    const row = [...page.querySelectorAll('[data-pdf="View"]')].find((view) =>
      directTexts(view).some((text) => text.textContent.startsWith('Quinn'))
    );
    const cells = directTexts(row).map((text) => text.textContent);

    expect(cells).toContain('Quinn *');
    expect(cells).not.toContain('Quinn');
    expect(page).toHaveTextContent('* Bus mismatch');
    expect(cells.some((text) => text.startsWith(' *'))).toBe(false);
  });

  test('closes the grid on the top and left and does not leave a gap under the header', () => {
    renderDocument(tenStopModel());

    const page = document.querySelector('[data-pdf="Page"]');
    const header = viewWithLabels(page, ['Conflict', 'Seat', 'IAD']);
    const headerStyle = flatStyle(propsFor(header));
    expect(headerStyle.marginBottom || 0).toBe(0);

    const headerCells = directTexts(header);
    expect(flatStyle(propsFor(headerCells[0])).borderLeftWidth).toBeGreaterThan(0);
    for (const cell of headerCells) {
      expect(flatStyle(propsFor(cell)).borderTopWidth).toBeGreaterThan(0);
    }

    const returnRow = viewWithLabels(page, ['Return Time']);
    for (const cell of directTexts(returnRow)) {
      expect(flatStyle(propsFor(cell)).borderTopWidth).toBeGreaterThan(0);
    }

    const dataRow = [...page.querySelectorAll('[data-pdf="View"]')].find((view) =>
      directTexts(view).some((text) => text.textContent === 'Abendroth')
    );
    expect(flatStyle(propsFor(directTexts(dataRow)[0])).borderLeftWidth).toBeGreaterThan(0);
  });

  test('does not render a cell page when the cell column list is empty', () => {
    const model = zeroStopModel();
    model.buses[0].cell = { columns: [], rows: [] };

    expect(() => renderDocument(model)).not.toThrow();
    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    expect(pages).toHaveLength(1);
    expect(pages[0]).not.toHaveTextContent('Cell number');
  });

  test('skips the cell page when the bus has column headers but no guardian rows', () => {
    const model = sampleModel();
    for (const bus of model.buses) {
      bus.cell = { ...bus.cell, rows: [] };
    }
    renderDocument(model);

    const pages = [...document.querySelectorAll('[data-pdf="Page"]')];
    expect(pages).toHaveLength(2);
    expect(document.body).not.toHaveTextContent('Cell number');
    expect(document.body).not.toHaveTextContent('ALPHA WHITE');
    expect(document.body).not.toHaveTextContent('ALPHA GREEN');
  });
});
