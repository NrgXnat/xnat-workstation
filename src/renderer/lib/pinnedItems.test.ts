import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addPinnedItem,
  clearServerScopedStorage,
  isPinned,
  loadPinnedItems,
  loadRecentSessions,
  migrateOldStorage,
  removePinnedItem,
  removeRecentSession,
  saveRecentSession,
  type PinnedItem,
} from './pinnedItems';

const PINNED_KEY = 'xnat-viewer:pinned-items';
const RECENT_KEY = 'xnat-viewer:recent-sessions';
const OLD_KEY = 'xnat-viewer:recent-session';

const ALICE = { serverUrl: 'https://xnat.example', username: 'alice' };
const BOB = { serverUrl: 'https://xnat.example', username: 'bob' };

function readJson<T>(key: string): T {
  return JSON.parse(localStorage.getItem(key) || 'null') as T;
}

describe('pinnedItems storage helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  it('adds pinned items with dedupe-by-id/type/server and sorted loads', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    addPinnedItem({
      type: 'project',
      serverUrl: 'https://xnat.example.com/',
      projectId: 'P1',
      projectName: 'Project 1',
      timestamp: 1,
    }, ALICE);

    vi.setSystemTime(new Date('2026-01-01T00:01:00Z'));
    addPinnedItem({
      type: 'project',
      serverUrl: 'https://xnat.example.com',
      projectId: 'P1',
      projectName: 'Project 1 renamed',
      timestamp: 2,
    }, ALICE);

    addPinnedItem({
      type: 'subject',
      serverUrl: 'https://xnat.example.com',
      projectId: 'P1',
      projectName: 'Project 1',
      subjectId: 'S1',
      subjectLabel: 'Subject 1',
      timestamp: 3,
    }, ALICE);

    const loaded = loadPinnedItems({ serverUrl: 'https://xnat.example.com/', username: 'alice' });
    expect(loaded).toHaveLength(2);
    expect(loaded[0]).toMatchObject({
      type: 'subject',
      subjectId: 'S1',
    });
    expect(loaded[1]).toMatchObject({
      type: 'project',
      projectId: 'P1',
      projectName: 'Project 1 renamed',
    });
  });

  it('removes pinned entries by type/id/server and resolves pin checks', () => {
    const items: PinnedItem[] = [
      {
        type: 'project',
        serverUrl: 'https://xnat.example',
        username: 'alice',
        projectId: 'P1',
        projectName: 'P1',
        timestamp: 1,
      },
      {
        type: 'session',
        serverUrl: 'https://xnat.example',
        username: 'alice',
        projectId: 'P1',
        projectName: 'P1',
        subjectId: 'S1',
        subjectLabel: 'S1',
        sessionId: 'E1',
        sessionLabel: 'E1',
        timestamp: 2,
      },
    ];
    localStorage.setItem(PINNED_KEY, JSON.stringify(items));

    expect(isPinned(items, 'project', 'P1')).toBe(true);
    expect(isPinned(items, 'session', 'missing')).toBe(false);

    removePinnedItem('project', 'P1', ALICE);
    const after = readJson<PinnedItem[]>(PINNED_KEY);
    expect(after).toHaveLength(1);
    expect(after[0].type).toBe('session');
  });

  it('saves/reloads recent sessions with per-server trim, dedupe, and remove', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    for (let i = 0; i < 7; i++) {
      saveRecentSession(ALICE, {
        projectId: 'P1',
        projectName: 'P1',
        subjectId: `S${i}`,
        subjectLabel: `Subject ${i}`,
        sessionId: `E${i}`,
        sessionLabel: `Session ${i}`,
      });
      vi.setSystemTime(new Date(Date.now() + 1000));
    }
    saveRecentSession({ serverUrl: 'https://other.example', username: 'alice' }, {
      projectId: 'P2',
      projectName: 'P2',
      subjectId: 'S9',
      subjectLabel: 'Subject 9',
      sessionId: 'E9',
      sessionLabel: 'Session 9',
    });

    // Deduplicate by session/server and move to front.
    saveRecentSession(ALICE, {
      projectId: 'P1',
      projectName: 'P1',
      subjectId: 'S4',
      subjectLabel: 'Subject 4',
      sessionId: 'E4',
      sessionLabel: 'Session 4 updated',
    });

    const xnatRecents = loadRecentSessions(ALICE);
    expect(xnatRecents).toHaveLength(5);
    expect(xnatRecents[0]).toMatchObject({ sessionId: 'E4', sessionLabel: 'Session 4 updated' });

    removeRecentSession('E4', { serverUrl: 'https://xnat.example/', username: 'alice' });
    expect(loadRecentSessions(ALICE).some((s) => s.sessionId === 'E4')).toBe(false);

    // Other server entries are independent.
    expect(loadRecentSessions({ serverUrl: 'https://other.example', username: 'alice' })).toHaveLength(1);
  });

  it('keeps each user\'s bookmarks and recent sessions to themselves on the same server', () => {
    const project = { type: 'project' as const, serverUrl: ALICE.serverUrl, projectId: 'P1', projectName: 'P1', timestamp: 1 };
    const session = { projectId: 'P1', projectName: 'P1', subjectId: 'S1', subjectLabel: 'S1', sessionId: 'E1', sessionLabel: 'E1' };
    addPinnedItem(project, ALICE);
    saveRecentSession(ALICE, session);

    expect(loadPinnedItems(BOB)).toEqual([]);
    expect(loadRecentSessions(BOB)).toEqual([]);

    // Bob pinning and removing the same project leaves Alice's alone.
    addPinnedItem(project, BOB);
    removePinnedItem('project', 'P1', BOB);
    removeRecentSession('E1', BOB);
    expect(loadPinnedItems(ALICE)).toEqual([expect.objectContaining({ projectId: 'P1', username: 'alice' })]);
    expect(loadRecentSessions(ALICE)).toEqual([expect.objectContaining({ sessionId: 'E1', username: 'alice' })]);
    expect(loadPinnedItems(BOB)).toEqual([]);
  });

  it('gives items saved before bookmarks were per user to the next user to sign in, and to nobody else', () => {
    localStorage.setItem(PINNED_KEY, JSON.stringify([
      { type: 'project', serverUrl: 'https://xnat.example', projectId: 'P1', projectName: 'P1', timestamp: 1 },
      { type: 'project', serverUrl: 'https://other.example', projectId: 'P2', projectName: 'P2', timestamp: 2 },
    ]));
    localStorage.setItem(RECENT_KEY, JSON.stringify([
      { serverUrl: 'https://xnat.example', sessionId: 'E1', timestamp: 1 },
    ]));

    expect(loadPinnedItems(ALICE)).toEqual([expect.objectContaining({ projectId: 'P1', username: 'alice' })]);
    expect(loadRecentSessions(ALICE)).toEqual([expect.objectContaining({ sessionId: 'E1', username: 'alice' })]);
    expect(loadPinnedItems(BOB)).toEqual([]);
    expect(loadRecentSessions(BOB)).toEqual([]);
    // Another server's unowned items wait for whoever signs in there.
    expect(readJson<PinnedItem[]>(PINNED_KEY).find((i) => i.projectId === 'P2')?.username).toBeUndefined();
  });

  it('migrates legacy recent-session storage into pinned/recent keys and clears old key', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    localStorage.setItem(
      OLD_KEY,
      JSON.stringify([
        {
          serverUrl: 'https://xnat.example',
          projectId: 'P1',
          subjectId: 'S1',
          sessionId: 'E1',
          sessionLabel: 'Session 1',
          pinned: true,
          timestamp: 100,
        },
        {
          serverUrl: 'https://xnat.example',
          projectId: 'P1',
          subjectId: 'S1',
          sessionId: 'E2',
          sessionLabel: 'Session 2',
          pinned: false,
          timestamp: 101,
        },
      ]),
    );

    migrateOldStorage();

    const pinned = readJson<PinnedItem[]>(PINNED_KEY);
    const recent = readJson<any[]>(RECENT_KEY);
    expect(pinned.some((item) => item.type === 'session' && item.sessionId === 'E1')).toBe(true);
    expect(recent.some((item) => item.sessionId === 'E2')).toBe(true);
    expect(localStorage.getItem(OLD_KEY)).toBeNull();
    expect(logSpy).toHaveBeenCalled();
    logSpy.mockRestore();
  });

  it('clearServerScopedStorage removes only pinned/recent entries for the target server', () => {
    localStorage.setItem(
      PINNED_KEY,
      JSON.stringify([
        { type: 'project', serverUrl: 'https://xnat.example', projectId: 'P1', projectName: 'P1', timestamp: 1 },
        { type: 'project', serverUrl: 'https://other.example', projectId: 'P2', projectName: 'P2', timestamp: 2 },
      ]),
    );
    localStorage.setItem(
      RECENT_KEY,
      JSON.stringify([
        { serverUrl: 'https://xnat.example', sessionId: 'E1' },
        { serverUrl: 'https://other.example', sessionId: 'E2' },
      ]),
    );

    clearServerScopedStorage('https://xnat.example/');

    const pinnedAfter = readJson<any[]>(PINNED_KEY);
    const recentAfter = readJson<any[]>(RECENT_KEY);
    expect(pinnedAfter).toEqual([
      expect.objectContaining({ serverUrl: 'https://other.example', projectId: 'P2' }),
    ]);
    expect(recentAfter).toEqual([
      expect.objectContaining({ serverUrl: 'https://other.example', sessionId: 'E2' }),
    ]);
  });
});
