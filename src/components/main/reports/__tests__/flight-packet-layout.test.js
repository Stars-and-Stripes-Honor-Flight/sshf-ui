/** @jest-environment node */

import path from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * Real @react-pdf/renderer layout (not the DOM mock).
 * The runner injects Document onRender and reads _INTERNAL__LAYOUT__DATA_,
 * the same box tree the PDF painter uses. No extra PDF parser dependency.
 */
const root = path.resolve(__dirname, '../../../../../');

const INFO_LABELS = ['Date:', 'Captain:', 'Group:', 'Color:', 'Bus Driver Name:', 'Return time:'];

function loadLayout() {
  const result = spawnSync(process.execPath, [path.join(__dirname, '../pdf-layout-check/run-layout.mjs')], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60000,
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'layout render failed');
  }
  return JSON.parse(result.stdout);
}

function overlaps(a, b) {
  return a.left < b.left + b.width - 0.5
    && a.left + a.width > b.left + 0.5
    && a.top < b.top + b.height - 0.5
    && a.top + a.height > b.top + 0.5;
}

function headerCells(page, labels) {
  return page.texts.filter((item) => labels.includes(item.text));
}

function isInfo(text) {
  return INFO_LABELS.some((label) => text.startsWith(label));
}

function dataCells(page, labels) {
  return page.texts.filter((item) => !labels.includes(item.text) && !isInfo(item.text) && item.text !== '* Bus mismatch' && item.text !== 'Return Time' && item.text !== '$' && !item.text.startsWith('Nov 2026') && !item.text.includes('paired on two buses') && !item.text.startsWith('Medical Team'));
}

function contentRight(page) {
  return page.width - page.paddingRight;
}

function wrapsOnlyOnSpaces(cell) {
  const words = cell.text.split(/\s+/).filter(Boolean);
  const lines = (cell.lines || []).map((line) => line.text).filter(Boolean);
  if (lines.length === 0) return false;
  let index = 0;
  for (const line of lines) {
    const lineWords = line.split(/\s+/).filter(Boolean);
    for (const word of lineWords) {
      if (words[index] !== word) return false;
      index += 1;
    }
  }
  return index === words.length;
}

function assertHeaderClearsFirstDataRow(page, labels) {
  const headers = headerCells(page, labels);
  const data = dataCells(page, labels);
  expect(headers.length).toBe(labels.length);
  expect(data.length).toBeGreaterThan(0);
  const headerBottom = Math.max(...headers.map((cell) => cell.top + cell.height));
  const firstTop = Math.min(...data.map((cell) => cell.top));
  const firstRow = data.filter((cell) => Math.abs(cell.top - firstTop) < 1);
  expect(firstTop).toBeGreaterThan(headerBottom);
  for (const cell of firstRow) {
    for (const header of headers) {
      expect(overlaps(cell, header)).toBe(false);
    }
  }
}

let layout;

beforeAll(() => {
  layout = loadLayout();
}, 60000);

const NAME_LABELS = [
  'Conflict', 'Branch', 'Seat', 'Med Level', 'Veteran Last', 'Veteran First',
  'Guardian Last', 'Guardian First',
];

function stopLabelsFor(page) {
  if (page === layout.stops10[0]) return ['IAD', 'ANC', 'TBD', 'MARINES', 'L/K/V', 'FDR/MLK', 'DCA', 'BWI', 'ORF', 'KAF'];
  if (page === layout.stops0[0]) return [];
  return ['IAD', 'ANC', 'TBD', 'MARINES', 'L/K/V', 'FDR/MLK'];
}

function columnLabels(page) {
  return [...NAME_LABELS, ...stopLabelsFor(page)];
}

/**
 * Write-in cell directly above a stop header: same x and width, bottom on the header top.
 */
function returnCellAbove(page, header) {
  return (page.cells || []).find((cell) =>
    cell.top + cell.height <= header.top + 0.6
    && header.top - (cell.top + cell.height) <= 4
    && cell.top < header.top - 0.5
    && Math.abs(cell.left - header.left) <= 1.5
    && Math.abs(cell.width - header.width) <= 1.5
  );
}

function assertReturnTimeRow(page) {
  const stops = stopLabelsFor(page);
  const headers = stops.map((label) => page.texts.find((item) => item.text === label));
  expect(headers.every(Boolean)).toBe(true);
  const cells = headers.map((header) => returnCellAbove(page, header));
  expect(cells.every(Boolean)).toBe(true);
  expect(cells[0].text).toBe('Return Time');
  expect(wrapsOnlyOnSpaces(cells[0])).toBe(true);
  for (const cell of cells) {
    expect(cell.height).toBeGreaterThanOrEqual(8);
    for (const line of cell.lines) {
      expect(line.width).toBeLessThanOrEqual(cell.width + 0.5);
    }
  }
  for (const cell of cells.slice(1)) {
    expect(cell.text).toBe('');
  }
  for (const label of NAME_LABELS) {
    const header = page.texts.find((item) => item.text === label);
    expect(returnCellAbove(page, header)).toBeUndefined();
  }
  const data = dataCells(page, columnLabels(page));
  for (const cell of cells) {
    for (const header of headers) {
      expect(overlaps(cell, header)).toBe(false);
    }
    for (const row of data) {
      expect(overlaps(cell, row)).toBe(false);
    }
  }
}

