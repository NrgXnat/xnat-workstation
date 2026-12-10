# 6. Layouts, multiple viewports and MPR

> **Draft status.** Written from the code on `main` (2026-12-10) and checked in the built app
> with the offline test data: the layout menu and keys, loading into a second viewport, the
> same scan in two viewports, the MPR layout and crosshair syncing, and which display settings
> stay per viewport. Not checked: opening MPR by Shift-clicking a scan in the XNAT browser
> (needs a live server — the MPR layout itself was opened directly); the 3D view in MPR's
> fourth viewport, which could not be judged in the test environment (no graphics processor) —
> check that it renders and that rotate / zoom / pan work as described.

## Choosing a layout

Click the layout button on the toolbar — it shows the current layout, for example **1×1** — and
choose:

- a preset: **1 × 1**, **1 × 2** (side by side), **2 × 1** (one above the other) or **2 × 2**;
  or
- **Custom Grid**: type the number of rows (**R**) and columns (**C**), up to 8 each, and click
  **Apply**.

From the keyboard, **1**, **2**, **3** and **4** switch to 1×1, 1×2, 2×1 and 2×2.

![The layout menu, with the presets 1 × 1, 1 × 2, 2 × 1 and 2 × 2 and the Custom Grid row and column fields.](images/ch6-layout-menu.png)

Viewports keep the scans they already show when you add more; the new ones start empty. When
you go back to fewer viewports, the ones at the end are closed. If that would leave an
annotation with unsaved changes shown in no viewport, the app asks first — **Save**,
**Discard** or **Cancel** (keep the layout as it was); see chapter 7, *Leaving a scan with
unsaved work*. Closing viewports whose scans are still shown elsewhere does not ask.

**Hanging** on the toolbar lays out several scans of the session at once by a standard
arrangement — see [chapter 4](04-finding-and-opening-images.md#opening-a-scan).

## Putting a scan in a particular viewport

A scan always opens in the **active viewport** (the one with the light-grey outline). So, to
compare two scans:

1. Choose **1 × 2**.
2. Click the left viewport and open the first scan in the XNAT browser.
3. Click the right viewport and open the second.

Or drag a scan from the XNAT browser straight onto the viewport you want. **Tab** moves the
active viewport on to the next one, clockwise, and **Shift+Tab** back.

You can also open the **same** scan in two viewports — for example to look at the same slice at
two window settings. Each viewport has its own slice, window/level, zoom and transforms, but
any annotation on that scan appears in both, and an edit in one shows in the other at once.

![Two viewports side by side, both showing the same CT scan; the segmentation and the contour drawn on it appear in both.](images/ch6-two-viewports.png)

## Multi-planar reconstruction (MPR)

To see a scan as a volume in three planes, **Shift-click** it in the XNAT browser. The viewport
area switches to a 2 × 2 grid of the one scan:

| Position | Shows |
|---|---|
| Top left | **Axial** |
| Top right | **Sagittal** |
| Bottom left | **Coronal** |
| Bottom right | A **3D** rendering of the volume |

Each plane has its own slice, scrollbar and overlays. In the 3D view, drag with the left button
to rotate, scroll or right-drag to zoom, and middle-drag (or Shift-drag) to pan.

### Crosshairs

Select **Crosshairs** on the toolbar (or press **C**) and click a point in any plane: the other
planes jump to the slices through that point, and lines show where the planes cross. The
bottom-right corner of the viewport you clicked shows the point's coordinates (in mm, in the
patient coordinate system) and the intensity there.

![MPR axial and sagittal views with the crosshair lines; the axial view's corner shows the intensity (46 HU) and coordinates at the clicked point.](images/ch6-mpr-crosshairs.png)

### Changing a viewport's plane

Every viewport has an orientation dropdown in its top-left corner: **Acquisition**, **Axial**,
**Sagittal**, **Coronal**. Choose a plane to re-slice the scan in that viewport — you don't
need the MPR layout for this. **Acquisition** is the plane the scan was acquired in; for an
oblique acquisition that differs slightly from the nearest standard plane. The dropdown is
greyed out for a scan with a single image.

Reformatting needs a scan whose slices form a regular volume. A series that mixes orientations
— a three-plane localizer, say — opens as a plain stack.

While MPR is showing, the layout button reads **MPR**, and **Tab** / **Shift+Tab** move between
the four viewports. To leave MPR, choose another layout from the layout menu or press
**1**–**4**.

## What is shared between viewports, and what isn't

| | Shared or per viewport |
|---|---|
| Slice position | Per viewport. In MPR, a click with **Crosshairs** moves the other planes to match |
| Window / level, presets | Per viewport |
| Zoom, pan, rotate, flip, invert, **Reset viewport** | Per viewport — they act on the active viewport only |
| Cine | Per viewport |
| Annotations | Shared: an annotation appears in every viewport that shows the scan it was drawn on (chapter 7) |
| Tool selection | Shared: one tool is active, in whichever viewport you use it |
