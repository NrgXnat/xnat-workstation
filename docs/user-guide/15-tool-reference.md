# 15. Tool reference

<!--
  For developers: the tables between the `generated` markers are written from the tool catalog
  (src/renderer/components/annotations/toolCatalog.tsx) by
  src/renderer/components/annotations/__tests__/toolReference.test.ts, which fails whenever they
  differ from it. After changing a tool, a mode or an operation, regenerate them:
    UPDATE_DOCS=1 npx vitest run src/renderer/components/annotations/__tests__/toolReference.test.ts
  Everything outside the markers is written by hand. Implementation notes on cursors and the
  add/erase mode: docs/annotation-tool-reference.md.
-->

Every annotation tool, mode and operation in one place, with the tooltip the app shows for it,
its keyboard shortcut and its controls. Chapter 8 explains how to use them; this chapter is for
looking something up.

**Controls** are what the options strip shows while the tool is active, and nothing else. A tool
that lists no control needs none.

## Tools and operations

<!-- generated:start -->

### Segmentation families

| Family | Tooltip | Modes |
|---|---|---|
| **Select** | Click a contour or painted region of the active member to select it (Shift adds); click empty image to clear. For copy and delete; never draws | — |
| **Brush** | Paint into the active segment: a 2D or 3D kernel, optionally limited to an intensity window, a window sampled from the click, or the tissue under the brush (B) | Kernel: 2D · 3D; Limit: None · Window · From click · Edges |
| **Fill** | Flood-fill the enclosed region under the cursor (F) | — |
| **Shape** | Drag a circle, rectangle or sphere; everything inside it is added to or removed from the segment, optionally only within an intensity window | Shape: Circle · Rectangle · Sphere; Limit: None · Window |
| **Contour** | Draw a boundary — freehand, spline or live wire — and the area it encloses joins the segment (O) | — |
| **Region** | Segment a structure in 3D with grow-cut: drag a circle across it, or click it once | Gesture: Drag · Click |
| **Trace** | Click a structure: the connected region of similar intensity is previewed; ⏎ adds it | — |

### Segmentation modes

| Family | Mode row | Mode | Tooltip |
|---|---|---|---|
| Brush | Kernel | **2D** | Paint on the slice on screen |
| Brush | Kernel | **3D** | Paint with a sphere: one stroke also reaches neighbouring slices (None and Window limits only) |
| Brush | Limit | **None** | Paint everything under the brush |
| Brush | Limit | **Window** | Paint only where intensity falls inside the window |
| Brush | Limit | **From click** | Paint within a window sampled from the voxel you click (2D only) |
| Brush | Limit | **Edges** | Paint only the tissue under the brush — it does not spill across boundaries (2D only) |
| Shape | Shape | **Circle** | Drag a circle on the slice |
| Shape | Shape | **Rectangle** | Drag a rectangle on the slice |
| Shape | Shape | **Sphere** | Drag a sphere: it reaches neighbouring slices (no window limit) |
| Shape | Limit | **None** | Everything inside the shape |
| Shape | Limit | **Window** | Only what falls inside the intensity window (circle or rectangle) |
| Region | Gesture | **Drag** | Drag a circle across the structure; it is segmented within that sphere |
| Region | Gesture | **Click** | Click the structure once |

### Segmentation tools behind the families

Each mode combination is one tool; its former name still finds it in ⌘K.

| Family | Modes | Former name | Tooltip | Controls |
|---|---|---|---|---|
| Select | — | **Select** | Click a contour or painted region of the active member to select it (Shift adds); click empty image to clear. For copy and delete; never draws | — |
| Brush | 2D · None | **Brush** | Add to or remove from the active segment on this slice; hold Shift to invert (B) | size (mm), Add / Erase |
| Brush | 3D · None | **Sph. Brush** | Add or remove with a 3D kernel — one stroke also reaches neighbouring slices; hold Shift to invert | size (mm), Add / Erase |
| Brush | 2D · Window | **Threshold** | Paint only where intensity falls inside the window | size (mm), intensity window |
| Brush | 3D · Window | **Sph. Thresh** | Paint with a 3D kernel, limited to the intensity window | size (mm), intensity window |
| Brush | 2D · From click | **Dyn. Thresh** | Paint within a window sampled from the voxel you click, not a preset one | size (mm), sample radius |
| Brush | 2D · Edges | **Smart Brush** | Paint only the tissue under the brush — it does not spill across boundaries | its own settings |
| Fill | — | **Paint Fill** | Flood-fill the enclosed region under the cursor (F) | — |
| Shape | Rectangle · None | **Rectangle** | Drag a rectangle; everything inside it is added to or removed from the segment (hold Shift to invert) | Add / Erase |
| Shape | Circle · None | **Circle** | Drag a circle; everything inside it is added to or removed from the segment (hold Shift to invert) | Add / Erase |
| Shape | Sphere · None | **Sphere** | Drag a sphere; everything inside it is added to or removed from the segment, across slices (hold Shift to invert) | Add / Erase |
| Shape | Rectangle · Window | **Rectangle Threshold** | Drag a rectangle; everything inside it within the intensity window joins the segment | intensity window |
| Shape | Circle · Window | **Circle Threshold** | Drag a circle; everything inside it within the intensity window joins the segment | intensity window |
| Contour | — | **Contour Fill** | Draw a boundary — freehand, spline or live wire — and the area it encloses joins the segment (O) | boundary settings (see *Spline and Live Wire*) |
| Region | Drag | **Region** | Drag a circle across a structure: it is segmented in 3D within that sphere (grow-cut) | size (mm) |
| Region | Click | **Region+** | Click a structure: it is segmented in 3D (one-click grow-cut) | size (mm) |
| Trace | — | **Level Trace** | Click a structure: the connected region of similar intensity is previewed; ⏎ adds it | its own settings |

