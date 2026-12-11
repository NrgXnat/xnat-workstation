# 3. Installing and signing in

> **Draft status.** Written from the code and packaging configuration on `main` (2026-12-11);
> not yet walked through on a real install. The sign-in screen and the sign-out questions were
> checked in the built app (offline). Install files are as published for v0.8.0. To
> verify:
> - the Releases link and the download links in *Installing*: update them for each release, and after the repository moves to the NrgXnat
>   organisation (GitHub redirects it until then);
> - the exact Gatekeeper (macOS) and SmartScreen (Windows) wording, if any, on first launch;
> - browser sign-in against a server that publishes it: the form shows **Continue in your
>   browser** / *Sign in at …, then come back here.*, the button reads **Waiting for your
>   browser...**, the browser shows a short "Signed in" page, and the app comes to the front by
>   itself;
> - that quitting and restarting the app, then clicking **Sign In with XNAT**, connects without
>   opening the browser; and that after signing out it opens the browser again;
> - the first-ever browser sign-in on a server that creates accounts on first login: the XNAT
>   login window opens once — confirm what the user sees and has to do there;
> - the sign-in provider question: its three wordings, and that **Cancel** returns to the form
>   with no error;
> - on a server whose sign-in provider does not identify itself (Microsoft Entra ID, for
>   example): the *Browser sign-in is not available* message and the login-window button;
> - after updating from 0.7, that the first sign-in goes through the browser once;
> - what the user sees when a session expires while annotations are open (the viewer is
>   replaced by the sign-in screen — confirm the recovery offer appears on reopening the
>   session);
> - the memory guidance, which is an estimate, not a measurement.

## System requirements

- **macOS** on Apple silicon (M1 or later), **Windows** 10 or 11 (64-bit, x64), or **Linux**
  (64-bit, x86-64). There is no build for Intel Macs.
- A graphics processor with **WebGL 2**. Almost every computer from the last decade has one;
  virtual machines and remote-desktop sessions sometimes do not. A few segmentation tools also
  use **WebGPU** where it is available, and explain themselves if it is not.
- Memory: 8 GB is enough for typical CT and MR; 16 GB or more is recommended for large volumes
  and for multi-planar views of several series at once.
- Network access to your XNAT server.

## Installing

