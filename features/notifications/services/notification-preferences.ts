import AsyncStorage from '@react-native-async-storage/async-storage';

import { NOTIFICATION_PREFERENCES_STORAGE_KEY } from '@/shared/storage/keys';

import {
  defaultNotificationPreferences,
  normalizeNotificationPreferences,
  type NotificationPreferences,
} from '../model/notification-preferences';

// A tiny device-local preference store. Notification scheduling happens on
// background threads and in headless tasks where React state is unavailable, so
// the value is cached in module scope and read synchronously once loaded.
let cached: NotificationPreferences | undefined;
let pendingRead: Promise<NotificationPreferences> | undefined;
const listeners = new Set<() => void>();

function publish(next: NotificationPreferences) {
  cached = next;
  for (const listener of listeners) listener();
}

export function getNotificationPreferences(): NotificationPreferences {
  return cached ?? defaultNotificationPreferences;
}

async function readNotificationPreferences(): Promise<NotificationPreferences> {
  try {
    const raw = await AsyncStorage.getItem(NOTIFICATION_PREFERENCES_STORAGE_KEY);
    // A malformed value cannot be attributed to a migration; fall back to the
    // defaults instead of blocking alerts forever.
    const next = raw ? normalizeNotificationPreferences(JSON.parse(raw)) : { ...defaultNotificationPreferences };
    publish(next);
    return next;
  } catch {
    const next = { ...defaultNotificationPreferences };
    publish(next);
    return next;
  }
}

export function loadNotificationPreferences(): Promise<NotificationPreferences> {
  if (cached) return Promise.resolve(cached);
  if (!pendingRead) {
    pendingRead = readNotificationPreferences().finally(() => { pendingRead = undefined; });
  }
  return pendingRead;
}

export async function updateNotificationPreferences(patch: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
  // Read once so a patch applied before hydration does not drop stored values.
  const current = await loadNotificationPreferences();
  const next = normalizeNotificationPreferences({ ...current, ...patch });
  publish(next);
  try {
    await AsyncStorage.setItem(NOTIFICATION_PREFERENCES_STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.warn('Could not save notification preferences.', error);
  }
  return next;
}

export function subscribeNotificationPreferences(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