describe('flight packet PDF layout', () => {

  test('places the first data row strictly below the header row', () => {
    assertHeaderClearsFirstDataRow(layout.roster[0], columnLabels(layout.roster[0]));
    expect(layout.roster[0].texts.some((item) => item.text.startsWith('Abendroth'))).toBe(true);
    expect(layout.roster[0].texts.some((item) => item.text === '03D')).toBe(true);
  });

  test('keeps header labels inside their columns without mid-word wrapping', () => {
    for (const page of [layout.roster[0], layout.stops10[0]]) {
      const labels = columnLabels(page);
      for (const cell of headerCells(page, labels)) {
        expect(wrapsOnlyOnSpaces(cell)).toBe(true);
        for (const line of cell.lines) {
          expect(line.width).toBeLessThanOrEqual(cell.width + 0.5);
        }
      }
    }
  });

  test('spans the printable width and keeps column text inside the right margin', () => {
    for (const page of [layout.roster[0], layout.stops10[0]]) {
      const labels = columnLabels(page);
      const headers = headerCells(page, labels).slice().sort((a, b) => a.left - b.left);
      const right = headers[headers.length - 1].left + headers[headers.length - 1].width;
      expect(Math.abs(headers[0].left - page.paddingLeft)).toBeLessThanOrEqual(2);
      expect(Math.abs(right - contentRight(page))).toBeLessThanOrEqual(2);
      for (const cell of [...headers, ...dataCells(page, labels)]) {
        expect(cell.left + cell.width).toBeLessThanOrEqual(contentRight(page) + 2);
        for (const line of cell.lines) {
          expect(cell.left + line.width).toBeLessThanOrEqual(contentRight(page) + 2);
        }
      }
      expect(page.texts.some((item) => item.text === '$')).toBe(false);
      const guardian = page.texts.find((item) => item.text === 'Guardian First');
      const firstStop = page.texts.find((item) => item.text === 'IAD');
      expect(Math.abs(guardian.left + guardian.width - firstStop.left)).toBeLessThanOrEqual(1.5);
    }
  });

  test('spreads the info block across the page and leaves write-in space', () => {
    const page = layout.roster[0];
    const fields = INFO_LABELS.map((label) => page.texts.find((item) => item.text.startsWith(label)));
    expect(fields.every(Boolean)).toBe(true);
    const lefts = fields.map((field) => field.left);
    expect(Math.max(...lefts) - Math.min(...lefts)).toBeGreaterThan(120);
    const top = Math.min(...fields.map((field) => field.top));
    const bottom = Math.max(...fields.map((field) => field.top + field.height));
    expect(bottom - top).toBeLessThanOrEqual(70);
    for (const label of ['Bus Driver Name:', 'Return time:']) {
      const field = fields.find((item) => item.text.startsWith(label));
      expect(field.height).toBeGreaterThanOrEqual(14);
    }
  });

  test('repeats the header row on the next roster page without overlapping the first data row', () => {
    expect(layout.roster.length).toBeGreaterThan(1);
    assertHeaderClearsFirstDataRow(layout.roster[1], columnLabels(layout.roster[1]));
    assertReturnTimeRow(layout.roster[1]);
  });

  test('places a Return Time write-in row above the stop headers only', () => {
    assertReturnTimeRow(layout.roster[0]);
    assertReturnTimeRow(layout.stops10[0]);
  });

  test('omits the tip column and the Return Time row when the roster has no stops', () => {
    const page = layout.stops0[0];
    expect(page.texts.some((item) => item.text === '$')).toBe(false);
    expect(page.texts.some((item) => item.text === 'Return Time')).toBe(false);
    expect((page.cells || []).some((item) => item.text === 'Return Time')).toBe(false);
  });

  test('repeats the bus title on the second roster page', () => {
    expect(layout.roster.length).toBeGreaterThan(1);
    const page = layout.roster[1];
    expect(page.texts.some((item) => item.text.includes('Nov 2026'))).toBe(true);
    expect(page.texts.some((item) => item.text.includes('Alpha Red'))).toBe(true);
  });

  /**
   * Expected fix: wrap or clip the header to the stop column.
   * Widening every stop column to fit 16 unwrapped Helvetica-Bold 6pt
   * characters (~53pt) would take about 530pt for 10 stops and leave too
   * little for the name columns this packet already requires.
   * Shrinking the shared header to about 4pt would be hard to read on paper.
   * The label stays 6pt in the current column; its ink must not enter the next one.
   */
  test('keeps a 16-character no-space stop header inside its own column', () => {
    expect('NATIONALAIRSPACE').toHaveLength(16);
    expect('NATIONALAIRSPACE').not.toMatch(/\s/);

    const page = layout.longStop[0];
    const cell = page.texts.find((item) => item.text.replace(/[\s-]/g, '').includes('NATIONALAIRSPACE'));
    const neighbor = page.texts.find((item) => item.text === 'ANC');

    expect(cell).toBeTruthy();
    expect(neighbor).toBeTruthy();
    expect(cell.left).toBeLessThan(neighbor.left);
    expect(cell.left + cell.width).toBeLessThanOrEqual(neighbor.left + 0.5);
    expect(overlaps(cell, neighbor)).toBe(false);
    expect(cell.lines.length).toBeGreaterThan(0);
    for (const line of cell.lines) {
      expect(line.width).toBeLessThanOrEqual(cell.width + 0.5);
      expect(cell.left + line.width).toBeLessThanOrEqual(neighbor.left + 0.5);
    }
  });
});
