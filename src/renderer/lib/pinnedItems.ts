/**
 * Pinned Items & Recent Sessions — localStorage persistence.
 *
 * Centralizes all bookmark/recent-session storage logic.
 * Items are scoped per XNAT server URL **and user**: two people signing in to the same server
 * on one computer each see only their own. Items saved before the username was recorded
 * belong to whoever next signs in to their server (adoptUnowned).
 */

// ─── Types ────────────────────────────────────────────────────────

/** Whose bookmarks: the server signed in to, and the user signed in as. */
export interface BookmarkScope {
  serverUrl: string;
  username: string;
}

export interface PinnedProject {
  type: 'project';
  serverUrl: string;
  /** The user who made it; absent on items saved before it was recorded. */
  username?: string;
  projectId: string;
  projectName: string;
  timestamp: number;
}

export interface PinnedSubject {
  type: 'subject';
  serverUrl: string;
  username?: string;
  projectId: string;
  projectName: string;
  subjectId: string;
  subjectLabel: string;
  timestamp: number;
}

export interface PinnedSession {
  type: 'session';
  serverUrl: string;
  username?: string;
  projectId: string;
  projectName: string;
  subjectId: string;
  subjectLabel: string;
  sessionId: string;
  sessionLabel: string;
  timestamp: number;
}

export type PinnedItem = PinnedProject | PinnedSubject | PinnedSession;

export interface RecentSession {
  serverUrl: string;
  username?: string;
  projectId: string;
  projectName: string;
  subjectId: string;
  subjectLabel: string;
  sessionId: string;
  sessionLabel: string;
  timestamp: number;
}

/** Target for programmatic navigation of the XnatBrowser. */
export interface NavigateToTarget {
  type: 'project' | 'subject' | 'session';
  projectId: string;
  projectName: string;
  subjectId?: string;
  subjectLabel?: string;
  sessionId?: string;
  sessionLabel?: string;
  /** Navigate the browser tree without auto-loading the session. */
  skipAutoLoad?: boolean;
  /** The scan to show first when the session loads. */
  targetScanId?: string;
  /** Told how the session load ended (ext.viewer.openSession). */
  onOutcome?: (outcome: { outcome: 'opened' | 'cancelled' | 'failed'; reason?: string }) => void;
}

// ─── Constants ────────────────────────────────────────────────────

const PINNED_KEY = 'xnat-viewer:pinned-items';
const RECENT_KEY = 'xnat-viewer:recent-sessions';
const OLD_KEY = 'xnat-viewer:recent-session'; // Legacy key to migrate from
const RECENT_CONNECTIONS_KEY = 'xnat-viewer:recent-connections';
const MAX_RECENT = 5;

function normalize(url: string): string {
  return url.replace(/\/+$/, '');
}

/** Whether a stored item belongs to this server and user. */
function belongs(item: { serverUrl: string; username?: string }, scope: BookmarkScope): boolean {
  return normalize(item.serverUrl) === normalize(scope.serverUrl) && item.username === scope.username;
}

/**
 * Give this user the server's items that have no owner — those saved before bookmarks were
 * per user. Until now one person's bookmarks were everyone's on that server; the first to sign
 * in keeps them, and nobody else sees them.
 */
function adoptUnowned(scope: BookmarkScope): void {
  const norm = normalize(scope.serverUrl);
  const unowned = (i: { serverUrl: string; username?: string }) => !i.username && normalize(i.serverUrl) === norm;
  const pinned = readPinned();
  if (pinned.some(unowned)) writePinned(pinned.map((i) => (unowned(i) ? { ...i, username: scope.username } : i)));
  const recent = readRecent();
  if (recent.some(unowned)) writeRecent(recent.map((i) => (unowned(i) ? { ...i, username: scope.username } : i)));
}

// ─── Pinned Items ─────────────────────────────────────────────────

