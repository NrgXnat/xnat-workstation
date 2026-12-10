# Glossary

> **Draft status.** Complete for chapters 1–14.

Terms are grouped by where they come from. **App** terms have a specific meaning in XNAT
Workstation that may differ from other tools.

## XNAT

**Alias token** — a revocable username/password pair that XNAT issues to stand in for your real
credentials, typically for scripts or for servers that only allow single sign-on.

**Collaborator, Member, Owner** — your role in a project. Collaborators can view; members and
owners can also save annotations. See chapter 2.

**Experiment** — XNAT's general name for a session (and for some other data, such as
assessments). In this app, *session*.

**Project** — the top level of XNAT's hierarchy and the unit of access control.

**Scan** — one series within a session, identified by a scan ID. Saved annotations are scans
too (chapter 2).

**Scan ID** — a scan's identifier within its session, usually the scanner's series number.
Annotation scans use the `30xx` / `40xx` / `50xx` numbering in chapter 2.

**Session** — one imaging visit or exam of a subject; holds scans. Corresponds to a DICOM study.

**Subject** — the person, animal or phantom imaged. Corresponds to a DICOM patient.

**XNAT** — the imaging repository server the app connects to.

## DICOM

**DICOM** — the standard format and protocol for medical images and related objects.

**Frame of reference** — the patient coordinate system a series was acquired in. Series that
share one line up in space; the app uses this to know which images an annotation fits.

**RTSTRUCT** (RT Structure Set) — the DICOM object for contours. The app saves *Structures* as
RTSTRUCT.

**SEG** (Segmentation) — the DICOM object for painted masks. The app saves *Segmentations* as
SEG.

**Series** — one acquisition within a study; in XNAT, a scan.

**SR** (Structured Report) — the DICOM object for measurements and findings. The app saves
*Measurements* as SR.

**Study** — one exam; in XNAT, a session.

**Window / level** — the mapping from stored intensities to grey levels on screen: window is
the width of the intensity range shown, level its centre.

## App

**Active member** — the one member of a container you are working on; tools draw into it. Shown
by its row in the Annotations side panel.

**Active viewport** — the viewport that scans load into and tools act on; marked with a thin
light-grey outline.

**Annotation type** — one of the three peers: **Segmentation**, **Structure**, **Measurement**.

**Annotations side panel** — the panel on the right where every annotation is created, named,
edited, saved and deleted.

**Approval** — marking a container as finished and checked. Approving locks every member and
records who approved it and when, inside the saved DICOM object; revoking unlocks it. See
chapter 9.

**Bundled, Verified, Community** — the three kinds of module: one that came with the app; one
signed by a publisher you trust; one that is unsigned or signed by a publisher you have not
trusted. See chapter 10.

**Checkpoint** — a snapshot of a Segmentation's segments kept on your computer, which you can
restore later as one undo step. See chapter 9.

**Container** — one annotation file: a Segmentation (SEG), Structure set (RTSTRUCT) or
Measurement report (SR). It holds **members**.

**Cross-panel pill** — the grey **↗ N** on a container row: the annotation is also shown in N
other viewports. See chapter 7.

**Crosshairs** — the tool that, clicked on a point, moves the other planes of an MPR layout to
the slices through it and reads out the point's coordinates and intensity. See chapter 6.

**Edition** — a build of the app as distributed by a particular organisation, with its own name
and the modules and extensions it includes. The open-source edition is the one this project
publishes.

**Extension** — an add-on that some editions of the app include, adding a sidebar tab, toolbar
item or full-window view. See chapter 11.

**Hanging protocol** — a standard arrangement of a session's scans across viewports, chosen
with **Hanging** on the toolbar.

**Hotkey override** — a keyboard shortcut you have changed in Settings › Hotkeys; it replaces
the default key. See chapter 12.

**Island** — one separate painted region of a segment on a slice; what the Select tool selects
in a Segmentation. See chapter 8.

**Issue report** — the de-identified report of the app's state and recent log messages made in
Settings › Issue Report, to send with a request for help. See chapter 12.

**Leave dialog** — *Save before leaving…?*, shown when opening a scan would leave unsaved
annotations shown in no viewport: **Save**, **Discard** or **Cancel**. See chapter 7.

**Local backup** — the copy of unsaved annotations the app writes to your computer every few
seconds, from which they can be recovered after a crash or a lost connection. See chapter 9.

**Lock** — a member's padlock: a locked member cannot be edited in any viewport until unlocked.
See chapter 7.

**Member** — one item inside a container: a segment in a Segmentation, one structure (ROI) in a
Structure set, one measurement in a Measurement report.

**Module** — an add-on algorithm (for example, a segmentation method) that runs in a sandbox and
appears as an operation. See chapter 10.

**MPR** (multi-planar reconstruction) — showing a volume as axial, sagittal and coronal planes
at once, with linked crosshairs.

**Operation** — a whole-slice or whole-volume action on a segment (cleanup, interpolate,
propagate…) that shows a preview before anything is written. See chapter 8.

**Operation drawer** — the area between the annotation list and the toolbox where an open
operation's options, scope and Preview / Commit / Discard buttons are. See chapter 8.

**Options strip** — the part of the toolbox below the tools, showing what you are drawing into
and the selected tool's modes and settings. See chapter 8.

**Orientation dropdown** — the menu in a viewport's top-left corner (*Acquisition*, *Axial*,
*Sagittal*, *Coronal*) that re-slices its scan in another plane. See chapter 6.

**PHI (Hide PHI)** — the toolbar button (⇧H) that hides patient name, ID, study date and
institution from the overlays. See chapter 5.

**Preview** — the proposed result of an operation, drawn over the image before you accept it
(**⏎**) or discard it (**⎋**).

**ROI** — region of interest. In a Structure, each member is an ROI (a set of contours). The
**ROI** button in the Segmentation toolbox draws a rectangle that confines some tools and
operations. See chapters 7 and 8.

**Scope** — what an operation acts on: **Slice**, **Range** or **Volume**, for the **Active**
segment or **All** segments. See chapter 8.

**Select tool** — the tool that selects islands or contours of the active member on the slice
on screen, for copy, paste, move and delete. See chapter 8.

**Sidebar** — the XNAT browser on the left of the window.

**Tool family / mode** — the Segmentation toolbox groups tools into families (Brush, Shape,
Region…); a family's modes choose the exact tool. See chapter 8.

**Toolbox** — the bottom of the Annotations side panel: the tools for the active container's
type and their options. See chapter 8.

**Trusted publisher** — a module publisher whose key you have added in Settings › Modules;
modules they sign install as Verified. See chapter 10.

**Unsaved indicator** — the disk and count at the top right of the Annotations side panel;
amber while any annotation is unsaved; click it to review and save. See chapters 7 and 9.

**Version conflict** — the annotation changed in XNAT since you opened it, so your save was not
written; shown as a red ⚠ on its row. See chapter 9.

**Viewport** — one image display surface. The **viewport area** holds one or more of them in a
grid.
