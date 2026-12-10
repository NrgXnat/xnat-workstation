# XNAT Workstation — User Guide

> **Draft.** Every chapter opens with a *Draft status* note listing what has not yet been
> checked against the running app. Do not publish until those lists are empty.

XNAT Workstation is a desktop application for viewing medical images stored in an **XNAT**
repository and annotating them — segmentations, contours and measurements — then saving the
annotations back to XNAT, next to the images they describe. This guide covers how to do all of
that.

Each chapter starts from something you want to do. Terms the app uses in a particular way
(*container*, *member*, *viewport*…) are in **bold** the first time and defined in the
[Glossary](glossary.md).

## Contents

| # | Chapter | Status |
|---|---|---|
| 1 | [Introduction](01-introduction.md) — what the app is for, and what it is not | draft |
| 2 | [XNAT in ten minutes](02-xnat-in-ten-minutes.md) — projects, subjects, sessions, scans, and where your annotations go | draft |
| 3 | [Installing and signing in](03-installing-and-signing-in.md) | draft |
| 4 | [Finding and opening images](04-finding-and-opening-images.md) | draft |
| 5 | [Viewing images](05-viewing-images.md) — the viewport, navigation, window/level, overlays, the DICOM header | draft |
| 6 | [Layouts, multiple viewports and MPR](06-layouts-and-mpr.md) | draft |
| 7 | [Annotation concepts](07-annotation-concepts.md) — containers and members; Segmentation · Structure · Measurement; unsaved work | draft |
| 8 | [Segmenting, contouring and measuring](08-segmenting-and-contouring.md) — creating and naming, tool families and modes, operations, selecting, undo | draft |
| 9 | [Saving to XNAT, recovery and export](09-saving-and-recovery.md) | draft |
| 10 | [Modules](10-modules.md) — installing and running add-on segmentation methods | draft |
| 11 | [Extensions](11-extensions.md) — features some editions add | draft |
| 12 | [Settings](12-settings.md) | draft |
| 13 | [Keyboard shortcuts](13-keyboard-shortcuts.md) | draft |
| 14 | [Troubleshooting and FAQ](14-troubleshooting.md) | draft |
| — | [Glossary](glossary.md) | draft |

For the per-tool reference table (every annotation tool, its tooltip and its controls) see
[`docs/annotation-tool-reference.md`](../annotation-tool-reference.md).

## Conventions in this guide

- **Bold** names a control exactly as it appears on screen: **Sign In with XNAT**, **Import**.
- `›` is a path through menus or settings: **Settings › Updates**.
- ⌘ is the macOS Command key; on Windows and Linux use Ctrl where the guide says ⌘. Where the
  guide says **Ctrl** (undo, copy, paste), it means Ctrl on every platform, macOS included.
- Notes marked *Draft status* are for the people writing and checking this guide, and are
  removed before release.