function readPinned(): PinnedItem[] {
  try {
    const raw = localStorage.getItem(PINNED_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writePinned(items: PinnedItem[]): void {
  try {
    localStorage.setItem(PINNED_KEY, JSON.stringify(items));
  } catch { /* ignore */ }
}

export function loadPinnedItems(scope: BookmarkScope): PinnedItem[] {
  adoptUnowned(scope);
  return readPinned()
    .filter((i) => belongs(i, scope))
    .sort((a, b) => b.timestamp - a.timestamp);
}

export function addPinnedItem(item: PinnedItem, scope: BookmarkScope): void {
  addPinnedItemFor(item, scope.username);
}

/** `username` undefined: an item with no owner yet (migrateOldStorage). */
function addPinnedItemFor(item: PinnedItem, username: string | undefined): void {
  const owned: PinnedItem = { ...item, username, timestamp: Date.now() };
  const all = readPinned();
  // Remove existing duplicate
  const filtered = all.filter((i) => !isSameItem(i, owned));
  filtered.unshift(owned);
  writePinned(filtered);
}

export function removePinnedItem(
  type: PinnedItem['type'],
  id: string,
  scope: BookmarkScope,
): void {
  const all = readPinned();
  writePinned(
    all.filter((i) => {
      if (!belongs(i, scope) || i.type !== type) return true;
      return getItemId(i) !== id;
    }),
  );
}

export function isPinned(
  items: PinnedItem[],
  type: PinnedItem['type'],
  id: string,
): boolean {
  return items.some((i) => i.type === type && getItemId(i) === id);
}

/** Get the primary identifier for a pinned item. */
function getItemId(item: PinnedItem): string {
  switch (item.type) {
    case 'project':
      return item.projectId;
    case 'subject':
      return item.subjectId;
    case 'session':
      return item.sessionId;
  }
}

function isSameItem(a: PinnedItem, b: PinnedItem): boolean {
  if (a.type !== b.type) return false;
  if (normalize(a.serverUrl) !== normalize(b.serverUrl)) return false;
  if (a.username !== b.username) return false;
  return getItemId(a) === getItemId(b);
}

// ─── Recent Sessions ──────────────────────────────────────────────

function readRecent(): RecentSession[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeRecent(sessions: RecentSession[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(sessions));
  } catch { /* ignore */ }
}

export function loadRecentSessions(scope: BookmarkScope): RecentSession[] {
  adoptUnowned(scope);
  return readRecent()
    .filter((s) => belongs(s, scope))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, MAX_RECENT);
}

export function saveRecentSession(
  scope: BookmarkScope,
  context: RecentSessionContext,
): void {
  saveRecentSessionFor(scope.serverUrl, scope.username, context);
}

interface RecentSessionContext {
  projectId: string;
  projectName: string;
  subjectId: string;
  subjectLabel: string;
  sessionId: string;
  sessionLabel: string;
}

/** `username` undefined: a session with no owner yet (migrateOldStorage). */
function saveRecentSessionFor(
  serverUrl: string,
  username: string | undefined,
  context: RecentSessionContext,
): void {
  const norm = normalize(serverUrl);
  const all = readRecent();

  const mine = (s: RecentSession) => normalize(s.serverUrl) === norm && s.username === username;

  // Remove duplicate
  const filtered = all.filter((s) => !(s.sessionId === context.sessionId && mine(s)));

  filtered.unshift({
    serverUrl: norm,
    username,
    projectId: context.projectId,
    projectName: context.projectName,
    subjectId: context.subjectId,
    subjectLabel: context.subjectLabel,
    sessionId: context.sessionId,
    sessionLabel: context.sessionLabel,
    timestamp: Date.now(),
  });

  // Trim per server and user: keep MAX_RECENT for each
  const byServer = new Map<string, RecentSession[]>();
  for (const s of filtered) {
    const key = JSON.stringify([normalize(s.serverUrl), s.username ?? null]);
    if (!byServer.has(key)) byServer.set(key, []);
    byServer.get(key)!.push(s);
  }
  const trimmed: RecentSession[] = [];
  for (const sessions of byServer.values()) {
    trimmed.push(...sessions.slice(0, MAX_RECENT));
  }

  writeRecent(trimmed);
}

export function removeRecentSession(sessionId: string, scope: BookmarkScope): void {
  const all = readRecent();
  writeRecent(all.filter((s) => !(s.sessionId === sessionId && belongs(s, scope))));
}

// ─── Migration from Old Format ────────────────────────────────────

/**
 * Migrate from the old `xnat-viewer:recent-session` key (array of objects
 * with optional `pinned` flag) to the new split keys.
 * Call once on app start.
 */
export function migrateOldStorage(): void {
  try {
    const raw = localStorage.getItem(OLD_KEY);
    if (!raw) return;

    const old = JSON.parse(raw);
    const items: any[] = Array.isArray(old) ? old : [old];

    for (const item of items) {
      if (!item.serverUrl || !item.sessionId) continue;

      if (item.pinned) {
        addPinnedItemFor({
          type: 'session',
          serverUrl: item.serverUrl,
          projectId: item.projectId ?? '',
          projectName: item.sessionLabel ?? '', // best effort — old format didn't store projectName
          subjectId: item.subjectId ?? '',
          subjectLabel: '', // not available in old format
          sessionId: item.sessionId,
          sessionLabel: item.sessionLabel ?? '',
          timestamp: item.timestamp ?? Date.now(),
        }, undefined);
      } else {
        saveRecentSessionFor(item.serverUrl, undefined, {
          projectId: item.projectId ?? '',
          projectName: '', // not available in old format
          subjectId: item.subjectId ?? '',
          subjectLabel: '',
          sessionId: item.sessionId,
          sessionLabel: item.sessionLabel ?? '',
        });
      }
    }

    localStorage.removeItem(OLD_KEY);
    console.log('[pinnedItems] Migrated old recent-session storage');
  } catch {
    // Migration failed — not critical, just remove old key
    try { localStorage.removeItem(OLD_KEY); } catch { /* ignore */ }
  }
}

/**
 * Clear per-server pinned and recent scan items on disconnect.
 * Preserves recent connections (server URLs) so the login form
 * remembers previously used servers.
 */
export function clearServerScopedStorage(serverUrl: string): void {
  const norm = normalize(serverUrl);
  try {
    const pinned = readPinned().filter((item) => normalize(item.serverUrl) !== norm);
    writePinned(pinned);
  } catch {
    // ignore
  }

  try {
    const recent = readRecent().filter((item) => normalize(item.serverUrl) !== norm);
    writeRecent(recent);
  } catch {
    // ignore
  }
}
