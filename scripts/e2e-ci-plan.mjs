#!/usr/bin/env node
/**
 * Which E2E specs a CI run takes, and how they are split across runners (.github/workflows/e2e.yml).
 *
 *   node scripts/e2e-ci-plan.mjs full                  # the whole offline suite
 *   node scripts/e2e-ci-plan.mjs changed --base <sha>  # the specs test:changed picks for the diff
 *
 * Prints `matrix=<json>` and `count=<n>` lines for $GITHUB_OUTPUT. The matrix is a list of
 * { shard, of, files }: each runner gets the spec files named in `files`.
 *
 * Only the offline `app` project is planned: CI never runs the sweep (release:check does) or the
 * live specs (they need XNAT credentials), so test:changed's picks from those folders are dropped.
 *
 * Shards are dealt round-robin over the sorted files. Playwright's own --shard cuts the list into
 * contiguous runs, so a folder of heavy specs landed on one runner: 25.5 min against 11.8 for the
 * lightest, on the same build. Dealing spreads every folder across all runners.
 */
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const mode = args[0];
const valueOf = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };

const SPECS = 'e2e/specs';
/** The `app` project: every spec except smoke (it runs first, as a dependency), sweep and auth. */
const inApp = (f) => f.startsWith(`${SPECS}/`) && f.endsWith('.e2e.ts') && !/^e2e\/specs\/(smoke|sweep|auth)\//.test(f);
const allApp = () => fs.readdirSync(path.join(root, SPECS), { recursive: true }).map(String)
  .map((f) => `${SPECS}/${f.split(path.sep).join('/')}`).filter(inApp);

let files;
if (mode === 'full') {
  files = allApp();
} else if (mode === 'changed') {
  const base = valueOf('--base');
  if (!base) throw new Error('changed: --base <sha> is required');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-plan-')), 'plan.json');
  execFileSync('node', ['scripts/test-changed.mjs', '--base', base, '--head', 'HEAD', '--list-out', out], { cwd: root, stdio: ['ignore', 2, 'inherit'] });
  const plan = JSON.parse(fs.readFileSync(out, 'utf8'));
  files = plan.harness ? allApp() : plan.specs.filter(inApp);
} else {
  throw new Error('usage: e2e-ci-plan.mjs full | changed --base <sha>');
}

files = [...new Set(files)].sort();
// The full suite on four runners; a smaller pick on one runner per ten specs, up to four.
const of = mode === 'full' ? 4 : Math.min(4, Math.ceil(files.length / 10));
const matrix = Array.from({ length: of }, (_, i) => ({
  shard: i + 1,
  of,
  files: files.filter((_, j) => j % of === i).join(' '),
}));
console.log(`matrix=${JSON.stringify(matrix)}`);
console.log(`count=${files.length}`);