### Structure tools

| Tool | Tooltip | Controls |
|---|---|---|
| **Freehand** | Trace a boundary freehand | — |
| **Spline** | Place points; a smooth curve is fitted through them | boundary settings (see *Spline and Live Wire*) |
| **Livewire** | Trace a boundary that snaps to the nearest image edge | boundary settings (see *Spline and Live Wire*) |
| **Sculptor** | Push or pull an existing boundary into shape | size (mm) |
| **Select** | Click a contour or painted region of the active member to select it (Shift adds); click empty image to clear. For copy and delete; never draws | — |

### Measurement tools

| Tool | Tooltip | Controls |
|---|---|---|
| **Length** | Measure a straight-line distance (L) | — |
| **Angle** | Measure the angle between two lines (A) | — |
| **Bidir.** | Measure a long axis and its perpendicular | — |
| **Ellipse** | Measure an elliptical region and its statistics | — |
| **Rectangle** | Measure a rectangular region and its statistics | — |
| **Circle** | Measure a circular region and its statistics | — |
| **Probe** | Read the intensity at a single point (D) | — |
| **Arrow** | Point at a feature and label it (T) | — |
| **Freehand ROI** | Measure a freehand region and its statistics | — |

### Segmentation operations

| Operation | Group | Tooltip |
|---|---|---|
| **Cleanup** | Clean | Fill holes, keep largest, remove specks and strays, smooth, open/close (X) |
| **Propagate** | Fill in | Grow the segment from the slice on screen into its neighbours, following the image |
| **Interpolate** | Fill in | Fill empty slices between painted ones: every gap, the slice on screen, or between anchors A and B |
| **Seeded segmentation** | Segment | Paint seeds of the segments and the Background, then solve in 3D: Fast GrowCut, Graph Cut or multi-label graph cut |
| **Region competition** | Segment | Let the segments and the Background compete for voxels by intensity and smoothness, starting from the segmentation as it is (a Chan-Vese active-contour method) |
| **3D QC** | Check | Check the segmentation in 3D beside the slice: surfaces, a component report with strays and specks, jump to and delete components, 3D scissor |

<!-- generated:end -->

## Segmentation toolbox

The Segmentation toolbox is a header band ("Segmentation tools", the local-backup status and
the **▭ ROI** toggle) over **one row of seven families**. A family with modes shows a row of
buttons per mode axis (Brush: Kernel × Limit; Shape: Shape × Limit; Region: Gesture); each
combination is one of the tools listed above, and the pressed buttons always
describe the active tool. Not every combination exists (3D + From click, 3D + Edges, Sphere +
Window): picking a value that cannot combine with the current ones selects the nearest tool
that has it. A family remembers its last mode, and hotkeys (B, F, O…) are unchanged — the
family and mode highlight follows the active tool. ⌘K / Ctrl+K finds any family, mode,
former tool name or operation by name.

Below the families is the **options strip**: the editing chip (the active segment and its
segmentation; clicking it scrolls the list to the row), then the active tool's essentials, then
**More ▾** with the rest (a dot on More when anything in it differs from its default). The
strip keeps one height whatever tool is active.

