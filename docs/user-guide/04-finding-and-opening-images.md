# 4. Finding and opening images

> **Draft status.** Written from the code on `main` (2026-11-06; links section 2026-12-10). The
> XNAT browser needs a live server, so only **Import**, the leave dialog and the filter
> placeholders were checked in the built app (2026-12-10). To verify: each link case in *Opening a session from a
> link* — with an installed build, open an `xnat-workstation://open?…` link (a) while signed in
> to its server, (b) while signed out, (c) for a server not in the recent list (the question
> **Open a session from** host**?**), (d) while signed in to another server (**Switch to …?**);
> that the browser's own "open this app?" prompt appears first; the **Don't open it** link on
> the sign-in screen; the toasts for a missing session and for a scan that is not an image
> scan; whether clicking a scan loads into the active viewport or replaces
> the whole layout; where the session-level "open all" action is, if any; that dropping a
> *folder* of DICOM files is not supported (the code accepts files, not folders) — if so, say
> it plainly here and consider fixing it; the exact icons for pin and "open in XNAT".

## The XNAT browser

The browser in the sidebar follows XNAT's hierarchy (chapter 2): **projects › subjects ›
sessions › scans**. Click a project to see its subjects, a subject to see its sessions, and a
session to expand it and see its scans.

At each level a **filter** field narrows the list as you type — *Filter projects...*,
*Filter subjects...* and so on. Click **×** to clear it.

Each session row shows its label, modality, date and number of scans.

### Scans

An expanded session shows its scans in one of two views, switched with the buttons at the top:

- **Grid view** — a thumbnail of each scan with its number, description and number of frames.
- **List view** — the same information without thumbnails.

Only image scans are listed. A scan that has annotations saved against it carries a small
count: segmentations and structures (chapter 2, *What happens to your annotations*).

If a session holds no image scans, the browser says *No source scans in this session.*

## Opening a scan

- **Click** a scan to open it in the **active viewport** (the one with the light-grey outline).
  Any annotations saved against that scan open with it.
- **Shift-click** a scan to open it in a multi-planar layout — axial, sagittal and coronal views
  of the same volume (chapter 6).
- **Drag** a scan onto a viewport to open it there. This is the quickest way to put two scans
  side by side: choose a two-viewport layout from the toolbar (chapter 6), then drag one scan
  into each.

A session opens in a single-viewport layout. To lay out several of its scans at once by a
standard arrangement, use **Hanging** on the toolbar, which lists the arrangements that fit the
session:

| Arrangement | Fits | What goes where |
|---|---|---|
| CT Pre/Post Contrast | CT | Scans described as *pre*, *without*, *non-contrast* beside those described as *post*, *with contrast*, *enhanced* |
| MR Brain Standard | MR | T1 (*t1*, *mprage*, *bravo*, *spgr*), T2, FLAIR and diffusion (*dwi*, *adc*, *dti*) |
| Side by Side | any | The two largest series |
| Mammography 4-Up, Tomosynthesis 4-Up | MG | Standard four views by laterality and projection |
| Single Series | any | One series |

Arrangements match on the scans' descriptions, so a session whose series are described
unusually may not offer one. **Hanging** is greyed out when none applies.

### If you have unsaved work

If what you are about to open would leave an annotation with unsaved changes **no longer shown
in any viewport**, the app asks first: **Save**, **Discard**, or **Cancel** (stay where you
are). Opening a scan into a *second* viewport takes nothing away, so it normally does not ask.
Chapter 7 has the details; changing to a smaller layout asks the same question
(chapter 6).

## Favorites: pinned and recent

Hover over a project, subject or session and click the pin to keep it at hand. **Favorites** on
the toolbar lists your pinned items and the **five most recent sessions** you opened on this
server; choose one to jump straight to it. Pins and recents are kept on this computer, for each
server and each user, so people who share a computer and a server each see their own.

## Opening the same item in XNAT's web interface

Projects and sessions have an **Open in XNAT** button that opens the corresponding page of
XNAT's web interface in your browser — useful for checking a session's details, its other
files, or who has access.

## Opening a session from a link

A web page — a study's tracking site, a worklist, an e-mail — can carry a link that opens a
session straight in XNAT Workstation. Such links start with `xnat-workstation://` and name the
server, the project, the session and, optionally, the scan to show first. (For people who make
such pages, the link format is in [Opening a session from a web link](../open-from-link.md).)

Click the link. Your browser usually asks whether to open XNAT Workstation; allow it. The app
starts if it is not already running, and then:

- **If you are signed in to that server**, the session opens as if you had chosen it in the
  browser, showing the scan the link names. If that session is already open, only the scan is
  loaded.
- **If you are not signed in**, the sign-in screen appears with the link's server filled in and
  the note *Sign in to open the linked session.* Sign in (chapter 3), and the session opens.
  If sign-in fails or you cancel it, the link waits: sign in again within 10 minutes and it
  still opens. To forget it, click **Don't open it** in that note.
- **If you have never signed in to that server** from this computer, the app asks first:
  **Open a session from** *server***?** — saying you have not connected to it before. Click
  **Open** only if you know and trust the server; otherwise **Cancel**.
- **If you are signed in to a different server**, the app asks **Switch to** *server***?**,
  because opening the link signs you out of the server you are on. If you have unsaved
  annotations, you then get the same **Save Draft** / **Discard** choice as when signing out
  (chapter 3).

If the link names a session you cannot see — it does not exist in that project, or you do not
have access — the app says so and stays where it is. If the scan it names is not an image scan
of the session, the session opens without it.

A link that arrives while you are in the middle of signing in to the same server is opened
once you are signed in; one for another server asks you to finish or cancel that sign-in first,
then click the link again.

## Opening DICOM files from your computer

You can also open DICOM files that are on your computer rather than in XNAT — for example, a
series a colleague sent you, or a segmentation made in another tool.

- Click **Import** on the toolbar and choose one or more `.dcm` files; or
- drag the files from your file manager onto the viewport area.

Choose all the files of a series together. A DICOM SEG, RTSTRUCT or SR file opened alongside
the images it was made on is shown on them as an annotation.

Files you open this way are not uploaded anywhere. Annotations you make on them can be exported
to files (chapter 9); saving to XNAT needs a session that is in XNAT.

> **Note.** You need to be signed in to an XNAT server to reach the viewer, even if you only
> want to open local files.
