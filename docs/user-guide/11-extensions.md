# 11. Extensions

> **Draft status.** Written from the code on `main` (2026-12-10). The open-source edition ships
> no extensions. **Settings › Extensions** was checked in the built app with the repository's
> example extension, which could not become active in the test environment (it needs the
> computer's secure storage). To verify, in an edition with an active extension: the sidebar
> tab, a toolbar item, a full-window view and **← Back to viewer**, an extension's settings
> page, its commands in ⌘K and its keys in **Settings › Hotkeys**.

Some editions of XNAT Workstation — versions built and distributed by a particular
organisation — include **extensions**: additional features built on the app, such as a worklist
of cases to review. Extensions come with the edition you installed; you do not install them
yourself. The open-source edition has none, and in it the **Extensions** settings page does not
appear.

## Where extensions appear

An extension can add any of these:

- **A sidebar tab.** The sidebar then has tabs along its top: **Browse** (the XNAT browser) and
  the extension's. If there are more tabs than fit, the rest are under a **More sidebar tabs**
  button.
- **Toolbar items**, just left of the **PHI** / **Annotate** / **Tags** group on the toolbar.
- **A full-window view** that covers the viewer — for example a list of cases. While it is open
  the viewer's toolbar controls are greyed out. **← Back to viewer**, or **Esc**, returns to
  the images.
- **Commands and keyboard shortcuts.** Extension commands can be found with ⌘K / Ctrl+K, and
  their keys appear in **Settings › Hotkeys**, where you can change them like any other.
  **N** and **Shift+N** are kept free for extensions (for example *next case* and *previous
  case*).
- **A settings page**, reached from **Settings › Extensions**.

An extension acts as you: it can see and change in XNAT only what your XNAT account can.

## Settings › Extensions

This page lists the edition's extensions, each with its version, publisher and state:

| State | Meaning |
|---|---|
| **Active** | Running. If the extension has tiers, the tier is shown (*Active · Basic*) |
| **Inactive** | Installed but not running, with the reason below it — for example no licence for this XNAT server |
| **Refused** | The app's checks on the extension failed, with the reason; it does not run |
| **Disabled** | Turned off by you |

- Untick **Enabled** to turn an extension off; tick it again to turn it back on.
- An extension with several features lists them: ✓ for those you have, 🔒 *— not in your
  licence* for those you do not.
- **Contacts:** lists any internet addresses the extension connects to, other than your XNAT
  server.
- **Settings…** opens the extension's own settings page, if it has one. It stays available
  while the extension is inactive, since that is often where a licence is entered.

Licences, if an extension needs one, come from the organisation that provides your edition;
ask them, or your XNAT administrator, if an extension shows as inactive.
