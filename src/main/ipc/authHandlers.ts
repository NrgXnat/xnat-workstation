/**
 * IPC Handlers for XNAT Authentication
 *
 * Registers ipcMain.handle() for login, logout, session validation,
 * and connection info retrieval.
 */
import { ipcMain } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import * as sessionManager from '../xnat/sessionManager';
import { testHarness } from '../testHarness';

export function registerAuthHandlers(): void {
  ipcMain.handle(IPC.XNAT_BROWSER_LOGIN, async (_event, serverUrl: string, options?: { useLoginWindow?: unknown; confirmedProvider?: unknown }) => {
    if (typeof serverUrl !== 'string' || serverUrl.trim().length === 0) {
      throw new Error('Invalid payload for xnat:browser-login: serverUrl must be a non-empty string');
    }
    return sessionManager.browserLogin(serverUrl, {
      useLoginWindow: options?.useLoginWindow === true,
      ...(typeof options?.confirmedProvider === 'string' ? { confirmedProvider: options.confirmedProvider } : {}),
    });
  });

  ipcMain.handle(IPC.XNAT_LOGIN_CANCEL, async () => {
    sessionManager.cancelLogin();
  });

  ipcMain.handle(IPC.XNAT_LOGOUT, async () => {
    return sessionManager.logout();
  });

  ipcMain.handle(IPC.XNAT_VALIDATE, async () => {
    return sessionManager.validateSession();
  });

  ipcMain.handle(IPC.XNAT_GET_CONNECTION, async () => {
    return sessionManager.getConnectionInfo();
  });

  // E2E testing: direct login without browser popup (only under the test harness, testHarness.ts)
  if (testHarness()) {
    ipcMain.handle('e2e:direct-login', async (_event, serverUrl: string, username: string, password: string) => {
      return sessionManager.directLogin(serverUrl, username, password);
    });
    console.log('[ipc] E2E direct-login handler registered');
  }

  console.log('[ipc] Auth handlers registered');
}
