# 9. Saving to XNAT, recovery and export

> **Draft status.** Written from the code on `main` (2026-12-10). Checked in the built app with
> the offline test data and the test harness's stand-in for XNAT: the save button and row
> states, the unsaved-annotations dialog, approval, the container menu, the toolbar **Export**
> menu and **Settings › File Backup**. Needs checking against a live server: saving (the scan
> that appears in XNAT and its ID), reopening saved annotations, a version conflict, **Delete
> from XNAT…**, the *Recover backup* prompt and the unsaved-sessions banner, and each export
> command's output file.

Nothing you draw is in XNAT until it is saved. This chapter covers saving, approval, what
happens if the app or the connection fails, and getting annotations out as files.

## Saving

- **Save one annotation**: click the disk on its container row (*Save this annotation*). The
  row shows **saving…** and then, once saved, loses its amber dot.
- **Save several**: click the unsaved indicator at the top right of the panel (the disk with
  a count). The **Unsaved annotations** dialog lists every unsaved annotation — those of this
  session under **This session**, and work you left in other sessions under **Held from other
  sessions** — each with its own **Save**, and **Save all**.

![The "Unsaved annotations" dialog listing Liver, Structure 1 and Measurement 1 under "This session", each with a Save button, and Close and Save all at the bottom.](images/ch9-review-unsaved.png)