| Family | Essentials | Under More |
|---|---|---|
| Brush | Kernel · Limit · size · Add / Erase (when the mode has it) · the limit's one control (window range, sample radius, tolerance) | window preset, Smart Brush spacing |
| Shape | Shape · Limit · Add / Erase · window range (Limit = Window) | — |
| Region | Gesture · size | — |
| Trace | band · tolerance · edge guard · ROI limit | sample size, smoothing, growth, edge operator, polarity, simplify, round corners, the intensity guard, fill holes, stop at air |
| Contour | Boundary (Freehand · Spline · Live Wire, remembered) · that boundary's essentials (see *Spline and Live Wire*) | its advanced settings |

**Contour Fill** is one undo step and refuses a locked segment; **O** picks it, and pressed
again cycles the boundary. **Level Trace** previews read-only on a locked segment.

Moved out of the tool set:

- **ROI limit** — the **▭ ROI** toggle in the tools header band (✕ clears it once drawn). It
  confines Level Trace, Cleanup, Seeded segmentation's domain, Region competition, the modules
  and the contour Local ROI / Fit ROI; pressing it again returns to the tool used before.
- **Random Walker** — a method of Seeded segmentation (below).
- **Seg Bidir.** — **Measure segment axes** in the segment row's ⋮ menu.
- **Labelmap opacity** — the segmentation row's ⋮ menu.

The Structure toolbox, like the Segmentation one, keeps one height whatever tool is active.

## Segmentation operations

Operations are not tools. They open in the **operation drawer**, between the annotation list
and the tools, from its grouped **Operation** menu (Clean · Fill in · Segment · Check ·
Modules) or from ⌘K, and **stay open while tools change** — paint, then preview again. The
drawer's header band shows the target segment; **▾** collapses the operation to one line
without ending it or its preview; **✕** closes it (asking first, inline, if a preview is pending). If the segment
changes under a pending preview — a stroke, an undo — the preview is discarded and the
operation's status line says so. An operation runs on the
panel's active segment, over a **scope** — Slice (the one on screen) · Range (in the
viewport's own slice numbers; also draggable on the scrollbar's slice track) · Volume, ×
Active segment · All segments — and shows a **preview** before anything is written: added
voxels hatched in the segment's colour, removed voxels dimmed. **⏎** commits (one undo step
across every segment touched), **⎋** discards, hold **\\** to compare with the current mask.
A locked segment previews read-only. **X** opens (or expands) Cleanup.

**Cleanup** offers these, in its own picker:

| Cleanup operation | Group | What it does | Parameters |
|---|---|---|---|
| **Fill holes** | Clean | Fill enclosed empty regions | largest hole (mm², 0 = all) |
| **Keep largest** | Clean | Keep only the largest island per slice | also keep ≥ % of largest |
| **Remove speckles** | Clean | Remove islands below an area | min area (mm²) |
| **Remove strays** | Clean | Remove islands far from the largest | distance (mm), protect ≥ % |
| **Median smooth** | Clean | Majority vote | radius (px) |
| **Gaussian smooth** | Clean | Blur and re-threshold | σ (px), threshold |
| **Smooth edges** | Clean | Majority vote over a disc, repeated until stable | radius (mm) |
| **Morph open / close** | Clean | Erode→dilate / dilate→erode | radius (px) |
| **Anisotropic diffusion** | Clean | Edge-preserving, image-guided smoothing | iterations, κ, conduction |
| **Snake refine** | Clean | Move the boundary onto the image edges nearby (active contour) | variant (Edge · Gradient vector flow — reaches edges farther away · Balloon — also inflates · Morphological — robust to noise), iterations, edge weight, neighbours (Keep · Replace shared boundary — a touching segment's pixels along the shared boundary may be taken, never a locked one's); Advanced: GVF μ, GVF iterations, balloon force |
| **Clear** | Segments | Erase the segment over the scope | — |
| **Move into…** | Segments | Relabel as another segment (merge) | Into |
| **Copy into…** | Segments | Add to another segment, keeping both | Into |
| **Magnet bridge…** | Segments | Grow another segment across a gap to meet this one | Into, max gap (px), fill / overwrite |

**Interpolate** fills empty slices between painted ones — every gap (listed, each previewable),
the slice on screen, or between anchors **A** and **B** (⌥A / ⌥B set one at the slice on
screen while Interpolate is open; ⌥⇧A / ⌥⇧B / ⌥⇧C clear — chords, so A and B still pick Angle
and Brush while painting keyframes) — with Linear SDF, Area-preserving SDF, Morphology, Component matching,
Volume-accurate morphology or Image-guided snap. **Propagate** grows the segment from the
slice on screen into its neighbours (backward / both / forward), keeping to voxels whose
intensity matches (±HU on CT, kσ on MR) and stopping where the structure ends or leaks.
Neither ever runs on its own.

