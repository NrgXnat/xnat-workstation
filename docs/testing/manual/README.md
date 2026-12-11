# Manual test scripts

Scripts for what the automated suites cannot judge: real servers and sign-in providers, real
installers and operating-system integration, and whether the app's wording makes sense to a
person. Each script is written so a tester who has never read the code can run it.

| File | Area |
|---|---|
| [C2-authentication.md](C2-authentication.md) | Signing in and out, browser sign-in, session expiry |
| [C23-open-from-link.md](C23-open-from-link.md) | Opening a session from an `xnat-workstation://` link |
| [run-log-template.md](run-log-template.md) | Recording a run |

## Case format

```
### C<area>-<nn>  Title  🖥
Pre:    What must be true before step 1.
Steps:  Numbered actions.
Expect: Numbered results, one per step (or per group of steps).
Auto:   The automated tests that cover the same ground, or "manual-only" and why.
```

- `🖥` marks a case to run on **all three platforms** (macOS, Windows, Linux). Other cases need
  one platform per run, preferably a different one each time.
- Text in **bold** is on-screen wording to check exactly. Text in *italics* is descriptive. A
  wording difference is a failure: either the app or the script is wrong, and the tester says
  which they think it is.
- `Auto:` lists specs (under `e2e/specs/`) and unit tests (beside the code) that cover the
  same behaviour. A case is still run by hand when its automation runs against a stub server,
  not a real one, or cannot see the operating system.

## Before a run

- **Build.** Run the installed build under test (an RC from the Releases page), not a
  development build, unless the case says otherwise. Note its version and commit
  (Settings › Updates shows the version).
- **Servers and accounts.** The test XNAT server, its accounts and its sign-in configuration are
  described in the tester's own notes, not in this repository. Never write a password, token or
  server address that is not public into a run log.
- **Clean start.** Where a case says *fresh profile*, quit the app and move its user data folder
  aside first, then put it back after the case:

  | Platform | User data folder |
  |---|---|
  | macOS | `~/Library/Application Support/XNAT` |
  | Windows | `%APPDATA%\XNAT` |
  | Linux | `~/.config/XNAT` |

  (A development build uses `XNAT (dev)` beside it.)

- **Logs.** Where a case asks for the log, start the app from a terminal (macOS:
  `/Applications/XNAT\ Workstation.app/Contents/MacOS/XNAT\ Workstation`; Windows: the
  installed `.exe`; Linux: the AppImage) and keep the terminal output.

## Recording results

Copy [run-log-template.md](run-log-template.md) to `docs/testing/runs/<release>/<platform>-<tester>.md`
and fill in one row per case. A result is valid only for the build it was run on. For a
**Fail**, add a screenshot and open an issue; put the issue link in the row. Use **Blocked**
when the case could not be run (for example, no server with browser sign-in was available) and
say why.
