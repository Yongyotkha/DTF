import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Project lives on local D: — use native watchers + parallel workers (OneDrive poll mode removed). */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local'), 'dft-ng-cache');

mkdirSync(cacheDir, { recursive: true });

const workers = Math.max(1, Math.min(4, cpus().length || 2));
process.env.NG_BUILD_MAX_WORKERS = process.env.NG_BUILD_MAX_WORKERS || String(workers);

const ng = path.join(root, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const child = spawn(
  process.execPath,
  [ng, 'serve', '--live-reload', '--port=4200'],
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
