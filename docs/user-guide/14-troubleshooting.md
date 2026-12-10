# 14. Troubleshooting and FAQ

> **Draft status.** Collected from chapters 3–13 and the behaviour seen while checking them in
> the built app (2026-12-10). The entries about saving, sign-in and recovery depend on a live
> XNAT server and have not been checked against one. Add to it from support questions as they
> come in.

Sign-in problems have their own table in
[chapter 3](03-installing-and-signing-in.md#if-sign-in-does-not-work).

## Images

| Problem | What to do |
|---|---|
| Images never appear in the viewport | The app needs a graphics processor with WebGL 2. Virtual machines and remote-desktop sessions sometimes lack one; try on the computer itself, or ask IT to enable graphics acceleration |
| The image is all black or all white | The window/level does not suit the scan. Press **R** to reset it, or choose a preset from **Presets** (chapter 5) |
| A scan opened in the wrong viewport | Scans open in the **active** viewport, the one with the light-grey outline. Click the viewport you want first, or drag the scan onto it (chapter 6) |
| The orientation dropdown is greyed out, or a scan will not reformat | Re-slicing needs a scan whose images form a regular volume. A single image, or a series that mixes orientations (such as a three-plane localizer), stays a plain stack (chapter 6) |
| Large scans are slow, or the app runs short of memory | Close viewports you are not using, and avoid several MPR layouts of large volumes at once; 16 GB of memory or more helps (chapter 3) |

## Annotating

| Problem | What to do |
|---|---|
| The create buttons in the Annotations side panel are greyed out | Open a scan in the active viewport first; an annotation always belongs to a scan (chapter 7) |
| Drawing does nothing | Check, in order: the active viewport shows the scan the annotation was drawn on; the member is not **locked** (padlock) and the container is not **approved** (green ✓); a drawing tool is selected (**Esc** switches to Window/Level); for a Segmentation, **M** has not hidden the masks |
| An annotation has disappeared | It is shown only on viewports showing its own scan — click a viewport with that scan. Check the eye on its rows, and **Hide all** / **Show all** in the ⋮ menu |
| Typing the new annotation's name changed tools instead | Naming by typing works right after creating a container or adding a member with **+**, until you press **Enter** or **Esc** or click elsewhere. To rename later, double-click the name (chapter 8) |
| **Region** is dashed and cannot be chosen | It needs WebGPU, which this computer does not provide. Use the **Seeded segmentation** operation instead |
| Undo does nothing, or undoes the wrong thing | Undo is **Ctrl+Z** (**⌘Z** on macOS) and works on the **active** container only — click a row of the annotation you want to undo first (chapter 8) |
| A preview was dropped by itself | A preview is discarded if the segment changes under it — a brush stroke, an undo. Run it again |
| A keyboard shortcut does nothing | Shortcuts are ignored while a text field has the cursor; click the image first. If you changed it in **Settings › Hotkeys**, the old key no longer works (chapter 12) |

## Saving and your work

| Problem | What to do |
|---|---|
| A red dot on an annotation's row | Its last save failed; hover over the dot for the reason. Your changes are still in the app. Sign in again if your session expired, then save again (chapter 9) |
| Saving is refused | You need to be a **member** or **owner** of the XNAT project; collaborators can view but not save. Ask the project owner or your XNAT administrator (chapter 2) |
| A red ⚠ on an annotation's row | Someone else saved a newer version in XNAT. See *Version conflicts* in chapter 9 |
| The app asks *Save before leaving…?* | Opening that scan would leave unsaved annotations shown nowhere. **Save** to keep them, **Cancel** to stay, **Discard** only if you mean to lose those changes (chapter 7) |
| The app closed unexpectedly, or you were signed out | Sign in, open the same session and scan, and choose **Recover** when asked; or go to **Settings › File Backup › Cached Backups** (chapter 9) |
| A blue banner says sessions have annotations that have not been saved | Click **Review now** and recover or delete them (chapter 9) |

## Frequently asked questions

**Can I use the app without an XNAT server?**
You need to sign in to an XNAT server to reach the viewer. Once there, you can also open DICOM
files from your computer with **Import** (chapter 4), and export annotations to files
(chapter 9); saving to XNAT needs a session that is in XNAT.

**Where are my annotations stored?**
In XNAT, as scans of the session next to the images they were drawn on (chapter 2). Until you
save, they exist only in the app and in its local backup on your computer.

**Where is the local backup?**
The folder is shown under **Cache location** in **Settings › File Backup**.

**Can other tools open what I save?**
Yes. Segmentations are saved as DICOM SEG, Structures as RTSTRUCT and Measurements as SR —
standard formats that tools such as 3D Slicer and OHIF read. The app can open those formats
from other tools as well.

**Can I open annotations made in another tool?**
Yes: if they are saved in XNAT as a scan of the same session, they open with the scan they
belong to; if they are files, open them with **Import** together with the images they were made
on (chapter 4).

**Can two people work on the same annotation?**
Not at the same time. If someone saves a newer version while you have unsaved changes, the app
detects it when you save and asks what to do (chapter 9).

**How do I hide patient details before sharing my screen?**
Click **PHI** on the toolbar or press **Shift+H** (chapter 5).

**How do I get help?**
Create a report in **Settings › Issue Report**, add a note of what happened, click **Copy
Report** and send it with your question to whoever supports the app for you. **Settings ›
About** shows the version and a contact address.
