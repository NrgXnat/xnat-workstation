# C2 — Authentication and session

How the app signs in to XNAT, keeps the session, and signs out. Background:
[docs/authentication.md](../../authentication.md) (how each sign-in path works) and the user
guide's chapter 3 (what users are told).

The app signs in one of two ways, and the user does not choose:

- **Browser sign-in**, when the server publishes a discovery document naming its sign-in
  provider: the system browser opens, and the app holds a token.
- **The login window**, everywhere else: XNAT's own login page opens in a window of the app.

## What you need

| Need | For cases |
|---|---|
| The test XNAT with a **local account** (username and password) | C2-01, 04, 06, 08–10 |
| A server that signs in through **LDAP**, and one through **institutional SSO** in the login window. Use the test server where it is configured; otherwise one production server, **read-only**: sign in, browse, sign out, nothing else | C2-02, C2-03 |
| A server that offers **browser sign-in** (publishes `/.well-known/oauth-protected-resource`), with an account at its sign-in provider | C2-11, 12, 14, 15 |
| Someone who can **end sessions** on the test XNAT (restart it, or an administrator) and at its sign-in provider (end the user's sessions, or revoke the token) | C2-08, 09, 14, 15 |
| A server with a **self-signed or expired certificate**, or a host name the certificate does not cover. A local `https` server with a self-signed certificate will do | C2-07 |
| Two accounts on the test XNAT, ideally with different projects | C2-10 |
| For C2-16: an unpackaged build (`npm run build`, then `npx electron .`) and the discovery override `XNAT_WORKSTATION_DISCOVERY` (docs/authentication.md, *Development override*), unless a real server's provider is on another domain | C2-16 |

Where a server with browser sign-in is not available, mark C2-11 to C2-15 **Blocked**, not
Pass: the automated suite tests them only against a stub provider.

---

### C2-01  Sign in with a local account (login window)  🖥
Pre:    Fresh profile. The test XNAT does **not** offer browser sign-in, or use a server that
        does not.
Steps:  1. Start the app.
        2. Type the test server's address in **Server** and click **Sign In with XNAT**.
        3. In the window that opens, sign in with the local account.
        4. Look at the connection status at the top of the main window.
        5. Click **Disconnect from XNAT** (the button beside the username), then look at the
           login screen.
Expect: 1. The login screen reads **Connect to your XNAT server**, with a **Server** field and a
           disabled **Sign In with XNAT** button (enabled once the field has text). The footer
           reads **Signs in through your browser, or XNAT's login page in a secure window**.
        2. The button shows a spinner and **Connecting...**; a window opens on XNAT's own
           login page, sized to it.
        3. The window closes by itself; the main window shows the XNAT browser on the left.
        4. The server and the username are shown.
        5. The login screen returns with the server filled in. The **⌄** button beside the field
           (**Recent connections**) lists it under **Recent Servers**.
Auto:   e2e `auth/login` (form, button state, login window against a stub server);
        `LoginForm.test.tsx`. Manual for a real XNAT login page and window sizing.

### C2-02  Sign in through LDAP
Pre:    A server whose login page offers LDAP.
Steps:  1. Sign in as in C2-01, choosing the LDAP option on the server's login page.
        2. Browse to a project and open a session.
Expect: 1. As C2-01 steps 3–4; the username is the LDAP user's XNAT username.
        2. Images load.
Auto:   manual-only: needs a real directory server.

### C2-03  Sign in through institutional SSO in the login window
Pre:    A server whose login page sends you to an SSO provider (OpenID Connect or SAML), and
        which does **not** offer browser sign-in.
Steps:  1. Sign in as in C2-01, following the SSO pages inside the login window.
        2. Browse to a project and open a session.
Expect: 1. The SSO pages work inside the window (redirects, multi-factor prompt if any), and
           the window closes by itself when XNAT has signed you in.
        2. Images load.
Notes:  Some providers (Google among them) refuse to sign in inside an app's window and show
        their own "browser not supported" page. That is expected; record which provider.
Auto:   manual-only: needs a real provider.

### C2-04  Wrong password
Pre:    Login window path (as C2-01).
Steps:  1. In the login window, enter a wrong password and submit.
        2. Then enter the right one.
        3. Repeat step 1, then close the login window instead.
Expect: 1. XNAT's own page shows its error; the window stays open; the app shows nothing.
        2. As C2-01 step 3.
        3. The app returns to the login screen with **no error** and the server still filled in.
Auto:   e2e `auth/login` (cancel path, stub); manual for XNAT's page.

### C2-05  Unreachable server
Pre:    Signed out.
Steps:  1. Enter `https://xnat.invalid` and click **Sign In with XNAT**.
        2. Enter the test server's address with the network off (Wi-Fi off, or VPN down when
           the server needs it) and click **Sign In with XNAT**.
        3. Turn the network back on and sign in.
