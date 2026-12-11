/**
 * Connection Store — Zustand store for XNAT connection state.
 *
 * Mirrors the service-layer pattern from viewerStore: actions delegate
 * to the IPC bridge (window.electronAPI.xnat), store holds reactive state.
 *
 * Also listens for session-expired events from the main process.
 */
import { create } from 'zustand';
import type {
  ConnectionStatus,
  XnatConnectionInfo,
  XnatLoginOptions,
  XnatLoginProgress,
  XnatProviderConfirmation,
} from '@shared/types/xnat';
import { showConfirmDialog } from './dialogStore';

/**
 * Ask before signing in through an identity provider the user has not accepted for this server
 * (docs/authentication.md, "Confirming the identity provider").
 */
export function confirmSignInProvider(c: XnatProviderConfirmation): Promise<boolean> {
  if (c.previousProviderHost) {
    return showConfirmDialog({
      title: `${c.serverHost} now signs in through ${c.providerHost}`,
      message: `Last time, ${c.serverHost} signed in through ${c.previousProviderHost}. Continue only if you know the server changed how it signs in: a different sign-in provider can also mean this is not the server you think it is.`,
      confirmLabel: 'Sign in',
    });
  }
  if (c.otherServerHost) {
    return showConfirmDialog({
      title: `Sign in to ${c.serverHost} through ${c.providerHost}?`,
      message: `You sign in to ${c.otherServerHost} through ${c.providerHost}, and ${c.serverHost} is a different server. Continue only if you know ${c.serverHost} and expected it to sign in this way: any server can name the provider of one you already use.`,
      confirmLabel: 'Sign in',
    });
  }
  return showConfirmDialog({
    title: `Sign in to ${c.serverHost} through ${c.providerHost}?`,
    message: `${c.serverHost} signs in through ${c.providerHost}, which is not part of its own domain. Continue only if you expected this server to sign in this way.`,
    confirmLabel: 'Sign in',
  });
}

interface ConnectionStore {
  // ─── State ──────────────────────────────────────────────────
  status: ConnectionStatus;
  connection: XnatConnectionInfo | null;
  error: string | null;
  /** While browser sign-in waits for the user: the identity provider's host. */
  loginHost: string | null;
  /** The last browser sign-in failed and XNAT's login window may still work. */
  canUseLoginWindow: boolean;
  /** The server a sign-in under way is for. */
  signingInTo: string | null;

  // ─── Actions ────────────────────────────────────────────────
  browserLogin: (serverUrl: string, options?: XnatLoginOptions) => Promise<boolean>;
  cancelLogin: () => Promise<void>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;

  // ─── Internal (called by event listener) ────────────────────
  _setExpired: () => void;
  _setLoginProgress: (progress: XnatLoginProgress) => void;
}

export const useConnectionStore = create<ConnectionStore>((set, get) => ({
  status: 'disconnected',
  connection: null,
  error: null,
  loginHost: null,
  canUseLoginWindow: false,
  signingInTo: null,

  browserLogin: async (serverUrl, options) => {
    set({ status: 'connecting', error: null, loginHost: null, canUseLoginWindow: false, signingInTo: serverUrl });

    try {
      const result = await window.electronAPI.xnat.browserLogin(serverUrl, options);

      if (result.confirmProvider) {
        if (await confirmSignInProvider(result.confirmProvider)) {
          return get().browserLogin(serverUrl, { ...options, confirmedProvider: result.confirmProvider.provider });
        }
        set({ status: 'disconnected', error: null, connection: null, loginHost: null, signingInTo: null });
        return false;
      }

      if (result.success && result.connection) {
        set({
          status: 'connected',
          connection: result.connection,
          error: null,
          loginHost: null,
          signingInTo: null,
        });
        return true;
      } else {
        set({
          status: result.error === 'Login cancelled' ? 'disconnected' : 'error',
          error: result.error === 'Login cancelled' ? null : (result.error || 'Login failed'),
          connection: null,
          loginHost: null,
          canUseLoginWindow: result.canUseLoginWindow === true,
          signingInTo: null,
        });
        return false;
      }
    } catch (err) {
      set({
        status: 'error',
        error: err instanceof Error ? err.message : String(err),
        connection: null,
        loginHost: null,
        signingInTo: null,
      });
      return false;
    }
  },

  cancelLogin: async () => {
    try {
      await window.electronAPI.xnat.cancelLogin();
    } catch {
      // Best-effort
    }
  },

  logout: async () => {
    try {
      await window.electronAPI.xnat.logout();
    } catch {
      // Best-effort
    }
    set({ status: 'disconnected', connection: null, error: null });
  },

  checkSession: async () => {
    try {
      const result = await window.electronAPI.xnat.validateSession();
      if (result.valid) {
        // Session is active — if we weren't already connected, update state.
        // This handles auto-reconnection by the main process session manager.
        const current = useConnectionStore.getState();
        if (current.status !== 'connected') {
          set({
            status: 'connected',
            connection: result.connection ?? current.connection,
            error: null,
          });
        }
      } else {
        // Only show "Session expired" if we were previously connected.
        // On first launch with no session, just stay disconnected without an error.
        const current = useConnectionStore.getState();
        if (current.status === 'connected' || current.connection !== null) {
          set({ status: 'disconnected', connection: null, error: 'Session expired' });
        }
        // else: first launch, no previous session — stay at initial state (no error)
      }
    } catch {
      // Only show "Connection lost" if we had an active connection
      const current = useConnectionStore.getState();
      if (current.status === 'connected' || current.connection !== null) {
        set({ status: 'disconnected', connection: null, error: 'Connection lost' });
      }
    }
  },

  _setExpired: () => {
    set({ status: 'disconnected', connection: null, error: 'Session expired' });
  },

  _setLoginProgress: (progress) => {
    if (useConnectionStore.getState().status === 'connecting') set({ loginHost: progress.host });
  },
}));

// ─── Session Expiry Listener ─────────────────────────────────────
// Register once when this module is imported. The main process sends
// 'xnat:session-expired' when keepalive detects the session is gone.
if (typeof window !== 'undefined' && window.electronAPI) {
  window.electronAPI.on('xnat:session-expired', () => {
    console.warn('[connectionStore] Session expired (notified by main process)');
    useConnectionStore.getState()._setExpired();
  });
  window.electronAPI.on('xnat:login-progress', (progress) => {
    useConnectionStore.getState()._setLoginProgress(progress as XnatLoginProgress);
  });

  // ─── Auto-detect existing session on startup ─────────────────
  // The main process session manager may have auto-reconnected using
  // saved credentials. Check immediately so the renderer reflects the
  // actual connection state without requiring the user to log in again.
  useConnectionStore.getState().checkSession();
}
