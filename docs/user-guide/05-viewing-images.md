# 5. Viewing images

> **Draft status.** Written from the code on `main` (2026-12-10) and checked in the built app
> with the offline test data (a synthetic CT phantom, opened with **Import**): toolbar labels,
> overlays, window/level presets, every keyboard shortcut in the table except cine (Space),
> Hide PHI (⇧H) and the Q probe, and the DICOM tags panel. Screenshots are from that build. To
> verify on a real install: the toolbar at a typical laptop width (labels fold away as the
> window narrows — see *The toolbar*); cine playback on a real multi-frame series; ⇧H and Q.

This chapter covers everything you do to *look at* a scan: moving through slices, window and
level, zoom and pan, the overlays, and the DICOM header. Opening a scan is in
[chapter 4](04-finding-and-opening-images.md); several viewports and multi-planar views (MPR) are in
[chapter 6](06-layouts-and-mpr.md).

![The XNAT Workstation window with a CT scan open: toolbar along the top, the XNAT browser on the left, one viewport in the middle with its corner overlays, and the Annotations side panel on the right.](images/ch5-viewer-overview.png)

*The main window with a scan open. (The sidebar is empty here because the screenshot was taken
with local test files rather than a live XNAT server.)*

## The viewport

A **viewport** is one image display. A scan you open appears in the **active viewport** — the
one with a thin light-grey outline. With a single viewport the outline is always there; with
several (chapter 6), click a viewport to make it active, or press **Tab** (**Shift+Tab** to go back) to move
between them. Tools, keyboard shortcuts and the Annotations side panel all act on the active viewport.

Inactive viewports have no outline at all. That is deliberate: the one outlined viewport is the
one that will respond.

Around and over the image you will see:

- **Corner overlays** — patient and scan details in the top corners, slice and display
  details in the bottom corners (see *Overlays* below).
