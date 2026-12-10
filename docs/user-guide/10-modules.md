# 10. Modules

> **Draft status.** Written from the code on `main` (2026-12-10) and checked in the built app:
> installing an unsigned module (the *Intensity threshold* example) through **Install module…**,
> its confirmation, the installed list, and running it from the Operation menu through to
> **Commit**. Not checked: a packaged release, where the open-source edition's two example
> modules should appear as **Bundled**; installing a signed module and adding a trusted
> publisher; turning off **Allow community modules**; the **Refused** state.

A **module** is an add-on segmentation method — an algorithm someone has packaged so that it
runs inside XNAT Workstation. Installed modules appear as operations: under **Modules** in the
Annotations side panel's **Operation** menu, next to the built-in ones. They work like any other
operation (chapter 8): you choose options and a scope, look at a preview, and commit it or
discard it.

## Where modules come from

| Badge | Meaning |
|---|---|
| **Bundled** | Came with this edition of the app. The open-source edition includes two examples: *Intensity threshold* and *Post-op edema* |
| **Verified** | Installed by you, and signed by a publisher you (or your edition) have chosen to trust |
| **Community** | Installed by you, and either not signed or signed by a publisher you have not trusted |

A module file ends in `.xwmodule`. You get one from its publisher — a colleague, a lab, a
vendor.

## Installing a module

1. Open **Settings** (the gear on the toolbar) › **Modules**.
2. Click **Install module…** and choose the `.xwmodule` file, or drag the file onto that page.
3. For a Community module, the app shows what you are about to install and asks you to
   confirm: the name and version, the **Publisher**, the **Signature** (*Not signed*, or which
   key signed it), what the module **Reads** (for example *the image*, or the image and the
   segments) and what it **Writes** (for example *adds to the active segment*). If it would
   replace an installed version, that is shown as well. Click **Install** only if you trust
   where it came from; otherwise **Cancel**.

![Settings › Modules asking "Install Intensity threshold 1.0.0? It is a community module.", with Publisher XNAT Workstation examples, Signature Not signed, Reads the image, Writes adds to the active segment, and the buttons Install and Cancel.](images/ch10-module-confirm.png)

A Verified module installs without that question.

The module then appears under **Installed modules**, with its badge, version and publisher.

![Settings › Modules after installing: Installed modules lists Intensity threshold 1.0.0 from XNAT Workstation examples, marked Community, with Enabled ticked and a Remove button.](images/ch10-module-installed.png)

### Managing installed modules

- Untick **Enabled** to hide a module from the Operation menu without removing it.
- **Remove** uninstalls it. Bundled modules cannot be removed, only disabled.
- A module that fails the app's checks — for example, its files have changed since it was
  installed — is listed as **Refused**, with the reason, and cannot be run. Remove it and
  install a fresh copy from its publisher.

### Trusted publishers

A publisher who signs their modules can give you their key file (`public.json`). Under
**Trusted publishers**, click **Add trusted publisher…** and choose that file: modules they sign
then install as **Verified**, without the confirmation. **Remove** next to a publisher stops
trusting them; their modules become Community.

A signature tells you who published a module and that it has not been changed since. It is not
a review of what the module does.

### Allowing community modules

**Allow community modules (unsigned, or signed by a publisher you have not trusted)** is on by
default. Untick it to allow only Bundled and Verified modules.

## Running a module

1. Open a scan, select (or create) a Segmentation and make the segment you want to work on
   active.
2. Click **Open an operation…** above the toolbox and choose the module under **Modules**.
3. The drawer shows the module's badge, publisher, version and description, then its own
   options (the threshold example has **From** and **To**), the **Scope** — **Slice**,
   **Range**, **Volume** or **ROI limit** — and an estimate of how much data it will process.
   **More** holds less-used options; **Log** shows the module's messages.
4. Click **Run**. While it runs, **Cancel run** stops it.
5. The result appears as a preview over the image — the bar at the top of the viewport says
   how many voxels it would add or remove. Hold **\\** to compare with the segment as it is
   now. **Commit** (**Enter**) applies it as one undo step; **Discard** (**Esc**) throws it away.

![The Intensity threshold module in the operation drawer: Community badge, publisher and version, description, From 200 HU and To 3000 HU sliders, Scope Slice/Range/Volume/ROI limit, "262 k voxels · est. 2 MB", More, Log, and the Run, Commit and Discard buttons.](images/ch10-module-sheet.png)

![The preview of the module's result: the bright regions hatched in the segment's colour, and a bar reading "Preview · Intensity threshold · +1,488 voxels" with Commit, Discard and "hold \ to compare".](images/ch10-module-preview.png)

As with every operation, a locked or approved segment can be previewed but not changed.

## What a module can and cannot do

Each run takes place in a separate, closed-off part of the app (a sandbox). A module:

- sees only the data it declared — the image, and the segments if it said it needs them — for
  the scope you chose;
- cannot reach the network, XNAT or your files;
- cannot change anything by itself: it hands back a proposed result, which you see as a preview
  and which changes nothing until you commit it.

A run is stopped automatically if it goes on for too long. A module can still produce a poor
result, so review its preview as you would your own drawing.
