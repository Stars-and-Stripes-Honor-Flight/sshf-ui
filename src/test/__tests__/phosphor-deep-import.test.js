/* eslint-disable testing-library/no-node-access -- asserts real Phosphor SVG path geometry */
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { Headset } from '@phosphor-icons/react/dist/ssr/Headset';
import { X } from '@phosphor-icons/react/dist/ssr/X';
import { render } from '@testing-library/react';

function walkSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(fullPath, out);
    } else if (/\.(js|jsx|mjs)$/.test(entry.name)) {
      out.push(fullPath);
    }
  }
  return out;
}

function svgPathSignature(container) {
  const svg = container.querySelector('svg');
  if (!svg) {
    return '';
  }
  return [...svg.querySelectorAll('path')].map((node) => node.getAttribute('d')).join('\n');
}

describe('Phosphor icon deep imports', () => {
  test('renders real SVG path geometry from individual SSR icon imports', () => {
    const { unmount } = render(<Headset weight="bold" />);
    const headsetSig = svgPathSignature(document.body);
    unmount();

    render(<X weight="regular" />);
    const closeSig = svgPathSignature(document.body);

    expect(headsetSig.length).toBeGreaterThan(20);
    expect(closeSig.length).toBeGreaterThan(20);
    expect(headsetSig).not.toBe(closeSig);
  });

  test('resolves individual Phosphor SSR .mjs module rather than monolithic dist/index.cjs', () => {
    const resolved = require.resolve('@phosphor-icons/react/dist/ssr/Headset');
    expect(resolved).toMatch(/dist[\\/]ssr[\\/]Headset\.mjs$/);
    expect(resolved).not.toMatch(/dist[\\/]index\.cjs$/);
  });

  test('src contains no root barrel imports for @phosphor-icons/react or @mui/material', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const barrelOffenders = [];
    const barrelPattern = /from\s+['"](@phosphor-icons\/react|@phosphor-icons\/react\/dist\/ssr|@mui\/material)['"]/;

    for (const filePath of walkSourceFiles(srcRoot)) {
      const content = fs.readFileSync(filePath, 'utf8');
      const match = content.match(barrelPattern);
      if (match) {
        barrelOffenders.push({
          file: path.relative(process.cwd(), filePath),
          specifier: match[1],
        });
      }
    }

    expect(barrelOffenders).toEqual([]);
  });
});