**Seeded segmentation** solves a 3D box from painted seeds. **Paint seeds** makes the seed
painter the pointer mode (picking any tool ends it); the palette's classes are the
segmentation's segments and **Background** — drag lays the chosen class, **⇧-drag** lays
Background, **Erase** removes seed under the brush; **Seed brush** sets the radius (px), and
**↺ Restore seeds** brings back the seeds of the last run. Seeds are kept per slice. **Domain**: around the seeds (± the in-plane and slice pads under
Advanced), the ROI limit, or the volume — with an estimate line (voxels · MB) that turns amber,
then disables Run with the reason, when the box is too large. **Method**:

| Method | Solves | Controls |
|---|---|---|
| **Fast GrowCut** | the active segment against everything else: each voxel takes the class of the seed it is nearest to along intensity steps | intensity range (gate) |
| **Graph Cut** | the active segment against everything else: an intensity model per class plus a boundary that prefers image edges | λ (smoothness), σ (edge sensitivity) |
| **Multi-label graph cut** (α-expansion) | every seeded segment and Background at once; Background takes whatever resembles no seeded structure | smoothness, σ, sweeps; Advanced: unary and initialiser weights |
| **Random Walker** (this slice) | the slice on screen, inside the ROI limit when one is drawn there, otherwise round the seeds: the active segment's seeds are foreground, Background's and the other segments' background | Edge (β); no Domain |

Graph Cut and multi-label results can be cleaned up (Advanced; off by default): keep the seeded
or the largest component, remove islands, smoothing and shrink–grow passes. Run previews (with
progress and **Cancel run** / ⎋ while it solves); the result only adds voxels, other segments
keep theirs; a locked segment is not written (with one target, it previews read-only). A
multi-label preview has a **Show** selector (All · one segment).

**Region competition** (a Chan-Vese active-contour method) starts from the segmentation as it is: the
segments ticked under **Labels that compete** (and Background) trade voxels by intensity and
boundary smoothness, inside the **ROI limit** (required). **Run on**: the slice on screen,
slices around it (± Z pad), the segmentation's slices ± 10 / ± 20, or the volume. Iterations;
under Parameters: in-plane and through-slice smoothness, data weight, stay bias, edge assist and
gate, island clean-up (0 = off), CT intensity clip, Z pad, Z coupling. Unticked and locked
segments never change. In 3D modes it wants a mask on the slices it covers — a single drawn
slice among empty ones is smoothed away.

**3D QC** switches to the **2D + 3D QC** layout (the active viewport beside a 3D view of
its scan; collapsing 3D QC keeps that layout, and your own comes back when it closes) and builds a surface for every
connected component of every segment. The **report** lists each component — Main, Fragment,
Stray (≤ the stray threshold, voxels) or Speck (≤ the speck threshold) — with its volume,
voxel count and slices. Click a row or a surface to select it: it turns white in 3D and the
2D viewport moves to it; **Delete component** (or ⌫) removes it, one undo step. **✂ Scissor**:
draw a lasso on the 3D view to remove the active segment's voxels inside it (or keep only
those inside) through the whole volume along the view; ⏎ applies. Display: per-segment
visibility, highlight strays, hide largest, brightness, ambient, auto-rotate, reset view,
expand 3D. Surfaces: resolution (128 / 192 / 256), smooth or voxel renderer, smoothing,
thicken thin structures (display only). In the 3D view: drag rotates, ⇧-drag pans, the wheel
zooms. An edit marks the surfaces out of date — **Rebuild** updates them.

With **All segments**, a Clean operation first proposes a **per-segment plan** (Smart
Cleanup): small and thin segments are withheld from operations that would erode them; each
row's action can be edited before running.

**Modules** are operations too: every enabled module is listed in the picker's **Modules**
group, after the built-ins, and opens like one — its badge (Bundled · Verified · Community) and
publisher, its parameters (*Advanced* folded), the scopes it allows (Slice · Range · Volume ·
ROI limit), a memory estimate, **Run** → preview → ⏎ / **Commit** / **Discard**, **Cancel run**
(also in the progress bar). A module may write the active segment, or create segments of its
own (named and coloured by the module; discarded with the preview if it is). **▸ Log** shows
what the module reported; **Copy** and **Download** take it away. A module runs in a sandbox and
sees only what it declares it reads. The examples: *Intensity threshold* and *Post-op edema*
(draw an ROI limit tightly round the post-op region; it writes **Edema** and, when it finds
one, **Cavity**). Writing modules: [module-authoring.md](../module-authoring.md).

