// eslint-disable-next-line no-restricted-imports -- BOUNDARY-DEBT: pre-rewrite legacy, removed during annotation rebuild (R1–R3)
import { useCallback, useEffect, useState } from 'react';
import {
  addPinnedItem,
  isPinned as isPinnedCheck,
  loadPinnedItems,
  loadRecentSessions,
  removePinnedItem,
  type BookmarkScope,
  type NavigateToTarget,
  type PinnedItem,
  type RecentSession,
} from '../pinnedItems';

export function useBookmarks(
  serverUrl: string | undefined,
  username: string | undefined,
  showBrowser: boolean,
  setShowBrowser: (show: boolean) => void,
) {
  const [pinnedItems, setPinnedItems] = useState<PinnedItem[]>([]);
  const [recentSessions, setRecentSessions] = useState<RecentSession[]>([]);
  const [navigateTo, setNavigateTo] = useState<NavigateToTarget | null>(null);
  const [showBookmarks, setShowBookmarks] = useState(false);

  // Bookmarks belong to the user signed in, on that server (pinnedItems.ts).
  const scope: BookmarkScope | null = serverUrl && username ? { serverUrl, username } : null;
  const scopeServer = scope?.serverUrl;
  const scopeUser = scope?.username;

  const refreshBookmarks = useCallback(() => {
    if (scopeServer && scopeUser) {
      const current = { serverUrl: scopeServer, username: scopeUser };
      setPinnedItems(loadPinnedItems(current));
      setRecentSessions(loadRecentSessions(current));
      return;
    }
    setPinnedItems([]);
    setRecentSessions([]);
  }, [scopeServer, scopeUser]);

  useEffect(() => {
    refreshBookmarks();
  }, [refreshBookmarks]);

  const handleTogglePin = useCallback(
    (item: PinnedItem) => {
      if (!scopeServer || !scopeUser) return;
      const current = { serverUrl: scopeServer, username: scopeUser };
      const id =
        item.type === 'project' ? item.projectId :
        item.type === 'subject' ? item.subjectId :
        item.sessionId;
      if (isPinnedCheck(pinnedItems, item.type, id)) {
        removePinnedItem(item.type, id, current);
      } else {
        addPinnedItem(item, current);
      }
      refreshBookmarks();
    },
    [pinnedItems, refreshBookmarks, scopeServer, scopeUser],
  );

  const handleBookmarkNavigate = useCallback(
    (target: NavigateToTarget) => {
      setNavigateTo(target);
      setShowBookmarks(false);
      if (!showBrowser) setShowBrowser(true);
    },
    [setShowBrowser, showBrowser],
  );

  const handlePromoteRecent = useCallback((recent: RecentSession) => {
    if (!scopeServer || !scopeUser) return;
    addPinnedItem({
      type: 'session',
      serverUrl: recent.serverUrl,
      projectId: recent.projectId,
      projectName: recent.projectName,
      subjectId: recent.subjectId,
      subjectLabel: recent.subjectLabel,
      sessionId: recent.sessionId,
      sessionLabel: recent.sessionLabel,
      timestamp: Date.now(),
    }, { serverUrl: scopeServer, username: scopeUser });
    refreshBookmarks();
  }, [refreshBookmarks, scopeServer, scopeUser]);

  return {
    pinnedItems,
    recentSessions,
    navigateTo,
    setNavigateTo,
    showBookmarks,
    setShowBookmarks,
    refreshBookmarks,
    handleTogglePin,
    handleBookmarkNavigate,
    handlePromoteRecent,
  };
}
