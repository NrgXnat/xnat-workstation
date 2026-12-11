# Annotation tools: developer notes

The reference for users, every tool, mode and operation with its tooltip and controls, is
chapter 15 of the user guide: [Tool reference](user-guide/15-tool-reference.md). Its tables are
generated from the tool catalog, `src/renderer/components/annotations/toolCatalog.tsx`, by
`src/renderer/components/annotations/__tests__/toolReference.test.ts`, which fails whenever they
differ from the catalog. After changing a tool, a mode or an operation, regenerate them:

```bash
UPDATE_DOCS=1 npx vitest run src/renderer/components/annotations/__tests__/toolReference.test.ts
```

`toolCatalog.test` enforces the rules the tables depend on: labels and icons unique across the
whole catalog, no tooltip that merely repeats its label, a hotkey advertised if and only if
`defaultHotkeyMap` defines one, and every declared control renderable.

This file keeps the implementation notes behind two parts of that chapter: the cursors, and the
add/erase mode.

## Cursors

Segmentation tools are named here by their former names; *Segmentation tools behind the
families* above gives each one's family and modes.

| Tool group | Cursor |
|---|---|
| Brush family (Brush, Eraser, Threshold, and the sphere variants) | Cornerstone's circle, sized to the brush radius |
| Dyn. Thresh | Two rings — brush radius plus the sampling radius it will read |
| Scissors, Rectangle Threshold, Circle Threshold, Region, Contour Fill | `crosshair` |
| Paint Fill | `cell` |
| Select | `pointer` |
| Region+ | its own, as live feedback: `copy` when it can proceed, `not-allowed` when its seed heuristic is unsatisfied, `wait` while computing |

The app owns the viewport cursor and re-asserts the active tool's on every pointer move.
That is not tidiness: Region+ debounces its seed evaluation behind a timer with no mode
guard, so it used to write `not-allowed` some hundreds of milliseconds after the user had
already switched to a tool that worked. The timer is now cancelled when the tool is left.

Two other cursor defects fixed at the same time:

- Every brush variant is the same Cornerstone `BrushTool` — only the strategy differs — so
  Cornerstone's clear-on-deactivate never fired between them and a Brush→Sph. Brush switch
  left two cursor circles on screen.
- Leaving Dyn. Thresh did not clear `dynamicRadiusInCanvas`, and the cursor composition
  draws its second ring whenever that value is set, so every later brush kept showing it.

`annotations/tool-cursor` and `annotations/tool-controls` pin all of the above.

## Add/remove mode

The three shape tools (Circle, Rectangle, Sphere) are Cornerstone's *scissors* tools. Each
registers exactly two strategies:

| Strategy | Available | Notes |
|---|---|---|
| `FILL_INSIDE` | yes (default) | voxels inside the shape join the active segment |
| `ERASE_INSIDE` | yes | voxels inside the shape are removed from it |
| `FILL_OUTSIDE` | **no** | `fillOutsideCircle` / `fillOutsideSphere` throw `'Not yet implemented'`; no rectangle version exists |
| `ERASE_OUTSIDE` | **no** | `eraseOutsideRectangle` exists but ignores its own `inside` flag and erases *inside*; circle and sphere have no version |

So add/remove is the whole of the choice. The same is true of the brush: `Brush` and the
former `Eraser` were one Cornerstone `BrushTool` with `FILL_INSIDE_CIRCLE` or
`ERASE_INSIDE_CIRCLE`, exactly as the shape tools are one scissors tool apiece.

Because it is a property of the edit rather than a kind of tool, it is **one shared
`Mode` toggle** in the context toolbox — not a doubled set of buttons — persisted in
Settings (`annotation.scissors.defaultStrategy`, whose key keeps its historical name).
Holding **Shift** inverts it for the duration of the press, the `e` hotkey toggles it for
whichever tool is active, and the cursor follows in both cases.

The toolbox toggle shows the **effective** mode, not the stored preference, so it can
never disagree with what a stroke will do. Shift state is read from `shiftKey` on every
keyboard event and cleared on window blur, rather than latched on Shift press/release:
losing the window while Shift is held means the keyup is never delivered, and a latch
stayed inverted forever — the app then filled while the toggle read "Erase".

Creating an annotation does **not** open the name editor. It used to, and the editor
called `.focus()` + `.select()`, pulling the keyboard into the side panel so viewport
shortcuts typed into the label. Rename is double-click (or the kebab).

The separate **Eraser** and **Sph. Eraser** tools were retired into this mode.

The threshold family (`Threshold`, `Sph. Thresh`, `Dyn. Thresh`) is **fill-only** and does
not show the toggle: Cornerstone ships `THRESHOLD_INSIDE_*` with no erase counterpart.

### Cursors

One function (`cursorSpecFor`) decides the pointer per (tool, mode), and it names every
cursor **exactly**:

| Tool | Fill | Erase |
|---|---|---|
| Brush, Sph. Brush, Circle, Rectangle, Sphere | `XnatEditFill` | `XnatEditErase` |
| Threshold, Sph. Thresh, Dyn. Thresh | `crosshair` | — (fill-only) |
| Paint Fill / Region / Rectangle Threshold / Circle Threshold / Contour Fill / Select | `cell` / `crosshair` / `crosshair` / `crosshair` / `crosshair` / `pointer` | — |

`XnatEditFill` and `XnatEditErase` are a **matched pair we register ourselves**. Mixing a
CSS keyword for one mode with a shipped SVG cursor for the other made the pointer change
size, style AND hotspot as the mode flipped. `registerCursor` extends a BASE that fixes
iconSize 16, a 16×16 viewBox, a (8,8) mousePoint and a shared crosshair pointer group, so
the two are pixel-identical apart from the mark — a plus for fill, a minus for erase.
One pair serves every edit-mode tool: the toolbox already says which tool is active, so
the pointer's job is position and mode.

**`registerCursor` does not record the name on the descriptor**, and `createSVGIconUrl`
then stamps every such cursor's blob fragment as `#unknown-pointer` — which would make two
registered cursors indistinguishable from the DOM and hide a regression that swapped them.
We set `CursorSVG[name].name` after registering.

Two rules this exists to enforce, both learned from real bugs:

- **Never resolve a cursor as `${tool}.${strategy}`.** Cornerstone's `_getCursor` tries
  that, then falls back to `${tool}`, then to `default`, and it registers the
  per-strategy variants lazily — so the same state resolves differently depending on what
  ran before. Measured: the first Circle selection gave `CircleScissor`, a later
  identical one gave `CircleScissor.FILL_INSIDE`, and Sphere gave the OS arrow.
- **One writer.** A CSS map and an edit-mode writer once fought; the CSS one re-asserted
  on every mousemove and wiped the other, so erase showed the arrow except while Shift
  was held (which emits no mousemove).

The brush's own SVG ring shows RADIUS, not mode — Cornerstone dashes it off what lies
under the pointer, not off the active strategy — so it cannot serve as the indicator.

`Region+` is the only tool exempt from the authority: its cursor IS its state
(copy / not-allowed / wait). It therefore shows the OS arrow when idle.

Every combination is pinned in `e2e/specs/annotations/cursor-matrix.e2e.ts`.

Two Cornerstone quirks the cursor mapping has to absorb: there is a
`CircleScissor.ERASE_OUTSIDE` cursor SVG but no `ERASE_INSIDE` one, and `SphereScissor`
ships no cursor family at all (it borrows the circle's). See `scissorCursorFor` in
`unifiedToolService.ts`.