Download the latest release by clicking the link for your platform in the table below. For
older versions, check the [Releases page](https://github.com/danielmarcus/xnat-workstation/releases)
on the project GitHub.

| Platform | Download | Install |
|---|---|---|
| macOS (Apple silicon) | [`XNAT-Workstation-0.8.0-arm64.dmg`](https://github.com/danielmarcus/xnat-workstation/releases/download/v0.8.0/XNAT-Workstation-0.8.0-arm64.dmg) | Open the `.dmg` and drag **XNAT Workstation** to Applications. |
| Windows | [`XNAT-Workstation-0.8.0-x64-setup.exe`](https://github.com/danielmarcus/xnat-workstation/releases/download/v0.8.0/XNAT-Workstation-0.8.0-x64-setup.exe) | Run it and follow the installer. |
| Windows, without installing | [`XNAT-Workstation-0.8.0-x64-portable.exe`](https://github.com/danielmarcus/xnat-workstation/releases/download/v0.8.0/XNAT-Workstation-0.8.0-x64-portable.exe) | Run it directly; nothing is installed. Useful where you cannot install software. |
| Linux, any distribution | [`XNAT-Workstation-0.8.0-x86_64.AppImage`](https://github.com/danielmarcus/xnat-workstation/releases/download/v0.8.0/XNAT-Workstation-0.8.0-x86_64.AppImage) | Make it executable (`chmod +x`, or the file's *Properties › Permissions*) and run it. |
| Linux, Debian or Ubuntu | [`XNAT-Workstation-0.8.0-amd64.deb`](https://github.com/danielmarcus/xnat-workstation/releases/download/v0.8.0/XNAT-Workstation-0.8.0-amd64.deb) | Install it with your package manager, for example `sudo apt install ./XNAT-Workstation-0.8.0-amd64.deb`. |

Release builds for macOS and Windows are signed, so they open without "unidentified developer"
warnings.

### Updates

The app checks for new versions by itself and, by default, downloads them in the background.
When an update is ready it tells you, and installs it the next time the app restarts.

**Settings › Updates** (Settings is the gear on the toolbar, or at the top right of the sign-in
screen) shows the current version, when it last checked and the status, and has:

- **Enable automatic update checks** and **Download updates automatically when found** —
  untick either to stop it;
- **Check Now**, to check straight away;
- **Restart and Install**, which becomes available once an update has downloaded.

## Signing in

1. Start the app. It opens on the **Connect to your XNAT server** screen.
2. In **Server**, type your XNAT server's address — for example `xnat.example.edu`. You can
   leave out `https://`; the app adds it. Ask your XNAT administrator if you don't know the
   address; it is the address you use for XNAT in a web browser.
3. Click **Sign In with XNAT**.

What happens next depends on how your XNAT server is set up. You do not choose; the app finds
out from the server.

**If the server supports browser sign-in**, the app hands sign-in to your usual web browser:

- Your browser opens on your institution's sign-in page. In the app, the form shows
  **Continue in your browser** — *Sign in at* the sign-in provider's address *, then come back
  here.* — and the button reads **Waiting for your browser...**.
- Sign in in the browser as you normally would. Because it is your own browser, a single
  sign-on you are already signed in to, a password manager or a security key all work as usual.
- When you are done, the browser shows a short confirmation page, which you can close, and the
  app comes back to the front, signed in.
- Changed your mind? Click **Cancel** under the message. You return to the form; nothing is
  signed in.

The browser is given up on after 10 minutes; click **Sign In with XNAT** to start again.

The very first time you sign in this way, XNAT may need to set up your account: the app then
also opens XNAT's login window once (below). Sign in there too; you will not be asked again.

**Otherwise**, a window opens showing **your server's own login page**. Sign in there — XNAT
username and password, your institution's single sign-on, or whatever your server uses. The
window closes by itself once you are in.

Either way, when it succeeds the main window appears with the XNAT browser on the left. The
connection status at the top shows the server and your username.

The servers you have signed in to are remembered: next time the most recent one is filled in,
and the **⌄** button beside the field (*Recent connections*) lists the others.

### If the app asks about a sign-in provider

With browser sign-in, your XNAT server names the **sign-in provider** — the service that checks
your password, often your institution's single sign-on. Usually the provider is part of the
server's own domain (`xnat.uni.edu` signing in through `login.uni.edu`), and the app goes
straight ahead. In three cases it asks you first:

- **The provider is on a different domain from the server**, the first time you sign in to that
  server. The question reads *Sign in to* server *through* provider*?* — for example "Sign in to
  xnat.uni.edu through idp.example.org?".
- **A server you have not signed in to before names a provider you already use for another
  server**, even one on the same domain. The question has the same title, and names the other
  server you sign in to through that provider.
- **A server you have signed in to before now names a different provider.** The question reads
  server *now signs in through* new provider, and reminds you which provider it used last time.

Click **Sign in** only if you expected it: your institution's sign-in service is hosted by an
outside company, for example, or your XNAT administrator has told you sign-in is changing. If
you are not sure, click **Cancel** — you return to the sign-in form with nothing signed in — and
check with your XNAT administrator, or that you typed the server's address correctly.

Once you click **Sign in** and the sign-in succeeds, the app remembers that the server uses that
provider and does not ask again unless the provider changes.

### If sign-in does not work

| What you see | What to do |
|---|---|
| A red message under **Server**, with **Use the XNAT login window instead** | Browser sign-in failed or timed out. Read the message; then try **Sign In with XNAT** again, or click **Use the XNAT login window instead** to sign in through XNAT's own login page. |
| The login window says the page cannot be reached | Check the address (try it in a web browser), and your network or VPN. |
| *Could not connect securely to* server*: its security certificate …* | The message says what is wrong with the server's certificate: it is not from an authority your computer trusts, it has expired, or it was issued for a different address. Check that you typed the address correctly, and, for an expired certificate, that your computer's date and time are right. Otherwise do not work around it: contact your XNAT administrator. |
| *Browser sign-in is not available for this server* | The server's sign-in provider does not identify itself in its replies, which the app requires for browser sign-in. Microsoft Entra ID is one such provider. Click **Use the XNAT login window instead** to sign in through XNAT's own login page. |
| In the login window, your institution's sign-in page says sign-in from this browser is blocked (seen with Google sign-in) | Some sign-in providers refuse embedded windows. Ask your XNAT administrator whether the server can offer browser sign-in, or about an XNAT alias token. |
| You closed the login window, or clicked **Cancel** | Nothing happens and you stay on the connect screen. Click **Sign In with XNAT** again. |

The app works with one XNAT server at a time. Signing in to another server signs you out of the
first.

## Staying signed in

**After browser sign-in**, the app stays signed in across restarts: quit it, start it again,
click **Sign In with XNAT**, and it connects without opening your browser. (Where the
computer offers no secure storage for this — some Linux desktops — you sign in through the
browser each time.) Signing out ends this; the next sign-in goes through the browser again.

After updating from version 0.7 to 0.8, the first sign-in goes through your browser once more:
0.8 keeps each stored sign-in for the exact server address you used, and does not reuse the
earlier ones.

While the app is open it keeps your XNAT session alive, so you are not signed out in the middle
of a long annotation. You will be signed out if:

- the XNAT server is restarted, or ends sessions on its own schedule;
- your network connection drops long enough for the server to forget you;
- after browser sign-in, your sign-in provider ends your session or refuses to renew it (for
  example, you signed out of single sign-on elsewhere, or its session reached its time limit).

When that happens the app returns to the connect screen with **Session expired** or
**Connection lost**. Sign in again and reopen your session. Annotations you had not saved are
kept in a local backup while you work; when you reopen the session, the app offers to restore
them (chapter 9).

## Signing out

Click the disconnect button beside your username in the connection status (its tooltip reads
*Disconnect from XNAT*). If you have
unsaved annotations the app asks first:

- **Save Draft** keeps a recoverable copy before signing you out; you are offered it the next
  time you open that session.
- **Discard** asks you to confirm (**Disconnect and discard unsaved annotations?**), then signs
  you out without keeping your changes.
- **Cancel** (or **Esc**) keeps you signed in, with your work as it was.

Signing out ends your session on the XNAT server as well as in the app. After browser sign-in it
also ends the app's stored sign-in, so the next sign-in goes through your browser again. It does
not sign you out of your browser or your institution's single sign-on.
