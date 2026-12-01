import React from 'react';
import { pdf } from '@react-pdf/renderer';

import { FlightPacketDocument } from '@/components/main/reports/flight-packet-document';

const STOPS_6 = ['IAD', 'ANC', 'TBD', 'MARINES', 'L/K/V', 'FDR/MLK'];
const STOPS_10 = [...STOPS_6, 'DCA', 'BWI', 'ORF', 'KAF'];
// 16 characters, no spaces or punctuation, so the header has no wrap point.
const STOPS_10_LONG = ['NATIONALAIRSPACE', ...STOPS_10.slice(1)];

function rosterColumns(stops) {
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
    ...stops.map((label, index) => ({ id: `stop_${index + 1}`, label })),
  ];
}

function dataRow(index) {
  return {
    kind: 'pair',
    mismatch: index === 0,
    conflict: 'WW2',
    branch: 'Army',
    seat: index === 0 ? '03D' : `${index + 1}A`,
    medLevel: '1',
    veteranLast: index === 0 ? 'Abendroth' : `Last${index}`,
    veteranFirst: 'Example',
    guardianLast: 'Parker',
    guardianFirst: 'Quinn',
    tip: '',
  };
}

function busModel(stops, rowCount) {
  return {
    meta: {
      flightDate: '2026-11-07',
      flightName: 'Nov 2026',
      bus: 'Alpha1',
      busLabel: 'Alpha Red',
      company: 'North Bus Co',
      color: 'Red',
      stops,
      busCaptain: 'Casey Example',
      busDriver: '',
      returnTime: '',
    },
    dateLabel: 'Nov 07, 2026',
    cellBusLabel: 'ALPHA RED',
    mismatchLegend: '* Bus mismatch',
    rosterColumns: rosterColumns(stops),
    rosterRows: Array.from({ length: rowCount }, (_, index) => dataRow(index)),
    crew: { rows: [{ position: 'Medical Team', last: 'Example', first: 'Pat' }] },
    cell: {
      columns: [
        { id: 'seat', label: 'Seat' },
        { id: 'last', label: 'Guardian Last' },
        { id: 'cellPhone', label: 'Cell number' },
      ],
      rows: [{ seat: '03D', last: 'Parker', cellPhone: '555-0100' }],
    },
  };
}

function textValue(node) {
  if (typeof node?.value === 'string') return node.value;
  return (node?.children || [])
    .map((child) => (typeof child?.value === 'string' ? child.value : textValue(child)))
    .join('');
}

function walk(node, origin, texts, cells) {
  if (!node?.box) return;
  const left = origin.left + (node.box.left || 0);
  const top = origin.top + (node.box.top || 0);
  const value = textValue(node).trim();
  const isText = node.type === 'TEXT';
  if (isText) {
    const item = {
      text: value,
      left,
      top,
      width: node.box.width || 0,
      height: node.box.height || 0,
      lines: (node.lines || []).map((line) => ({
        text: String(line.string || '').trim(),
        width: line.box?.width || 0,
      })),
    };
    cells.push(item);
    if (value) texts.push(item);
  }
  const next = { left, top };
  for (const child of node.children || []) walk(child, next, texts, cells);
}

async function layoutFor(model) {
  globalThis.__PDF_LAYOUT__ = null;
  const stream = await pdf(<FlightPacketDocument model={model} />).toBuffer();
  if (stream && typeof stream.resume === 'function') {
    await new Promise((resolve, reject) => {
      stream.on('end', resolve);
      stream.on('error', reject);
      stream.resume();
    });
  }
  const root = globalThis.__PDF_LAYOUT__;
  return (root?.children || []).map((page) => {
    const texts = [];
    const cells = [];
    walk(page, { left: 0, top: 0 }, texts, cells);
    const paddingLeft = page.style?.paddingLeft ?? page.style?.paddingHorizontal ?? 0;
    const paddingRight = page.style?.paddingRight ?? page.style?.paddingHorizontal ?? 0;
    return {
      width: page.box?.width || 0,
      height: page.box?.height || 0,
      paddingLeft,
      paddingRight,
      texts,
      cells,
    };
  });
}

const roster = await layoutFor({
  banner: ['Example is paired on two buses'],
  buses: [busModel(STOPS_6, 40)],
});
const stops10 = await layoutFor({
  banner: [],
  buses: [busModel(STOPS_10, 4)],
});
const stops0 = await layoutFor({
  banner: [],
  buses: [busModel([], 2)],
});
const longStop = await layoutFor({
  banner: [],
  buses: [busModel(STOPS_10_LONG, 4)],
});

process.stdout.write(`${JSON.stringify({ roster, stops10, stops0, longStop })}\n`);
