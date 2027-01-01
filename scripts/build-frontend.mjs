import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontend = path.join(root, 'frontend');
const site = path.join(frontend, 'site');

await rm(site, { recursive: true, force: true });
await mkdir(site, { recursive: true });

await build({
  absWorkingDir: root,
  entryPoints: [path.join(frontend, 'src', 'main.js')],
  outfile: path.join(site, 'app.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  minify: false,
  sourcemap: false,
  legalComments: 'none',
  logLevel: 'info',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [
    {
      name: 'browser-node-stub',
      setup(b) {
        // The Zama SDK's WASM base-URL helper has a Node-only require('node:url') branch that is
        // never taken in a browser; keep it external so esbuild does not try to polyfill it.
        b.onResolve({ filter: /^node:/ }, (args) => ({ path: args.path, external: true }));
      },
    },
  ],
});

await cp(path.join(frontend, 'index.html'), path.join(site, 'index.html'));
await cp(path.join(frontend, 'src', 'styles.css'), path.join(site, 'styles.css'));

console.log('Built static frontend into frontend/site');