Expect: 1–2. Within about 10 seconds a red message appears under the field, starting **Failed
           to load login page:** and naming the network error (for example
           `ERR_NAME_NOT_RESOLVED`). No window is left open. The button is usable again.
        3. Sign-in works; no error is left on screen.
Auto:   `browserLogin.test.ts`, `sessionManager.test.ts` (stubbed failures). Manual for real
        network errors and the wording.

### C2-06  How the server address is typed
Pre:    Signed out. The test server's address is `https://<host>` (and, if it is installed
        under a path, `https://<host>/<path>`).
Steps:  Sign in with each of these, signing out between them:
        1. `<host>` (no scheme).
        2. `https://<host>/` (trailing slash).
        3. `HTTPS://<HOST>` in capitals, if the server accepts it.
        4. If the server is under a path: `https://<host>/<path>/`.
        5. Open the **Recent connections** list.
Expect: 1–4. Each signs in. The connection status shows `https://<host>` (or with the path)
           with no trailing slash.
        5. Each server is listed **once**, not once per spelling.
Auto:   `LoginForm.test.tsx` (normalisation), `src/shared/openLink.test.ts` (`sameServer`).
        Manual for a server under a path.

### C2-07  Untrusted certificate  🖥
Pre:    A server with a self-signed, expired or mismatched certificate.
Steps:  1. Sign in to it.
        2. If the operating system offers a way to trust the certificate, do **not** use it.
Expect: 1. Sign-in is refused. A red message under the field reads **Could not connect securely
           to** *host* **: its security certificate** *what is wrong with it* **, so the app did
           not connect. Check the server address; if it is right, contact your XNAT
           administrator.** followed by the error's name in brackets (for example
           `(ERR_CERT_AUTHORITY_INVALID)`). *What is wrong* matches the certificate: **is not from
           an authority this computer trusts (it may be self-signed)**, **has expired or is not
           valid yet**, or **was issued for a different address**. No login window shows the
           server's page, the app offers no way to continue anyway, and **Sign In with XNAT** can
           be clicked again.
Auto:   e2e `signin/untrusted-certificate` (a self-signed certificate); `browserLogin.test.ts`
        (each kind of certificate error). Manual for an expired and a mismatched certificate on a
        real server.

### C2-08  Session ends while idle, with unsaved work
Pre:    Signed in through the **login window**. A session open with a new Segmentation, a few
        brush strokes, **not saved**.
Steps:  1. Leave the app idle for longer than the server's session timeout (ask the server's
           administrator; often 15–30 minutes). Then use the app.
        2. Ask the administrator to end the session (restart XNAT, or end it from the server).
           Then scroll through slices, and open another scan.
        3. Sign in again and open the same session.
Expect: 1. Still signed in: the app keeps the session alive while it runs.
        2. On the next request to XNAT the app returns to the login screen with **Session
           expired** (or **Connection lost** if the server is down). No crash, no blank window.
        3. The app offers to restore the unsaved Segmentation from its local backup. Restoring
           brings back the brush strokes.
