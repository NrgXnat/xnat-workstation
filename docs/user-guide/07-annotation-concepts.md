# 7. Annotation concepts

> **Draft status.** Written from the code on `main` (2026-12-10) and checked in the built app
> with the offline test data: the three create buttons and default names, the row controls and
> their tooltips, the cross-panel pill, the unsaved indicator and the leave dialog. Not checked
> against a live server: the scan IDs annotations are saved under (from the code — see chapter
> 2), and the leave dialog's wording when it names an XNAT scan or session.

If you have annotated in 3D Slicer, ITK-SNAP or OsiriX, most of this will be familiar. Two
things are particular to this app: it treats segmentations, contours and measurements as three
**peers** with the same controls, and an annotation **belongs to the scan it was drawn on**.

## The three annotation types

| Type | What it holds | Each item in it is a… | Saved as | XNAT scan ID (annotation of scan 4) |
|---|---|---|---|---|
| **Segmentation** | Painted masks (labelmaps), voxel by voxel | **segment** | DICOM SEG | `3004` |
| **Structure** | Contours, drawn slice by slice | **ROI** (region of interest) | DICOM RTSTRUCT | `4004` |
| **Measurement** | Lengths, angles, regions with statistics, probes, arrows | **measurement** | DICOM SR | `5004` |

Pick by what you need at the end. A segmentation gives you a mask — volumes, voxel
statistics, input to training a model. A structure gives you outlines — the form radiotherapy
planning systems expect. A measurement gives you numbers and points of interest in a
structured report.

In the panel and toolbox each type has its own colour and symbol: **Structure** green (an
arc), **Segmentation** purple (a square), **Measurement** orange (a ruler).

## Containers and members

Each annotation you create is a **container** — one file, one SEG, RTSTRUCT or SR object. What
it holds are its **members**: the segments of a segmentation, the ROIs of a structure set, the
individual measurements of a measurement report.

So a liver study might have one Segmentation container, *Liver*, with members *Right lobe*,
*Left lobe* and *Lesion 1*; and a Measurement container with three lengths.

![The Annotations side panel listing three containers: the Segmentation "Liver" with its segment "Lesion 1" (0.6 cm³), the Structure "Structure 2" with "ROI 1", and the Measurement "Measurement" with a 50.3 mm length. Each container shows an amber unsaved dot.](images/ch7-annotations-list.png)

New containers and members get default names — *Segmentation 1* / *Segment 1*, *Structure 2* /
*ROI 1*, *Measurement* / the measurement's kind (*Length*, *Angle*…) — which you can type over
as you create them (chapter 8) or change later by double-clicking the name.

### The active member

One member at a time is **active**: its row has a blue bar on the left. Tools draw into the
active member, and the toolbox at the bottom of the panel switches to the tools for its
container's type. Click a row to make it active; click a container's name to make that
container active. Selecting a painted region or contour on the image also makes its member
active (chapter 8).

### Container row

From left to right: the expand arrow, the type symbol, the name, then

| Control | Meaning |
|---|---|
| Amber dot | Unsaved changes |
| **saving…** | A save is in progress |
| Red dot | The last save failed (hover for the reason) |
| Red ⚠ | Version conflict — someone changed it on the server; click to resolve (chapter 9) |
| **↗ 2** | Also shown in 2 other viewports (see below) |
| Number | How many members it has |
| ✓ circle | **Approve** (lock for review) — chapter 9 |
| **+** | Add a member (not for Measurements, whose members are made by measuring) |
| Disk | **Save this annotation** to XNAT (greyed when there is nothing to save) |
| ⋮ | The container menu — visibility, lock, opacity, checkpoints, export… (chapters 8 and 9) |
| **×** | Remove it from the workstation (see below) |

### Member row

A colour swatch (click it to change the colour), the name, then a size where it has one — a
segment's volume (*0.6 cm³*), a length (*50.3 mm*) — and:

| Marker | Meaning |
|---|---|
| *(empty)* | Nothing drawn in it yet |
| **auto** | Contains contours made by interpolation rather than drawn |
| Eye | Show / hide it |
| Padlock | Lock it: a locked member cannot be edited in any viewport until unlocked |
| **×** | Delete the member |

### Removing a container

The **×** at the end of a container row removes it from the workstation **only** — it does not
touch anything saved in XNAT, and it does not ask first. To delete a saved annotation from
XNAT, use **Delete from XNAT…** in its ⋮ menu (chapter 9). An approved container cannot be
removed until its approval is revoked.

## An annotation belongs to its scan

Every annotation is tied to the **scan it was drawn on**. Concretely:

- To create one, a scan must be showing in the **active viewport**. Until then the create
  buttons in the panel header are greyed out.
- The panel lists the annotations of the scan in the active viewport. Click a viewport showing
  a different scan and the list changes to that scan's annotations.
- An annotation is **shown on every viewport that shows its scan** — a second viewport on the
  same scan, or each plane of an MPR layout — and on no other. It is not shown on other scans of
  the same session, even ones acquired in the same position.
- You can draw into it only in a viewport showing its own scan.
- When you save, it is saved to XNAT next to that scan, under a scan ID derived from the
  scan's own (the table above; details in [chapter 2](02-xnat-in-ten-minutes.md#what-happens-to-your-annotations)).
  When you open that scan again later, its saved annotations open with it.

### The cross-panel pill

When a container with no unsaved changes is shown in more than one viewport, its row carries a
small grey pill — **↗ 2** means it is also shown in two other viewports. (While it has unsaved
changes, the amber dot takes its place.)

## Unsaved work

Three things tell you something is not yet saved to XNAT:

- the **amber dot** on the container's row;
- the **unsaved indicator** at the right of the panel header — a disk symbol with a count,
  amber while anything is unsaved. Click it to see every unsaved annotation and save them one
  by one or all at once (chapter 9). It counts unsaved annotations on *every* scan, not just the
  ones in view, because this is the one place you can always reach them from;
- a blue **banner** under the toolbar, if you have unsaved annotations in a session you have
  moved away from (chapter 9).

### Leaving a scan with unsaved work

If opening a scan would leave an annotation with unsaved changes **not shown in any viewport**,
the app stops and asks:

![The dialog "Save before leaving this series?", saying the listed annotation has unsaved changes and will not be shown anywhere after this, with the buttons Discard, Cancel and Save.](images/ch7-leave-guard.png)

- **Save** saves the listed annotations to XNAT, then opens the scan.
- **Cancel** stays where you are; nothing is opened. It is the default — pressing **Enter** or
  **Esc** cancels.
- **Discard** drops the listed annotations' unsaved changes and opens the scan. This is the one
  place in the app where you can deliberately throw unsaved work away.

The dialog names each annotation, so you can see exactly what is at stake. Opening a scan into
a *second* viewport, while the first still shows the annotation's scan, takes nothing out of
view and normally does not ask.

> **Known issue.** In testing, a Measurement with unsaved changes did trigger this dialog when
> its scan was opened into a second viewport, although it stayed in view. Choosing **Cancel**
> is safe.

Changing to a smaller layout does **not** ask — see the warning in
[chapter 6](06-layouts-and-mpr.md#choosing-a-layout).
