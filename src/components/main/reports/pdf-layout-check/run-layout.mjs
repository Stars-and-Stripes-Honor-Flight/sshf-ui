import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import esbuild from 'esbuild';

import { nodeEsmInvokeArgs } from '../../flight/pdf-render-check/node-esm-args.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../');
const outfile = path.join(root, `tmp-flight-packet-layout-${process.pid}.mjs`);
const shim = path.join(here, 'document-shim.jsx');

await esbuild.build({
  entryPoints: [path.join(here, 'measure-flight-packet.jsx')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile,
  alias: { '@': path.join(root, 'src') },
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  external: ['@react-pdf/renderer', 'react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  plugins: [
    {
      name: 'wrap-react-pdf-document',
      setup(build) {
        build.onResolve({ filter: /^@react-pdf\/renderer$/ }, (args) => {
          if (args.importer === shim) return null;
          return { path: shim };
        });
      },
    },
  ],
});

const result = spawnSync(
  process.execPath,
  nodeEsmInvokeArgs(path.join(here, '../../flight/pdf-render-check/register-next-react.mjs'), outfile),
  { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
);
fs.rmSync(outfile, { force: true });

if (result.stdout) fs.writeSync(1, result.stdout);
if (result.stderr) fs.writeSync(2, result.stderr);
process.exit(result.status ?? 1);
