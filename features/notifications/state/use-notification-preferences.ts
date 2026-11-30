import { useEffect, useSyncExternalStore } from 'react';

import {
  getNotificationPreferences,
  loadNotificationPreferences,
  subscribeNotificationPreferences,
  updateNotificationPreferences,
} from '../services/notification-preferences';

// Reads the cached device preferences and hydrates them once. Updates publish
// synchronously so the settings switches react before the write settles.
export function useNotificationPreferences() {
  const preferences = useSyncExternalStore(
    subscribeNotificationPreferences,
    getNotificationPreferences,
    getNotificationPreferences,
  );
  useEffect(() => { void loadNotificationPreferences(); }, []);
  return { preferences, update: updateNotificationPreferences };
}
