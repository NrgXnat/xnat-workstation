# C23 — Opening a session from a link  🖥

A web page can open an XNAT session in the app with an `xnat-workstation://` link. Background:
[docs/open-from-link.md](../../open-from-link.md). Every case here runs on **all three
platforms**: each registers the link scheme differently (macOS Info.plist, the Windows
installer and registry, the Linux `.desktop` file), and the automated suite cannot click a link
in a real browser.

## What you need

- The **installed** build under test. A development build registers itself as the handler only
  on Windows.
- The test XNAT, a project on it, and a session with at least two image scans. Note the
  project ID, the session's experiment ID (accession number, for example `XNAT_E00012`) and
  two scan IDs.
- A second XNAT server you can sign in to (any one; it is only signed in to), for C23-04.
- A web page with the links. Save this as `links.html` on the desktop, filling in the values,
  and open it in the default browser:

  ```html
  <!doctype html><meta charset="utf-8"><title>Link test</title>
  <script>
    const server = 'https://xnat.example.org';   // the test XNAT
    const other = 'https://other.example.org';   // a server never connected to (C23-03)
    const project = 'PROJ01', session = 'XNAT_E00012', scan = '4', scan2 = '5';
    const link = (p) => 'xnat-workstation://open?' + new URLSearchParams(p);
    const links = {
      'Session': link({ server, project, session }),
      'Session, scan': link({ server, project, session, scan }),
      'Session, other scan': link({ server, project, session, scan: scan2 }),
      'Session, not an image scan': link({ server, project, session, scan: 'NOPE' }),
      'Unknown session': link({ server, project, session: 'XNAT_E99999999' }),
      'Never-connected server': link({ server: other, project, session }),
      'Bad: http to a remote host': link({ server: server.replace('https:', 'http:'), project, session }),
      'Bad: no project': link({ server, session }),
      'Bad: characters': link({ server, project: '../etc', session }),
      'Bad: not a URL': 'xnat-workstation://open?server=%zz',
    };
    for (const [name, href] of Object.entries(links))
      document.write(`<p><a href="${href.replace(/"/g, '&quot;')}">${name}</a></p>`);
  </script>
  ```

  Browsers usually ask before opening an app ("Open XNAT Workstation?"). Allow it each time;
  do **not** tick "always allow" until C23-01 has been run once with the question.

On Windows and Linux, keep a terminal open for the log where a case asks for it (see the
README, *Logs*).

---

### C23-01  A link opens the app and the session  🖥
Pre:    Installed build, signed in to the test XNAT earlier (it is in **Recent Servers**), but
        the app **not running**.
Steps:  1. Click **Session** on the test page.
        2. With the app now running and signed in, click **Session, scan**.
        3. Click **Session, other scan**.
        4. Click **Session, not an image scan**.
        5. Click **Unknown session**.
Expect: 1. The browser asks before opening the app (wording is the browser's). The app starts
           and sign-in to the test server begins at once, without a question (the login window
           opens, or the browser for browser sign-in). Once signed in, the session opens as if
           chosen in the XNAT browser.
        2. The app comes to the front and shows that scan. The session is not reloaded from
           scratch.
        3. Only the scan changes.
        4. A warning toast: **Scan NOPE is not an image scan of** *session label* **; opening
           the session.**, and the session shows as in step 1.
        5. An error toast: **Session XNAT_E99999999 was not found in project** *project* **, or
           you cannot access it.** Nothing else changes.
Auto:   e2e `links/open-from-link` (delivers the link to the running app, stub server);
        `src/shared/openLink.test.ts`. Manual for the operating system's handler, launching a
        closed app, and coming to the front.

### C23-02  Not signed in: the link waits for sign-in  🖥
Pre:    The app running on the login screen, not signed in.
Steps:  1. Click **Session, scan**.
        2. Complete the sign-in.
        3. Sign out. Click **Session, scan**, then close the login window (or **Cancel** a
           browser sign-in). Click **Sign In with XNAT** and complete the sign-in.
        4. Sign out. Click the link, cancel the sign-in, and click **Don't open it**. Sign in.
        5. Sign out. Click the link, cancel the sign-in, wait **11 minutes**, then sign in.
        6. Sign out. Click **Sign In with XNAT** for the test server, and while it is waiting,
           click **Session, scan**; then click **Never-connected server**. Finish the sign-in.
Expect: 1. Sign-in starts at once for the link's server (login window or browser), and the
           login screen shows **Sign in to open the linked session.** with **Don't open it**.
        2. The session opens on the linked scan.
        3. The server is still filled in and the hint still shows; signing in opens the session.
        4. The hint disappears; signing in opens nothing.
        5. Signing in opens nothing (the link has expired).
        6. The first link: a toast **Will open** *session* **after you sign in.** The second: a
           toast **Finish or cancel signing in to** *test server* **first, then open the link
           again.** After sign-in, the first link's session opens.
Auto:   e2e `links/open-from-link` (sign-in starts, the server is kept); `useOpenLink.test.ts`
        (waiting links, expiry). Manual for real sign-in and the 10-minute wait.

### C23-03  A server never connected to  🖥
Pre:    Signed out, or signed in to the test server. `other` on the test page is a server not in
        **Recent Servers**.
Steps:  1. Click **Never-connected server**, and click **Cancel**.
        2. Click it again, and click **Open**.
Expect: 1. A dialog **Open a session from** *other host* **?**, saying you have not connected to
           it before, naming its full address, and advising to open it only if you trust the
           server. If signed in, it also says **Opening it signs you out of** *test server*.
           Cancel: nothing changes, and you stay signed in.
        2. Sign-in to that server starts (if it does not exist, the sign-in fails with an error,
           which is fine for this case).
Auto:   e2e `links/open-from-link` (asks first, Cancel changes nothing).

### C23-04  Signed in to another server  🖥
Pre:    Signed in to the second server, a session open with an **unsaved** annotation. The
        test server is in **Recent Servers**.
Steps:  1. Click **Session** on the test page; click **Cancel**.
        2. Click it again; click **Switch**; in **Unsaved Annotations**, click **Cancel**.
        3. Click it again; **Switch**; **Save Draft**.
Expect: 1. A dialog **Switch to** *test server* **?**, saying the link opens a session there and
           **Opening it signs you out of** *second server*. Cancel: nothing changes.
        2. The unsaved-annotations dialog of C2-10; Cancel keeps you signed in to the second
           server with the work intact.
        3. You are signed out of the second server, sign-in to the test server starts, and the
           session opens after it. Signing in to the second server again and reopening its
           session offers the draft.
Auto:   `useOpenLink` unit tests; e2e `transport/sign-out-unsaved` (the dialog). Manual for the
        whole sequence.

### C23-05  Malformed links are ignored  🖥
Pre:    The app running and signed in to the test server, started from a terminal.
Steps:  1. Click each **Bad:** link on the test page.
        2. Read the terminal output.
Expect: 1. Nothing happens in the app: no dialog, no toast, no sign-in, no window brought to
           the front beyond what the browser itself does.
        2. One line per link, `[openLink] Ignored a link:` followed by a short reason. The link
           itself, and its server or IDs, are **not** printed.
Auto:   `src/shared/openLink.test.ts` (each malformed form); e2e `links/open-from-link`
        (an invalid link does nothing). Manual for links arriving from a real browser.

### C23-06  Only one copy runs  🖥
Pre:    The installed build running.
Steps:  1. Start the app again (from the Start menu, Dock, or launcher).
        2. Click **Session** on the test page.
        3. If two editions or a development build are installed: start the development build
           (`npm run dev`) beside the installed app.
Expect: 1. No second window or second Dock / taskbar icon; the running app comes to the front.
        2. The link goes to the running app; no second copy stays open.
        3. Both run (the development build is named **XNAT (dev)** with its own settings). Note
           which one links open in: the operating system chooses.
Auto:   manual-only: needs the operating system's launcher.

### C23-07  Uninstalling removes the link handler
Pre:    Windows (installer build) or Linux (`.deb`). The app installed and links working.
Steps:  1. Windows: uninstall from *Settings › Apps*. Linux: `sudo apt remove xnat-workstation`.
        2. Click **Session** on the test page.
        3. Windows only: install again, then install an update over it (or reinstall the same
           version), and click the link.
Expect: 1. Uninstall completes; no XNAT process is left running.
        2. The browser no longer offers to open the app (it may do nothing, or say no app can
           open the link).
        3. Links work after the reinstall and after the update (an update must not remove the
           registration).
Notes:  macOS has no uninstaller: after moving the app to the Trash, the system may keep the
        handler until it notices; record what happens rather than failing the case.
Auto:   manual-only: installers.