- **Orientation markers** at the middle of each edge (**A**/**P**, **R**/**L**, **S**/**I**),
  showing which way the patient faces in this view.
- **Scale bars** along the bottom and left edges, labelled with a round length (*50 mm*,
  *10 cm*) that follows the zoom.
- A **slice scrollbar** on the right edge. Drag its thumb, or click the track, to move through
  the slices. Coloured ticks on the track mark the slices where the active segment has paint.
- An **orientation dropdown** in the top-left corner — *Acquisition*, *Axial*, *Sagittal*,
  *Coronal* — which re-slices the scan in another plane (chapter 6).

## Moving through slices

| To | Do this |
|---|---|
| Go one slice forward or back | Scroll the mouse wheel, or press **↓** / **→** (next) and **↑** / **←** (previous) |
| Jump ten slices | **Page Down** / **Page Up** |
| Go to the first or last slice | **Home** / **End** |
| Scrub through the stack | Drag the scrollbar on the viewport's right edge |

The bottom-left corner shows where you are, for example **20 / 40**.

## The mouse

| Button | Does |
|---|---|
| Left button | Whatever tool is selected — by default **Window/Level** |
| Middle button (drag) | Pan |
| Right button (drag) | Zoom |
| Wheel | Next / previous slice |

With **Pan** or **Zoom** selected on the left button, holding **Shift** while you drag does the
other one, so you can pan and zoom without changing tools.

## The toolbar

The toolbar runs the full width of the window. From left to right:

![The left of the toolbar: the XNAT logo, the server and username with the disconnect button, Import, Export, Favorites, the layout menu showing 1×1, and Hanging.](images/ch5-toolbar-left.png)

| Group | Controls |
|---|---|
| Connection and files | The server and your username (with the disconnect button), **Import**, **Export**, **Favorites** |
| Layout | The layout menu (shows the current layout, e.g. **1×1**, or **MPR**) and **Hanging** — chapter 6 |

![The middle of the toolbar: Crosshairs, Pan, Zoom, Window/Level (selected), Presets, Invert, then Rotate, Flip horizontal, Flip vertical, Reset, then Undo and Redo, then Play cine and the frame-rate slider at 15 fps.](images/ch5-toolbar-middle.png)

| Group | Controls |
|---|---|
| Navigation | **Crosshairs**, **Pan**, **Zoom**, **Window/Level**, **Presets**, **Invert grayscale** |
| Transform | **Rotate 90°**, **Flip horizontal**, **Flip vertical**, **Reset viewport** |
| Edit | **Undo**, **Redo** (they act on the active annotation — chapter 8) |
| Cine | **Play cine** / **Stop cine** and a frame-rate slider (1–60 fps, default 15) |

![The right end of the toolbar: PHI, Annotate, Tags and the Settings gear.](images/ch5-toolbar-right.png)

| Group | Controls |
|---|---|
| Right-hand group | **PHI** (hide identifying fields), **Annotate** (the Annotations side panel), **Tags** (the DICOM tags panel), and the gear (**Settings**) |

Hover over any button for its name. When the window is narrow the toolbar first drops its text
labels, then folds the navigation, transform and cine groups into single buttons that open
them as a small menu.

## Window and level

Window and level set how stored intensities map to shades of grey. The **window** is the width
of the intensity range shown — narrow for high contrast, wide to see everything — and the
**level** is its centre. Intensities below the range show black, above it white.

- **Drag with the left button** while **Window/Level** is selected (it is, by default):
  left–right changes the window width, up–down the level. The current values are in the
  bottom-left corner (**W: 400 L: 40**).
- **Presets** lists standard settings for the scan's modality. Choosing one also selects the
  Window/Level tool.

  | Modality | Presets (window / level) |
  |---|---|
  | CT (and anything not listed below) | Soft Tissue 400/40 · Lung 1500/−600 · Bone 2500/480 · Brain 80/40 · Abdomen 400/60 · Mediastinum 350/40 |
  | MR | Default 1000/500 · Brain 600/300 · T2 / Fluid 1400/700 · Spine 800/400 |
  | PT | Default 10000/5000 · Hot 6000/3000 |

  MR and PET intensities depend on the acquisition, so their presets are only starting points.
- **Ctrl+1** to **Ctrl+5** apply the first five presets of the scan's modality, in the order
  of the menu — for CT, Soft Tissue, Lung, Bone, Brain, Abdomen. Where the modality has fewer
  presets (MR has four, PET two), the extra keys do nothing.

![The Presets menu open on a CT scan, listing Soft Tissue, Lung, Bone, Brain, Abdomen and Mediastinum with their window and level values.](images/ch5-wl-presets.png)

## Zoom, pan, rotate, flip, invert

| To | Toolbar | Keyboard |
|---|---|---|
| Zoom in / out | **Zoom**, then drag; or right-drag at any time | **=** (or **+**) / **−** |
| Pan | **Pan**, then drag; or middle-drag at any time | — |
| Rotate 90° clockwise | **Rotate 90°** | **Shift+R** |
| Flip left–right | **Flip horizontal** | **H** |
| Flip top–bottom | **Flip vertical** | **V** |
| Invert the greyscale | **Invert grayscale** | **I** |
| Undo all of the above, and window/level | **Reset viewport** | **R** |

These change only how the active viewport *displays* the image; nothing about the scan changes.

## Cine

Click **Play cine** (or press **Space**) to play through the slices or frames of the active
viewport in a loop; click **Stop cine** (or **Space** again) to stop. The slider next to it sets
the speed in frames per second.

## Overlays

The four corners show, by default:

| Corner | Shows |
|---|---|
| Top left | The orientation dropdown; subject and session labels (for scans from XNAT); patient name and ID; study date |
| Top right | Institution; series description; **Scan:** number |
| Bottom left | Slice (**20 / 40**); slice location (**Loc:**); slice thickness (**Thick:**); window and level (**W: L:**) |
| Bottom right | **Zoom:**; image size (**512 × 512**); rotation (**Rot:**); flip (**Flip:**); invert (**Invert:**) |

Fields that have no value for a scan are simply left out. **Settings › Overlay** lets you choose
which fields appear in which corner, and has switches for the rest: **Show viewport context
overlay** (the corner text), **Show A/P and L/R indicators** (the orientation markers), and
**Show horizontal ruler** / **Show vertical ruler** (the scale bars).

When you click with the **Crosshairs** tool, the bottom-right corner also shows the point's
coordinates and the intensity there (in Hounsfield units, HU, for CT). To read the intensity under the cursor
without changing tools, **hold Q**.

### Hiding identifying information

Patient-identifying information (PHI) is shown in the overlays by default. Click **PHI** on
the toolbar (or press **Shift+H**) before sharing your screen: the patient name, patient ID,
study date and institution disappear from the overlays, and the button stays highlighted while
they are hidden. Click it again to show them.

## The DICOM header

Click **Tags** on the toolbar to open the **DICOM Tags** panel beside the viewports. It lists
every tag of the image on screen in the active viewport, grouped (Patient, Study, Series,
Acquisition, Image…), with its tag number, its value representation (VR — the kind of value, such as
a date, a number or text) and its value. Type in **Search tags...** to filter by
name, number or value; tick **Show private tags** to include vendor-private tags. Close it with
**Tags** again or the **×** in its header.

![The DICOM Tags panel filtered by "slice", showing Slice Thickness, Spacing Between Slices and Slice Location with their tag numbers and values.](images/ch5-dicom-tags.png)

## Keyboard shortcuts for viewing

Shortcuts act on the active viewport. They do nothing while you are typing in a text field
(a filter, a name), so you never set off a tool by accident.

| Key | Action |
|---|---|
| **W**, **Esc** | Window/Level tool |
| **P** | Pan tool |
| **Z** | Zoom tool |
| **C** | Crosshairs tool |
| **S** | Scroll tool (left-drag scrolls through slices) |
| **↑ ← / ↓ →** | Previous / next slice |
| **Page Up / Page Down** | Ten slices back / forward |
| **Home / End** | First / last slice |
| **= / −** | Zoom in / out |
| **R** | Reset the viewport |
| **Shift+R** | Rotate 90° |
| **H / V** | Flip horizontal / vertical |
| **I** | Invert |
| **Ctrl+1 … Ctrl+5** | Window presets 1–5 for the scan's modality |
| **Space** | Start / stop cine |
| **Q** (hold) | Show the intensity under the cursor |
| **Shift+H** | Hide / show identifying fields |
| **1 / 2 / 3 / 4** | Layout 1×1 / 1×2 / 2×1 / 2×2 (chapter 6) |
| **Tab** / **Shift+Tab** | Next / previous viewport |
| **G** | Show / hide the Annotations side panel |

Annotation shortcuts are in chapter 8. **Settings › Hotkeys** lets you change any of them; your
changes are kept on this computer.

When you change tool, mode or brush size from the keyboard, the new setting flashes briefly at
the bottom of the active viewport, so you can see what the key did.