Auto:   `sessionManager.test.ts` (keepalive, expiry teardown); `connectionStore` tests.
        Manual: a real server's timeout, and the recovery offer after a real expiry.

### C2-09  Session ends during a save
Pre:    As C2-08, with a larger Segmentation (several hundred painted slices, so the save takes
        a few seconds).
Steps:  1. Click the container's save button, and while it is saving, have the session ended
           (or turn the network off).
        2. Sign in again and open the session.
Expect: 1. The save fails visibly (the row does not show as saved). The app returns to the
           login screen. Nothing is half-written: in XNAT's web interface the session has either
           no new scan or a complete one.
        2. The annotations are either in XNAT (if the save finished) or offered for recovery.
           Nothing is lost.
Auto:   manual-only: the timing needs a real server (see the plan's G3 for automating it).

### C2-10  Sign out, then another user signs in
Pre:    Signed in as user A, with a project pinned (its **Pin** button in the XNAT browser)
        and a session open with a saved annotation and an unsaved one.
Steps:  1. Click **Disconnect from XNAT**.
        2. In the **Unsaved Annotations** dialog, click **Cancel**.
        3. Disconnect again; click **Discard**; in **Discard Unsaved Annotations**, click
           **Disconnect**.
        4. Sign in as user B.
        5. Disconnect as B and sign in as A with **Save Draft** instead of Discard in step 3,
           then reopen A's session.
Expect: 1. The **Unsaved Annotations** dialog offers **Save Draft**, **Discard** and **Cancel**.
        2. Still signed in; the work is as it was.
        3. The login screen.
        4. None of A's images or annotations are visible, and the XNAT browser lists only B's
           projects. The bookmarks button (the star) has the tooltip **No pinned or recent items**: A's
           bookmarks and recent sessions are A's alone.
        5. A is offered the draft, and A's bookmarks and recent sessions are back.
Auto:   e2e `transport/sign-out-unsaved` (dialog, Cancel / Esc / backdrop),
        `signin/bookmarks-per-user` (bookmarks per user, against a stand-in server);
        `confirmDisconnect` and `pinnedItems` unit tests. Manual for a real second user.

### C2-11  Browser sign-in  🖥
Pre:    Fresh profile. A server that offers browser sign-in, its provider on the server's own
        domain (or already accepted, see C2-16). Your default browser open and **not** signed in
        to the provider.
Steps:  1. Enter the server's address and click **Sign In with XNAT**.
        2. In the browser, sign in. Use whatever the provider offers: password manager,
           multi-factor, passkey or security key.
        3. Look at the browser tab and the app.
        4. Sign out of the app, then sign in again while the browser is still signed in to the
           provider.
Expect: 1. The default browser opens on the provider's page. The app shows **Continue in your
           browser** and **Sign in at** *provider host* **, then come back here.**, and the
           button reads **Waiting for your browser...**.
        2. The provider's normal page; the password manager and passkey work as in any browser.
        3. The browser shows a short **Signed in** page. The app comes to the front by itself,
           signed in, with the username in the connection status.
        4. The provider does not ask for a password again (single sign-on); the app signs in.
Notes:  The first sign-in of a user XNAT has not seen before may also open XNAT's login window
        once, to create the account. Record what the user has to do there.
Auto:   e2e against a stub provider; `oidcLogin.test.ts`, `oidcDiscovery.test.ts`,
        `sessionManager.test.ts`. Manual for a real provider, browser and the app coming forward.

### C2-12  Browser sign-in abandoned
Pre:    As C2-11.
Steps:  1. Click **Sign In with XNAT**; when the browser opens, click **Cancel** in the app.
        2. Start again; this time close the browser tab without signing in. Wait.
        3. Start again; in the browser, decline (if the provider offers a **Deny** / **Cancel**
           on its consent page).
        4. After 2 or 3, click **Use the XNAT login window instead**.
Expect: 1. The app returns to the form at once, with no error.
        2. The app keeps waiting. After 10 minutes it shows **Sign-in timed out. Try again, or use
           the XNAT login window.** with **Use the XNAT login window instead** under it.
        3. **Sign-in was declined.** with the same button.
        4. XNAT's login window opens, and signing in there works.
Auto:   `oidcLogin.test.ts` (timeout, cancel, access_denied); `LoginForm.test.tsx`. Manual for a
        real browser and the 10-minute wait.

### C2-13  A server without browser sign-in
Pre:    A server that does not publish the discovery document (most servers).
Steps:  1. Sign in.
Expect: 1. The login window opens straight away, as in C2-01. The browser does not open, and
           there is no noticeable delay before the window.
Auto:   `oidcDiscovery.test.ts` (missing, malformed and mismatched documents fall back);
        e2e `auth/login`.

### C2-14  Staying signed in after browser sign-in
Pre:    Signed in through the browser (C2-11). macOS, Windows, or a Linux desktop with a
        keyring (GNOME Keyring or KWallet).
Steps:  1. Quit the app. Start it, and click **Sign In with XNAT**.
        2. Quit and start again. Have the provider's administrator end your session at the
           provider (or revoke the app's token). Click **Sign In with XNAT**.
        3. Sign in, open a session, paint an unsaved stroke, then have the provider end your
           session again, and keep working for a few minutes.
        4. Sign out, quit, start, and click **Sign In with XNAT**.
        5. Linux without a keyring (for example a minimal window manager): repeat step 1.
Expect: 1. Signed in without the browser opening.
        2. The browser opens for a normal sign-in.
        3. Within a few minutes (when the app next renews its token) it returns to the login
           screen with **Session expired**. Signing in again and reopening the session offers
           the unsaved stroke for recovery.
        4. The browser opens: signing out ended the stored sign-in.
        5. The browser opens: without secure storage the app keeps nothing between runs.
Auto:   `oidcSession.test.ts` (refresh, invalid_grant, revocation, storage);
        `sessionManager.test.ts`. Manual for real storage and a real provider.

### C2-15  Token renewal under load
Pre:    Signed in through the browser. Ask the provider's administrator for the access token's
        lifetime (often 5 minutes).
Steps:  1. Open a large session and keep scrolling and loading scans across more than one
           token lifetime.
        2. Just before a lifetime ends, start loading a large scan.
        3. Paint, and save the Segmentation across a lifetime boundary.
        4. Put the computer to sleep for longer than a lifetime, wake it, and load a scan.
Expect: 1–4. No sign-in prompt, no failed image, no failed save. Images that were loading when
           the token was renewed finish.
Auto:   `oidcSession.test.ts` (single-flight refresh, refresh before expiry, retry on 401).
        Manual for real timing and sleep.

### C2-16  Sign-in provider on another domain
Pre:    Fresh profile. A browser sign-in server whose provider is on a **different domain**
        from the server (for example server `xnat.uni.edu`, provider `idp.example.org`).
        Without one, use an unpackaged build with `XNAT_WORKSTATION_DISCOVERY` pointing at a
        document that names such a provider.
Steps:  1. Click **Sign In with XNAT**.
        2. Click **Cancel**.
        3. Sign in again and click **Sign in**; complete the sign-in. Sign out.
        4. Sign in again.
        5. Change the server's provider (or the document) to a third host and sign in again.
Expect: 1. Before the browser opens, a dialog: **Sign in to** *server host* **through**
           *provider host* **?**, explaining that the provider is not part of the server's own
           domain, with **Sign in** and **Cancel**.
        2. Back on the form: no error, nothing signed in, the browser not opened.
        3. The browser sign-in of C2-11.
        4. No dialog.
        5. A dialog titled *server host* **now signs in through** *new provider host*, naming the
           previous provider; **Cancel** and **Sign in** as before.
Auto:   e2e `signin/sign-in-provider` (steps 1–4, stub provider); `signInProviders.test.ts`.
        Manual for a real provider and the dialog's wording.