**Settings › Modules**: **Install module…** (or drop a `.xwmodule` on the page) — a Community
module (unsigned, or signed by a publisher you have not trusted) shows who signed it and what
it reads and writes, and installs only once you confirm; **Enabled** per module; **Remove**
(an edition's Bundled modules can only be disabled); refused modules in red, with the reason
(changed on disk, an unsupported API or runtime, a bad signature); **Trusted publishers** —
**Add trusted publisher…** from the `public.json` a publisher gives you, after which their
modules install as Verified; **Allow community modules**. See
[module-security.md](../module-security.md) for what a module can and cannot reach.

## Review and display (Segmentation)

| Control | Where | What it does |
|---|---|---|
| **Review flythrough** | container menu · **⇧Space** | Steps the viewport through the slices the segments occupy (gaps included), showing the anatomy then the mask on each. Space pauses, ⎋ stops; settings (segments, direction, start, flicker, dwell) behind ▾ on the player |
| **Save checkpoint…** | container menu | Saves every segment's voxels under a name, or as the Baseline (one per segmentation, kept until replaced). The newest four named checkpoints are kept |
| **Restore checkpoint ▸** | container menu | Writes a checkpoint back as one undo step; refused if a segment is locked |
| **Checkpoint files** | Settings › File Backup | Export a checkpoint to a `.wscheckpoint` file; import one made from the same series |
| **M** | viewport | Hide / show the active segmentation's masks |
| **Hold Q** | viewport | Intensity under the cursor (HU on CT) and voxel index, whatever the tool |
| **PHI** · **⇧H** | toolbar | Hide patient-identifying fields in the overlay and the Tags panel (persisted) |

Hotkey changes (tool, Fill/Erase, brush size, masks, PHI) show a brief readout on the active viewport.

## Spline and Live Wire

The same controls serve the Structure **Spline** / **Livewire** tools and Contour Fill's
Spline / Live Wire boundaries.

**Live Wire** — **Edge cost**: Basic or Advanced (gradient weight, direction
weight, pre-smoothing σ, Laplacian zero-crossing cue, Scharr / Sobel); **Close within** — how
near the first point (screen px) a click closes the contour; **Smooth commit** — Chaikin passes
on the committed contour (off, 1–3).

**Spline** — **Algorithm**: Centripetal Catmull-Rom, Cubic B-spline, Monotone cubic, Akima,
Local Catmull-Rom+, Tension spline, ROI active spline (pulls the curve onto image edges inside
the ROI limit), Linear; **▸ Options**: density, tension, *No crossing* (refuses a point or drag
that makes the curve cross itself), propagation **Track**. **Edit**: Global, or Local ROI
(points are added and moved only inside the ROI limit; **Fit ROI** zooms to it). **Spline**:
Undo point (also ⌫), Clear, and Commit while a spline is held.

**Slice** — the spline slice workflow. Each action puts a spline **in hand**: a closed,
editable spline on the slice, nothing written yet; **⏎** commits it (one undo step), **⎋** or
Clear drops it.

| Action | What it does |
|---|---|
| **Undo & edit** | Undo the last spline and hold its points again to adjust them — only while it is still the newest edit |
| **Copy nearby** | Hold the outline from the nearest slice that has one (up to 10 away): its own control points if it was drawn as a spline, otherwise its outline as an editable spline |
| **◀ ▶** | Commit the spline in hand (or take the outline on this slice) and carry it to the previous / next slice, moving there. Track: **Deform spline** (points pulled onto that slice's edges), **Mask** (propagated by intensity — stops if the area would jump by more than 60 %), **Mask + snake** (then the morphological snake) |

## Cursors

Segmentation tools are named here by their former names; *Segmentation tools behind the
families* above gives each one's family and modes.

| Tool group | Cursor |
|---|---|
| Brush family (Brush, Eraser, Threshold, and the sphere variants) | A circle the size of the brush |
| Dyn. Thresh | Two rings: the brush, and around it the area it samples intensities from |
| Scissors, Rectangle Threshold, Circle Threshold, Region, Contour Fill | A crosshair |
| Paint Fill | A thick plus |
| Select | A pointing hand |
| Region+ | Shows whether it can work where you point: an arrow with a plus when it can, a "no" sign when it cannot start there, and a busy cursor while it computes |

## Adding or erasing

The Brush and the three shapes (Circle, Rectangle, Sphere) either add to the active segment or
erase from it. The toolbox's **Add / Erase** toggle sets which; holding **Shift** inverts it for
one stroke, and **E** switches it for whichever tool is active. The toggle always shows what the
next stroke will do, and the cursor follows it. The threshold tools (Threshold, Sph. Thresh,
Dyn. Thresh) only add, so they show no toggle.
