# 8. Segmenting, contouring and measuring

> **Draft status.** Written from the code on `main` (2026-12-10) and checked in the built app
> with the offline test data: creating each annotation type, naming by typing, the Brush, the
> Segmentation toolbox families and modes, the Structure and Measurement toolboxes, the
> Operation menu and the Cleanup drawer, the ⌘K finder, Select with Delete / copy / paste and
> undo, and measuring without a Measurement container. Not exercised: running an operation's
> preview through to **Commit** (⏎ / ⎋ / hold **\\** are from the code), Region and Region+
> (they need WebGPU, which the test environment lacks), Level Trace, Seeded segmentation,
> Region competition, Propagate, Interpolate, 3D QC, the flythrough, checkpoints, and dragging
> a selection to move it.

Chapter 7 explains *containers*, *members* and the *active member*. This chapter is the
hands-on part: making an annotation, drawing in it, and correcting it.

## Creating an annotation

1. Open the scan you want to annotate in the active viewport.
2. Open the Annotations side panel: **Annotate** on the toolbar, or **G**.
3. Click one of the three create buttons at the top right of the panel — **+ Structure**
   (green), **+ Segmentation** (purple), **+ Measurement** (orange). When the panel is empty
   the same three are also offered as large buttons at its foot.

The new container appears with one member (a Segmentation's *Segment 1*, a Structure's
*ROI 1*), that member is active, and the matching drawing tool is already selected — the
**Brush**, **Freehand** or **Length** — so you can start drawing straight away.

### Naming it as you go

You do not need to click into the name. Right after creating, **just type**:

1. Type the container's name — it appears in the highlighted label as you type — and press
   **Enter**.
2. Type the first member's name and press **Enter**.

