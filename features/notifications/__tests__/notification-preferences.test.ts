import assert from 'node:assert/strict';
import { beforeEach, describe, it, vi } from 'vitest';

import { NOTIFICATION_PREFERENCES_STORAGE_KEY } from '@/shared/storage/keys';

const store = new Map<string, string>();

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    async getItem(key: string) { return store.get(key) ?? null; },
    async setItem(key: string, value: string) { store.set(key, value); },
    async removeItem(key: string) { store.delete(key); },
  },
}));

describe('notification preferences', () => {
  beforeEach(() => {
    store.clear();
    vi.resetModules();
  });

  it('defaults to strong and repeat alerts and ignores malformed fields', async () => {
    const { normalizeNotificationPreferences } = await import('../model/notification-preferences');
    assert.deepEqual(normalizeNotificationPreferences(undefined), { strongAlerts: true, repeatAlerts: true });
    assert.deepEqual(normalizeNotificationPreferences({ strongAlerts: false }), { strongAlerts: false, repeatAlerts: true });
    assert.deepEqual(normalizeNotificationPreferences({ strongAlerts: 'yes', repeatAlerts: 0 }), { strongAlerts: true, repeatAlerts: true });
  });

  it('persists updates, merges a partial patch, and notifies subscribers', async () => {
    const service = await import('../services/notification-preferences');
    assert.deepEqual(await service.loadNotificationPreferences(), { strongAlerts: true, repeatAlerts: true });

    let notified = 0;
    const unsubscribe = service.subscribeNotificationPreferences(() => { notified += 1; });
    const next = await service.updateNotificationPreferences({ repeatAlerts: false });
    unsubscribe();

    assert.deepEqual(next, { strongAlerts: true, repeatAlerts: false });
    assert.equal(notified, 1);
    assert.deepEqual(JSON.parse(store.get(NOTIFICATION_PREFERENCES_STORAGE_KEY) ?? '{}'), { strongAlerts: true, repeatAlerts: false });
  });

  it('falls back to the defaults when the stored value is malformed', async () => {
    store.set(NOTIFICATION_PREFERENCES_STORAGE_KEY, '{');
    const service = await import('../services/notification-preferences');
    assert.deepEqual(await service.loadNotificationPreferences(), { strongAlerts: true, repeatAlerts: true });
  });
});
