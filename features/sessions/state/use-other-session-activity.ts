import { useMemo } from 'react';

import { useWorkspacePreferences, useWorkspaces } from '@/runtime/workspace';
import { sessionUnreadAt } from '../model/session-utils';

export type SessionActivityKind = 'attention' | 'running' | 'failed' | 'unread';

/**
 * Activity in the sessions the reader is not looking at.
 *
 * Live states come from mission control, which already resolves staleness, so a
 * dead run cannot leave a badge on screen forever. Unread is read straight off
 * the catalog (`time.idle > time.viewed`) instead of the whole library
 * derivation, which keeps this hook cheap enough to sit on the chat screen.
 *
 * Subagent chats are skipped under the same preference the list applies, so the
 * badge always points at rows the reader can actually find.
 */
export function useOtherSessionActivity(currentSessionId?: string) {
  const registry = useWorkspaces();
  const missionRows = registry.mission.rows;
  const catalogs = registry.catalogs;
  const hideSubagents = useWorkspacePreferences().chatPreferences.hideSubagentChats !== false;

  return useMemo(() => {
    const kinds: Record<SessionActivityKind, number> = { attention: 0, running: 0, failed: 0, unread: 0 };
    const live = new Set<string>();
    const subagents = new Set<string>();
    if (hideSubagents) {
      for (const catalog of Object.values(catalogs)) {
        for (const session of catalog?.sessions ?? []) {
          if (session.parentID) subagents.add(session.id);
        }
      }
    }
    for (const row of missionRows) {
      if (row.stale || row.target.sessionId === currentSessionId || subagents.has(row.target.sessionId)) continue;
      const kind: SessionActivityKind | undefined = row.permission || row.question
        ? 'attention'
        : row.status === 'running'
          ? 'running'
          : row.status === 'failed'
            ? 'failed'
            : undefined;
      if (!kind) continue;
      kinds[kind] += 1;
      live.add(row.target.sessionId);
    }
    for (const catalog of Object.values(catalogs)) {
      for (const session of catalog?.sessions ?? []) {
        if (session.id === currentSessionId || live.has(session.id) || session.time.archived) continue;
        if (hideSubagents && session.parentID) continue;
        if (catalog?.statuses[session.id]?.type !== 'idle') continue;
        if (sessionUnreadAt(session) === undefined) continue;
        kinds.unread += 1;
      }
    }
    const total = kinds.attention + kinds.running + kinds.failed + kinds.unread;
    const leading: SessionActivityKind | undefined = kinds.attention > 0
      ? 'attention'
      : kinds.running > 0
        ? 'running'
        : kinds.failed > 0
          ? 'failed'
          : kinds.unread > 0
            ? 'unread'
            : undefined;
    return { total, kinds, leading };
  }, [catalogs, currentSessionId, hideSubagents, missionRows]);
}