The first save of an annotation creates a new scan in the session, next to the scan it was
drawn on; later saves update that same scan (numbering: [chapter 2](02-xnat-overview.md#what-happens-to-your-annotations)).
Once saved, the container row shows the XNAT scan ID it was saved under.

![Three saved containers, Liver, Structure 1 and Measurement 1: no unsaved dots, the Save buttons greyed, and a "↗ 2" pill on Liver and Structure 1, which are also shown in two other viewports.](images/ch9-saved-rows.png)

You need to be an **owner** or **member** of the project to save; a collaborator's save is
refused (chapter 2).

### Saving automatically

By default the app saves to XNAT only when you ask. To have it save as you work, tick
**Automatically save annotations to XNAT** in **Settings › File Backup**, and set **Auto-save
frequency** — how many seconds after your last edit it saves (5–120).

### If a save fails

The row shows a red dot instead of the amber one; hover over it for the reason. Your changes
are still in the app (and in the local backup, below) — fix the cause, for example sign in
again, and save again.

### If someone else changed it: version conflicts

If the annotation was changed in XNAT since you opened it — a colleague saved over it, say —
your save is not written. The row shows a red **⚠**; click it to open **Version conflict**:

- **Keep local — overwrite server** saves your version over theirs.
- **Discard local — reload server version** throws your unsaved changes away and loads the
  version now in XNAT into the same viewport, under the same name. If that version cannot be
  loaded, the dialog says so and your version is kept.
- **Cancel** (or **Esc**) closes the dialog and changes nothing; the ⚠ stays until you choose.

To keep both versions, export yours first (**Export to DICOM…**, below), then choose **Discard
local**.

## Approving an annotation

When an annotation is finished and checked, approve it: click the ✓ circle on its row. The
app asks you to confirm:

![The dialog "Approve "Liver"?": approving edit-locks all members; editing later requires an explicit revoke; recorded with your name and timestamp (DICOM ApprovalStatus) when saved. Buttons Cancel and Approve.](images/ch9-approve.png)

Approving **locks every member** — nothing can be drawn, deleted or added until the approval is
revoked — and records your name and the time. The approval is stored in the DICOM object
itself, so it marks the annotation as unsaved: **save it** to make the approval part of the copy
in XNAT. The ✓ turns green while approved.

To edit again, click the green ✓ and confirm **Revoke approval**. The earlier approval stays
in the session's history; approving again makes a new record.

## Reopening saved annotations

Open the scan in the XNAT browser: its saved annotations open with it, in the Annotations
side panel, ready to edit. In the browser, a scan with saved annotations carries a small count
of them (chapter 4).

## The container menu

The ⋮ on a container row opens:

![The container menu: Hide all, Lock all, Opacity slider (50%), Measure segment axes, Review flythrough, Save checkpoint…, Restore checkpoint, Export to DICOM…, Export to CSV….](images/ch9-container-menu.png)

| Item | Does |
|---|---|
| **Hide all** / **Show all** | Hide or show every member |
| **Lock all** / **Unlock all** | Lock or unlock every member |
| **Opacity** | How opaque a segmentation's masks are drawn (Segmentations only) |
| **Measure segment axes** | Measure the active segment's longest axis and its perpendicular (Segmentations) |
| **Review flythrough** | Step through the slices that contain the segmentation, for review (Segmentations; also **Shift+Space**) |
| **Save checkpoint…** / **Restore checkpoint** | Keep a snapshot of the segmentation on this computer and go back to it later (Segmentations; see below) |
| **Export to DICOM…** | Save the container as a DICOM file (SEG, RTSTRUCT or SR) on your computer |
| **Export to CSV…** | Save a table of the members and their measurements (for segments: voxel count, volume and intensity statistics) |
| **Delete from XNAT…** | Delete the saved scan from XNAT (only for annotations that have been saved) |

### Checkpoints

A checkpoint is a snapshot of every segment of a Segmentation, kept on your computer — useful
before trying an operation you are unsure of. **Save checkpoint…** asks for a name; ticking
**Use as baseline** keeps it as the one reference snapshot instead. The newest four named
checkpoints and the baseline are kept. **Restore checkpoint** lists them; restoring is one
undo step. **Settings › File Backup › Segmentation checkpoints** exports and imports
checkpoint files, to move them to another computer.

### Deleting from XNAT

**Delete from XNAT…** asks you to confirm, naming the scan. By default the scan is
**permanently** deleted. To keep a recoverable copy instead, tick **Archive to session resource
before deleting** in **Settings › File Backup**: the file is then moved into a resource folder
of the session (named *trash* unless you change **Resource folder name**) before the scan is
removed. An approved annotation cannot be deleted until its approval is revoked.

## When things go wrong: local backup and recovery

While you work, the app writes your unsaved annotations to a **local backup** on your computer
every few seconds. It is on by default (**Settings › File Backup › Enable local file backup**,
every 10 seconds unless you change **Backup frequency**). The toolbox header shows its state
quietly — *Backing up…*, *Backed up · 2s ago*, or *Backup failed*.

![Settings › File Backup: local file backup enabled every 10 s with its cache location, automatic saving to XNAT (off), the archive-before-deleting option, the segmentation checkpoints section, and the Cached Backups list.](images/ch9-settings-backup.png)

If the app closes unexpectedly, the connection drops or your sign-in expires:

1. Start the app (if needed) and sign in.
2. Open the same session and scan. If a backup exists for it, the app asks **Recover backup** —
   *A recovered annotation was identified for Scan #4.* Click **Recover** to load it, or
   **Skip**.
3. Check what was recovered, then **save** it to XNAT.

If you have unsaved work in sessions you are not looking at, a blue banner under the toolbar
says *There is 1 session with annotations that have not been saved.* **Review now** opens
**Settings › File Backup**, where **Cached Backups** lists each session with backups (server,
session, number of files, size, last update). There you can **Recover** a session's backups —
open that session in the XNAT browser first — or **Delete** them. The ✕ on the banner hides it
until another session gains unsaved work.

Signing out with unsaved annotations offers **Save Draft**, which keeps a recoverable copy in
the same way (chapter 3).

The backup is on your computer only. It is a safety net, not a substitute for saving: until
you save, nobody else can see your work, and it is not in XNAT's backups.

## Exporting

Export is for taking images and annotations out of the app as files, for a paper, a
presentation or another tool. It does not change anything in XNAT.

**From a container's ⋮ menu**: **Export to DICOM…** and **Export to CSV…** (above).

**From the toolbar's Export menu**, for the active viewport:

| Item | Saves |
|---|---|
| **Save as Image** | The viewport as you see it — image and annotations — as PNG or JPEG |
| **Copy to Clipboard** | The same, to paste into another application |
| **Save All Slices** | Every slice of the viewport as PNG files |
| **Save DICOM File** | The current slice's original DICOM file |
| **Export Annotations** | A CSV report of the measurements |

Turn on **PHI** first (chapter 5) if the image will be shared: exported pictures include the
overlays as they are on screen.
