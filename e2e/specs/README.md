# E2E specs — layout and naming

Playwright specs for the Electron app, grouped by **the question you are trying to answer**.
Run with `npm run test:e2e` (see [Running](#running) for the offline/live split).

## Directories

| Directory | Holds | Ask it when |
|---|---|---|
| `smoke/` | Electron launch + WebGL2 context | "Is the harness even alive?" |
| `auth/` | XNAT login, browser navigation | "Can we reach the server?" |
| `viewport/` | Layouts, MPR, selection, overlays, scrolling, orientation | "Is it rendered/arranged right?" |
| `tools/` | Tool group, routing, bindings, drawing, undo | "Does the tool do anything?" |
| `annotations/` | Panel, containers/members, selection, approval, metrics | "Does the panel reflect it?" |
| `transport/` | Fixture + DICOM load, SEG/RTSTRUCT/SR round trips, autosave, conflict, scan-click reload | "Did the data survive the trip?" |
| `links/` | `xnat-workstation://` links: validation, the unknown-server prompt, sign-in handoff | "Does a link from a web page do the right thing?" |

Nothing lives at the top level. A new spec goes in exactly one of these.

## Naming rules

1. **No numeric prefixes.** Run order is declared in `playwright.config.ts` (see below), never
   inferred from a filename sort. The old `NN-` scheme encoded *when a spec was written*, which
   scattered related specs (measurement tests once sat at 34, 55, 56, 60, 61, 62, 71, 79) and
   eventually collided — two files were both numbered `61`.
2. **`<subject>-<behaviour>.e2e.ts`**, kebab-case. `threshold-brush.e2e.ts`,
   `measurement-row-highlight.e2e.ts`. The directory supplies the context, so don't repeat it:
   inside `annotations/` a file is `selection.e2e.ts`, not `annotations-selection.e2e.ts`.
3. **No `-signal-NN` suffix.** Acceptance-signal IDs belong in the `test()` title — a file often
   covers several, and titles show up in the HTML report. Traceability is unaffected:
   `grep -rn "signal 29" e2e/` still finds everything, and finds it more precisely.
4. **Drop `unified-`.** The unified viewport path has been the only path since P1.8d, so the
   word distinguishes nothing.

## Multi-viewport specs: cover the SAME scan, not only different ones

A multi-viewport spec that only ever loads **different** series into the two panels cannot
see a whole class of bug, and three shipped that way: a container hidden from a viewport
showing its own scan, a contour drawn from the second viewport silently discarded, and
"same scan" being decided by an XNAT scan id that is empty for local imports and unset on
MPR panels. Every one of them is invisible when the panels hold different series, because
then the container genuinely does belong to only one of them.

So when a change touches viewport scoping, attachment, or annotation identity, cover both:

| Case | Helper | What it can catch |
|---|---|---|
| Different series per panel | `loadTwoSeries(page, 'cross-for-ct-mr', …)` (different FoR) or `'mr-t1-t2-sameexam'` (same FoR, sibling series) | Eligibility, dimming, the cross-panel pill, read-only siblings |
| **Same series in both panels** | `loadSameSeriesTwice(page, 'ct-axial-300', 'slice')` | Viewport-dependent annotations, duplicate containers, strokes that go nowhere |
| **Same volume, several orientations** | `setLayoutPreset('mpr-2x2')` | Anything that scopes per plane rather than per volume |

`annotations/same-scan-viewport-parity` is the worked example, including the two container
kinds (Structure, Measurement) that take different attach paths from SEG.

Two traps that made earlier versions of those specs pass while the app was broken:

- **Asserting only "exactly one container" passes when the stroke does nothing.** Assert
  that the edit *landed* as well — voxel count, contour count — or a no-op reads as success.
- **Different frames of reference can make a spec vacuous.** The labelmap volume is not
  shared, so a stroke on the second viewport has nothing to write into whatever the code
  does. Check by deleting the mechanism you think you are testing and confirming the spec
  goes red.

## Run order

Declared as Playwright **projects** in `playwright.config.ts`:

```
smoke ──┬── app    (the offline suite; no credentials)
        ├── sweep  (every tool and operation in every orientation; offline)
        └── auth   (live XNAT)
```

`dependencies: ['smoke']` means a launch/WebGL2 failure stops the dependent projects outright,
rather than letting 90 specs fail one at a time.

The suite does **not** depend on execution order. The autouse `resetState` fixture in
[`../fixtures/electron-app.ts`](../fixtures/electron-app.ts) reloads the renderer before every
test, rebuilding Cornerstone, the tool group and every Zustand store — so a spec must pass on
its own, in any order. If a spec only passes after some other spec, that is a bug in the spec.

## Running

```bash
npm run test:changed       # what changed: lint, typecheck, related unit tests, matching E2E specs
npm run test:e2e:offline   # smoke + app — the offline suite without the sweep (~18 min)
npm run test:e2e:sweep     # smoke + sweep — every tool and operation in every orientation (~30 min)
npm run test:e2e:live      # smoke + auth — read-only against XNAT_URL in .env.e2e; needs current credentials
npm run test:e2e:release   # smoke + app + sweep — before a release
npm run test:e2e           # everything, live included
```

Which to run when is in [CLAUDE.md](../../CLAUDE.md), "Testing: what to run when": the specs
for what changed by default; the whole suite before a release, not after every change.

Full runs need `--max-failures=0`; the config sets `maxFailures: 1` so ordinary runs stop at the
first failure. Use the `list` reporter rather than `json`.

The app must be **built** first — the fixture launches `dist/main/main/index.js`, not the dev
server, so source edits are invisible to E2E until `npm run build`.

## Live-server settings

The `auth` specs (`npm run test:e2e:live`) read their server and test data from `.env.e2e` at
the repository root. That file is git-ignored (`.env.*`) and must stay that way — never commit
it, and never put real values in a tracked file. The offline specs don't need it.

```bash
# .env.e2e — placeholders; use your own values
XNAT_URL=https://xnat.example.org
XNAT_USER=your-username          # or, on an SSO-only server, an alias token's alias
XNAT_PASSWORD=your-password      # or the alias token's secret
XNAT_USERNAME=                   # set only when the two above are an alias token: the account name
XNAT_TEST_PROJECT=PROJECT_ID
XNAT_TEST_SUBJECT=SUBJECT_ID
XNAT_TEST_SESSION=SESSION_ID     # needs at least one SEG, RTSTRUCT or SR scan
XNAT_TEST_SCAN=                  # optional
```

- An alias token is issued at `<server>/data/services/tokens/issue` while signed in, and
  expires; a 401 from the live specs usually means it needs reissuing. With a token, the spec
  that types into the server's own login page skips (a token cannot fill it).
- The test project also needs a second image session (`extension-xnat` switches to it). The
  specs fail with a setup message when the data is missing, rather than skipping.
- The live specs are read-only: nothing is written to the server.

## Waiting, and a clean app

CI runs these specs on machines with no GPU, several times slower than a laptop. A spec that
guesses how long something takes fails there.

- **Wait for the app, not the clock.** After an action whose effect arrives later (a stroke, a
  load, scrolling, an operation, a save), call `waitForIdle(page)` from `helpers/idle.ts`. The app
  reports what it is still doing (`src/renderer/lib/e2e/pendingWork.ts`: queued renders, image
  and volume loads, compute jobs, saves), and the wait ends once nothing has been pending for a
  few frames. If it times out, it fails with the list of what never finished. Do not add
  `page.waitForTimeout` for this. A fixed pause is a guess, and the guesses ran short on CI.
  `loadFixture` and the other load helpers already end with this wait.
- **Read once.** Keep the value a poll returned; do not read it again after the poll. A second
  read of a canvas or an outline can land mid-redraw and come back null.
- **Every test starts clean.** One app serves a whole run or shard. Before each test the fixture
  clears the renderer's storage (settings, remembered choices) and the profile's backups and
  checkpoints, then reloads the renderer (`resetState` in `fixtures/electron-app.ts`). A spec does
  not need to undo its settings, and must not rely on another spec's.

## E2E and CI

[`e2e.yml`](../../.github/workflows/e2e.yml) runs offline specs (smoke + app) on runners with no
GPU: Xvfb is the display and SwiftShader gives WebGL2 and WebGPU. It is not a required check.

- **Pull requests and `codex/**` pushes** run only the specs the change touches: the same choice
  `npm run test:changed` makes (by name, area and content), planned by
  [`scripts/e2e-ci-plan.mjs`](../../scripts/e2e-ci-plan.mjs). Up to ten specs take one runner,
  more take up to four. A docs-only change, or one no spec covers, runs nothing. A change to the
  E2E harness, dependencies, the test setup or the workflows runs the whole suite.
- **The whole suite** runs nightly on `main` and by hand (Actions › E2E › Run workflow), on four
  runners. Spec files are dealt round-robin across them, so no runner gets a whole folder of
  heavy specs (Playwright's own `--shard` cut the list into contiguous runs: 25.5 min on one
  runner against 11.8 on another). It no longer runs on every push to `main`: the pull request
  already ran what the change touches.

On CI a failed test is retried once (`retries` in `playwright.config.ts`, when `CI` is set). One
that passes on the retry is reported as **flaky**, apart from the failures, and does not fail the
run; one that fails twice does. A flaky test is still a bug in the test — usually a guess at when
the app has finished — and the nightly run's flaky list is the place to find them. Locally and
against a live server there are no retries.

The mock XNAT transport (`installMockXnatTransport`) has autosave **off** unless a spec asks for
`{ autosave: true }`: its 10-second timer saves on its own schedule, and a spec that does not test
autosave should not race it.

Three things stay out of it:

- **the sweep** (~30 min): `npm run test:e2e:sweep` when `test:changed` says so, and before a release;
- **the live specs**: they need XNAT credentials, which stay off GitHub;
- **specs tagged `@webgpu`**: they use Region, whose grow-cut needs a 1.99 GB GPU buffer.
  SwiftShader's WebGPU allows 1 GB, so the app rightly turns Region off on a runner. Tag a new
  test `{ tag: '@webgpu' }` when it needs Region or Region+; it then runs only on a machine with
  a GPU (release:check).

To run as CI does on a Linux machine without a GPU (needs `xvfb`, and `dicom3tools` for the SEG
export check):

```bash
DCIODVFY_BIN=/usr/bin/dciodvfy E2E_ELECTRON_ARGS="--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-unsafe-webgpu --use-webgpu-adapter=swiftshader" xvfb-run -a -s "-screen 0 1920x1080x24" npx playwright test --project=smoke --project=app --grep-invert @webgpu --max-failures=0
```

| Stage | CI does | You run by hand |
|---|---|---|
| Pull request (or a `codex/**` push) | Only what the change can affect: nothing for docs-only changes; otherwise lint, typecheck and the unit tests related to the changed files, plus the DICOM compliance suites and the build when their inputs changed. `e2e.yml`: the specs the change touches (the whole suite when the harness, dependencies or workflows changed) | `npm run test:changed` — the E2E specs for what changed, before pushing (and the sweep or the live specs when it says they are worth a run) |
| Push to `main` | Everything: lint, notices, typecheck, the full unit suite, build | — |
| Nightly, or by hand | `e2e.yml`: the whole offline suite on four runners | — |
| Release | [`release.yml`](../../.github/workflows/release.yml) re-runs the full checks (`verify`), then waits for a sign-off on the `release` environment before packaging | Before tagging: `npm run release:check` — `test:e2e:release` (smoke + app + sweep, `@webgpu` included), `npm run test:e2e:live`, and `npm run test:edition` (the packaged app) |

## Related

- Acceptance signals (the §G list in `docs/multiviewport-annotation-requirements.md`) are traced
  by name: `grep -rni "signal 29" e2e/specs` finds the specs for signal 29. The expected-red
  `e2e/signals/` suite that seeded them was removed on 2026-11-06 — its 34 tests only checked
  that a proposed entry point existed, by test ids the rebuilt panel never adopted, so they could
  not pass and tested no behaviour. Signals 9–12 and 36 (A2b/A2c) were withdrawn and 18 retired.
  These have no spec that names them: 2, 4, 5, 8, 15, 16, 19, 20, 28, 33, 34. Likely covered by
  `same-scan-viewport-parity` (2), `voxel-tools-lock` / `locked-operations` (4), `approval-lock`
  (19), `undo-active-container` (28) and `selection` (33) — name the signal in those tests when
  confirmed. **Unconfirmed: 5, 8, 15, 16, 20, 34** — check each has a spec, or write one.
- `e2e/helpers/`, `e2e/fixtures/`, `e2e/pages/` — shared setup; imported as `../../<dir>/…`.