![A new Segmentation's label highlighted while "Liver" is typed into it, with its first member "Segment 1" below.](images/ch8-naming-capture.png)

**Backspace** corrects; **Esc**, or a click anywhere else, stops. Whatever you did not type
keeps its default name. The keyboard stays with the image the whole time — the mouse wheel and
the arrow keys still move through slices while you type — so you can find the right slice
before you name anything. A Measurement has no first member to name: its members are created
when you measure.

To rename later, **double-click** a container's or member's name, type, and press **Enter**
(**Esc** cancels).

### Adding more members

Click **+** on the container's row. The new member (*Segment 2*, *ROI 2*) becomes the active
one, and you can name it straight away by typing, as for a new container: type the name and
press **Enter**, or **Esc** to keep the default.

### Measuring without creating first

Press a measurement shortcut — **L** (Length), **A** (Angle), **D** (Probe), **T** (Arrow) —
and draw. If the scan has no Measurement container yet, one called *Measurements* is created
for you.

## The toolbox

The bottom of the panel is the **toolbox**. It always shows the tools for the active
container's type, under a header — **Segmentation tools**, **Structure tools** or
**Measurement tools** — and below the tools an **options strip** for the selected tool. The
options strip begins with a chip naming what you are drawing into (*Lesion 1 · Liver*); click
it to scroll the list to that row.

### Segmentation tools

![The Segmentation toolbox: the family row Select, Brush, Fill, Shape, Contour, Region, Trace; below it the editing chip "Lesion 1 · Liver" and the Brush options Kernel 2D/3D, Limit None/Window/From click/Edges, the Window range -100 to 300 with the Soft Tissue preset, and Brush size 5 mm.](images/ch8-seg-toolbox.png)

The tools are grouped into seven **families**. Click a family, then choose its **modes** in the
options strip; each family remembers the mode you last used.

| Family | What it does | Modes and options |
|---|---|---|
| **Select** | Selects painted regions, for copy, paste, move and delete (see *Selecting*) | — |
| **Brush** (**B**) | Paints into the active segment | **Kernel**: **2D** (this slice) · **3D** (a sphere that reaches neighbouring slices). **Limit**: **None** · **Window** (only where intensity is inside a range — type it, or pick a window preset) · **From click** (a range sampled where you click) · **Edges** (only the tissue under the brush; does not spill across boundaries). **Brush size** in mm. **Mode**: **Fill** · **Erase** |
| **Fill** (**F**) | Flood-fills the enclosed region under the cursor | — |
| **Shape** | Drag a shape; everything inside it is added (or erased) | **Shape**: **Circle** · **Rectangle** · **Sphere** (reaches neighbouring slices). **Limit**: **None** · **Window**. **Mode**: **Fill** · **Erase** |
| **Contour** (**O**) | Draw a boundary; the area inside joins the segment | **Boundary**: **Freehand** · **Spline** · **Live wire** (snaps to edges). Pressing **O** again moves to the next boundary |
| **Region** | Segments a whole structure in 3D from a quick mark on it, growing out to its edges | **Gesture**: **Drag** (a circle across the structure) · **Click** (one click). Needs WebGPU; where the computer lacks it the button is dashed, and its tooltip points you to the Seeded segmentation operation instead |
| **Trace** | Click a structure: the connected region of similar intensity is previewed; **Enter** adds it | Band, tolerance, edge guard and more |

Not every combination exists — 3D with **From click** or **Edges**, or a **Sphere** with a
window. Choosing a value that cannot combine with the others switches to the nearest tool
that has it (the tooltip says so), so the highlighted buttons always describe the tool you
have.

While drawing:

- **Shift** held while you paint or drag a shape does the opposite — erases in Fill mode,
  fills in Erase mode. **E** switches between Fill and Erase.
- **[** and **]** make the brush smaller and larger.
- **M** hides or shows the active segmentation's masks.

**ROI** in the toolbox header lets you drag a rectangle (dashed amber) that confines Level
Trace, Cleanup, Seeded segmentation, Region competition and modules to that area. Click it
again to clear it.

For every tool's tooltip and every option, see the
[annotation tool reference](../annotation-tool-reference.md).

### Structure tools

![The Structure toolbox: Freehand (selected), Spline, Livewire, Sculptor and Select, with the Contour thickness and Contour opacity sliders.](images/ch8-structure-toolbox.png)

| Tool | Does |
|---|---|
| **Freehand** | Trace a contour freehand |
| **Spline** | Place points; a smooth curve is fitted through them |
| **Livewire** | Trace a boundary that snaps to the nearest image edge |
| **Sculptor** | Push or pull an existing contour into shape |
| **Select** | Select contours (see *Selecting*) |

Contours belong to the slice they are drawn on. While you are placing points, **Backspace**
removes the last point and **Esc** discards the contour you are drawing (the tool stays
selected). **Contour thickness** and **Contour opacity** change how contours are drawn on
screen, not what is saved.

Clicking a structure's row also selects its contour on the slice on screen.

### Measurement tools

![The Measurement toolbox: Length (selected), Angle, Bidir., Ellipse, Rectangle, Circle, Probe, Arrow and Freehand ROI.](images/ch8-measurement-toolbox.png)

**Length** (**L**), **Angle** (**A**), **Bidir.** (a long axis and its perpendicular),
**Ellipse**, **Rectangle** and **Circle** (regions with statistics), **Probe** (**D** — the
intensity at a point), **Arrow** (**T** — point at a feature and label it), **Freehand ROI**.

Each measurement you draw becomes a member of the Measurement container, named after its kind,
with its value on the row (*Length — 50.3 mm*). Click the row to highlight the measurement on
the image.

For a segment, **Measure segment axes** in the container's ⋮ menu measures the active
segment's longest axis and its perpendicular.

## Operations

Operations act on a whole segment at once — a slice, a range of slices or the whole volume —
and show you a **preview** before anything changes. They are for Segmentations.

Click **Open an operation…** above the toolbox to choose one:

![The Operation menu open above the toolbox, grouped as Clean (Cleanup), Fill in (Propagate, Interpolate), Segment (Seeded segmentation, Region competition) and Check (3D QC).](images/ch8-operation-menu.png)

| Group | Operation | Does |
|---|---|---|
| Clean | **Cleanup** (**X**) | Fill holes, keep the largest island, remove speckles or strays, smooth, open/close, snake refine; or clear, move, copy or bridge to another segment |
| Fill in | **Propagate** | Grow the segment from the slice on screen into its neighbours, following the image |
| Fill in | **Interpolate** | Fill empty slices between painted ones: every gap, the slice on screen, or between two anchor slices |
| Segment | **Seeded segmentation** | Paint seeds for the segments and the background, then solve in 3D (Fast GrowCut, Graph Cut…) |
| Segment | **Region competition** | Let the segments and the background compete for voxels, starting from the segmentation as it is |
| Check | **3D QC** | Check the segmentation in 3D beside the slice, with a report of its separate pieces |
| Modules | *(installed modules)* | Add-on algorithms, if any are installed (chapter 10) |

The operation opens in a **drawer** between the list and the toolbox:

![The Cleanup operation in its drawer: Operation set to Fill holes, Largest hole 0 mm², Scope Slice/Range/Volume and Active/All, and the Preview, Commit and Discard buttons.](images/ch8-cleanup-drawer.png)

1. Set the operation's options and its **Scope**: **Slice** (the one on screen), **Range**
   (from–to slices; you can also drag the range on the viewport's scrollbar) or **Volume**;
   and **Active** (the active segment) or **All** segments.
2. Click **Preview**. Voxels that would be added are hatched in the segment's colour; voxels
   that would be removed are dimmed. Hold **\\** to compare with the segment as it is now.
3. **Commit** (or **Enter**) applies it, as one undo step. **Discard** (or **Esc**) throws the
   preview away.

The drawer stays open while you switch tools, so you can paint a correction and preview again.
**▾** in its header folds it to one line; **✕** closes it. If the segment changes under a
pending preview — you paint, or undo — the preview is dropped and the drawer says so. A locked
segment can be previewed but not changed.

## Finding a tool by name: ⌘K

Press **⌘K** (macOS) or **Ctrl+K** (Windows, Linux) with the Annotations side panel open, and
type part of a tool's, mode's or operation's name. Older names work too — *threshold* finds
Brush with **Limit** = **Window**. Use the arrow keys and **Enter** to choose, or **Esc** to
close.

![The finder "Find a tool or operation…" with "thresh" typed, listing Brush · 2D · Window, Brush · 3D · Window, Brush · 2D · From click, Shape · Rectangle · Window and Shape · Circle · Window.](images/ch8-tool-finder.png)

## Selecting, copying, moving and deleting

The **Select** tool (in both the Segmentation and Structure toolboxes) works on the active
member's pieces **on the slice on screen**: each separate painted region (island) of a segment,
or each contour of an ROI.

| To | Do this |
|---|---|
| Select a piece | Click it. A selected island gets an outline; a selected contour is drawn thicker |
| Add or remove a piece | **Shift**-click it |
| Clear the selection | Click empty image. Changing slice also clears it |
| Select a piece of another member | Click it — that member becomes the active one |
| Delete the selection | **Delete** (or **Backspace**) |
| Copy the selection | **Ctrl+C** (**⌘C** on macOS). With nothing selected, this copies all of the active member's pieces on this slice |
| Paste | Go to another slice and press **Ctrl+V** (**⌘V**). The pieces are pasted into the same member, in the same place |
| Move the selection | Drag a selected piece; the whole selection moves within the slice |

![A painted island selected with the Select tool, shown with a solid outline in the segment's colour.](images/ch8-select-island.png)

Delete, paste and move each make one undo step. A locked member can be selected and copied, but
not changed.

## Undo and redo

**Ctrl+Z** undoes and **Ctrl+Shift+Z** redoes (**⌘Z** and **⌘⇧Z** on macOS). The **Undo** and
**Redo** buttons on the toolbar do the same.

Undo works **per container**: it steps back through the changes of the *active* container only.
To undo something in another annotation, click its row first. A committed operation, a paste
or a delete of several pieces is one step.

## Keyboard shortcuts for annotating

| Key | Action |
|---|---|
| **G** | Show / hide the Annotations side panel |
| **⌘K** / **Ctrl+K** | Find a tool or operation |
| **B** | Brush |
| **F** | Fill |
| **O** | Contour (press again for the next boundary) |
| **E** | Switch Fill / Erase |
| **Shift** (held) | Invert Fill / Erase while drawing |
| **[** / **]** | Smaller / larger brush |
| **M** | Hide / show the active segmentation's masks |
| **X** | Open Cleanup |
| **L** / **A** / **D** / **T** | Length / Angle / Probe / Arrow |
| **Ctrl+Z** / **Ctrl+Shift+Z** (**⌘Z** / **⌘⇧Z**) | Undo / redo (active container) |
| **Ctrl+C** / **Ctrl+V** (**⌘C** / **⌘V**) | Copy / paste the selection |
| **Delete**, **Backspace** | Delete the selection; while placing contour points, remove the last point |
| **Enter** / **Esc** | Accept / discard a preview; finish / stop naming |
| **Shift+Space** | Start / stop the segmentation review flythrough |
