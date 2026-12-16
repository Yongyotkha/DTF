import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Local D: drive — native FS watchers (no --poll; poll was hanging rebuilds).
 * Cap workers at 2 to avoid esbuild deadlock on Windows.
 * NG_HMR_CSTYLES: Angular disables component-style HMR unless this is set — without it
 * every .css edit does a full multi-minute rebuild.
 * NG_BUILD_TYPE_CHECK=0: skip full-program typecheck on each rebuild (UI iteration).
 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(
  process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local'),
  'dft-ng-cache',
);

mkdirSync(cacheDir, { recursive: true });

process.env.NG_BUILD_MAX_WORKERS = process.env.NG_BUILD_MAX_WORKERS || '2';
process.env.NG_HMR_CSTYLES = process.env.NG_HMR_CSTYLES || '1';
process.env.NG_BUILD_TYPE_CHECK = process.env.NG_BUILD_TYPE_CHECK || '0';

const ng = path.join(root, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const child = spawn(
  process.execPath,
  [ng, 'serve', '--live-reload', '--hmr', '--port=4200'],
  {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      NG_CLI_ANALYTICS: 'false',
    },
  },
);

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
