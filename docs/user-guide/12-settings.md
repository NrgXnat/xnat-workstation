# 12. Settings

> **Draft status.** Written from the code on `main` (2026-12-10) and checked in the built app:
> every page's controls and wording, and a hotkey override (set, used, and the default no
> longer active). Not checked: **Updates** in a packaged release (a development build reports
> that updates are unavailable), the **Issue Report** text itself, and **Reset All
> Preferences**.

Open Settings with the gear at the right end of the toolbar, or, before signing in, the gear
at the top right of the sign-in screen. Settings are kept on this computer, separately for each
edition of the app, and apply to every server you use.

The pages are listed down the left. Close Settings with the **×** at the top right or by
clicking outside it.

| Page | For |
|---|---|
| **Hotkeys** | Changing keyboard shortcuts |
| **Overlay** | What the viewports show in their corners and along their edges |
| **Annotation** | Defaults for new annotations and for the shape (scissors) tools |
| **Updates** | Automatic updates — [chapter 3](03-installing-and-signing-in.md#updates) |
| **Interpolation** | Filling in contours between slices |
| **File Backup** | Local backup, automatic saving to XNAT, deleting from XNAT, checkpoints and recovery — [chapter 9](09-saving-and-recovery.md) |
| **Modules** | Installing and managing modules — [chapter 10](10-modules.md) |
| **Extensions** | Only in editions that include extensions — [chapter 11](11-extensions.md) |
| **Issue Report** | A report to send when asking for help |
| **About** | The version, and who to contact |

**Reset All Preferences**, at the foot of every page, returns every setting on every page to
its default.

## Hotkeys

![Settings › Hotkeys: the Action dropdown showing Previous slice, the Key field "ArrowUp", the CTRL, SHIFT, ALT and META checkboxes, the buttons Set Override, Clear Selected and Reset Hotkeys, "Default: ArrowUp, ArrowLeft · Override: None", and an empty Current Overrides list.](images/ch12-settings-hotkeys.png)

To change a shortcut:

1. Choose the action in **Action**. Actions are grouped — Navigation, Viewport, Layout, Tools,
   Annotation, Edit, Panels, Window presets — and named as they appear elsewhere in the app;
   [chapter 13](13-keyboard-shortcuts.md) lists them all. Below, **Default** shows the key it has
   now.
2. Type the new key in **Key** and tick any modifiers it needs (**CTRL**, **SHIFT**, **ALT**,
   **META** — shown as **⌘** on macOS; the Windows key on Windows).
3. Click **Set Override**.

The new key **replaces** the default one: the old key stops doing that action. Overrides are
listed under **Current Overrides**, each with **Edit** and **Clear**; **Clear Selected** removes
the override of the action chosen above, and **Reset Hotkeys** removes them all.

## Overlay

![Settings › Overlay: switches for the viewport context overlay, the horizontal and vertical rulers and the A/P and L/R indicators, and a field list for each corner.](images/ch12-settings-overlay.png)

- **Show viewport context overlay** — the text in the four corners.
- **Show horizontal ruler**, **Show vertical ruler** — the scale bars along the bottom and
  left edges.
- **Show A/P and L/R indicators** — the orientation letters at the middle of each edge.

Below these, each corner — **Top Left**, **Top Right**, **Bottom Left**, **Bottom Right** —
lists the fields it can show; choose which appear in each. The choices are the orientation
control, subject and session labels, patient name and ID, study date, institution, series
description, scan ID, image index, slice location and thickness, window/level, crosshair
intensity and coordinates, zoom, image dimensions, rotation, flip and invert state. The
identifying fields are still hidden whenever **PHI** is on (chapter 5).

## Annotation

![Settings › Annotation: default brush size, contour thickness and segment opacity sliders, Default display mask outlines, Automatically display annotations, the Default color sequence field with Apply Sequence, and the Scissors preview options.](images/ch12-settings-annotation.png)

| Setting | Does |
|---|---|
| **Default brush size** | The Brush size new sessions start with, in millimetres (the brush's radius on the image, so it covers the same anatomy at any zoom) |
| **Default contour thickness** | How thick contours are drawn |
| **Default segment opacity** | How opaque segmentation masks are drawn (each Segmentation's ⋮ menu also has **Opacity**) |
| **Default display mask outlines** | Draw an outline around painted masks |
| **Automatically display annotations** | When you open a scan, also open the annotations saved for it in XNAT. Turn it off to open only the images |
| **Default color sequence** | The colours new members are given, in order, as comma-separated hex colours (for example `#e6194b, #3cb44b`). Click **Apply Sequence** after editing |
| **Scissors › Enable scissors preview**, **Preview color** | While you drag a shape (circle, rectangle, sphere), show its outline in this colour |

Holding **Shift** while you use a shape tool switches between Fill and Erase for that stroke
(chapter 8).

## Interpolation

**Enable between-slice interpolation** applies to Structures (contours). When it is on and you
draw contours of the same ROI on two slices that are not next to each other, the app fills in
the contours on the slices between. A member with interpolated contours is marked **auto** on its
row. (For Segmentations, use the **Interpolate** operation instead —
chapter 8.)

## Issue Report

Builds a report to send to whoever supports the app for you. It contains the app's version and
state, details of your computer, and the app's recent log messages, with sensitive values
removed. Add a description in **Optional notes for developers**, then **Copy Report** and
paste it into an e-mail. **Refresh Report** rebuilds it — after reproducing the problem, for
example.

## About

The app's name and version, and a contact address.
