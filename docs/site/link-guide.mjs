// Makes ./guide point at ../user-guide, so VitePress renders the guide in place while every
// import resolves from this package's node_modules (config.mts sets preserveSymlinks).
// A junction on Windows, which needs no special rights; a symlink elsewhere.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const link = path.join(here, 'guide');
const target = path.resolve(here, '..', 'user-guide');
try {
  if (fs.realpathSync(link) === fs.realpathSync(target)) process.exit(0);
  fs.rmSync(link, { recursive: false, force: true });
} catch { /* no link yet */ }
fs.symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
console.log(`[link-guide] ${path.relative(here, link)} -> ${target}`);
