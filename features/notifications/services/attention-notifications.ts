import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { i18n } from '@/shared/i18n/index';
import { telemetry } from '@/shared/observability/client';

import type { PendingNotificationSession } from '../model/notification-pending';
import { loadNotificationPreferences } from './notification-preferences';

// Needs-input alerts: the loud, actionable entry that asks the user to approve
// a request or answer a question. Completion alerts own a separate silent path.
const TASK_ATTENTION_CHANNEL_ID = 'task-attention';
// Reminders only repeat while the prompt stays unresolved; they are cancelled
// together with the prompt's alert when it is answered, rejected, or the task
// settles.
const ATTENTION_REMINDER_DELAYS_SECONDS = [5 * 60, 15 * 60] as const;
const ATTENTION_DETAIL_LIMIT = 120;

function canPresentAttentionNotification() {
  return Platform.OS !== 'web';
}

async function configureAttentionChannelAsync(strong: boolean) {
  if (Platform.OS !== 'android') return;

  // Android channels are immutable once created, so an install that predates
  // strong alerts would keep the old default importance forever. Recreate the
  // channel only when it still has the importance the previous build set;
  // a channel the user raised, lowered, or blocked is left alone.
  const existing = await Notifications.getNotificationChannelAsync(TASK_ATTENTION_CHANNEL_ID).catch(() => null);
  const recreate = Boolean(existing && (strong
    ? existing.importance === AndroidImportance.DEFAULT
    : existing.importance >= AndroidImportance.HIGH));
  const target = strong ? AndroidImportance.HIGH : AndroidImportance.DEFAULT;
  if (recreate) {
    await Notifications.deleteNotificationChannelAsync(TASK_ATTENTION_CHANNEL_ID).catch(() => undefined);
  }
  if (existing && !recreate) return;

  await Notifications.setNotificationChannelAsync(TASK_ATTENTION_CHANNEL_ID, {
    name: i18n.t('notifications:attention.channel'),
    importance: target,
    // The body names the blocked command or file, so keep it for unlocked use
    // rather than displaying it on a secure lock screen.
    lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    ...(strong ? {
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
    } : { sound: null, enableVibrate: false }),
  });
}

// One needs-input entry per chat: a new block episode updates the existing
// notification instead of stacking another entry for the same session.
function attentionNotificationIdentifier(connectionScope: string, sessionId: string) {
  return `attention:${connectionScope}:${sessionId}`;
}

// The first alert plus one identifier per reminder. Keeping them separate lets
// dismissal cancel reminders that have not fired yet.
function attentionNotificationIdentifiers(connectionScope: string, sessionId: string) {
  const base = attentionNotificationIdentifier(connectionScope, sessionId);
  return [base, ...ATTENTION_REMINDER_DELAYS_SECONDS.map((_, index) => `${base}:reminder-${index + 1}`)];
}

export async function dismissAttentionNotification(connectionScope: string, sessionId: string) {
  if (!canPresentAttentionNotification()) return;
  for (const identifier of attentionNotificationIdentifiers(connectionScope, sessionId)) {
    // Delivered entries are removed; future reminders are cancelled. Both calls
    // reject for an unknown identifier, which is expected.
    await Notifications.dismissNotificationAsync(identifier).catch(() => undefined);
    await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
  }
}

function attentionBody(detail?: string) {
  const trimmed = detail?.trim();
  if (!trimmed) return i18n.t('notifications:activity.needsInput');
  return i18n.t('notifications:attention.body', { detail: trimmed.slice(0, ATTENTION_DETAIL_LIMIT) });
}

// Non-secret routing payload so a tap opens the owning connection, project, and
// session. Shared shape with completion notifications.
function attentionRouteData(pending: PendingNotificationSession) {
  return {
    sessionId: pending.sessionId,
    ...(pending.projectPath ? { projectPath: pending.projectPath } : {}),
    ...(pending.connectionScope ? { connectionScope: pending.connectionScope } : {}),
  };
}

export async function scheduleAttentionNotification(pending: PendingNotificationSession, detail?: string) {
  if (!canPresentAttentionNotification()) return;

  try {
    const preferences = await loadNotificationPreferences();
    await configureAttentionChannelAsync(preferences.strongAlerts);
    const [identifier, ...reminders] = attentionNotificationIdentifiers(pending.connectionScope, pending.sessionId);
    const content: Notifications.NotificationContentInput = {
      title: pending.sessionTitle?.trim() || i18n.t('notifications:activity.untitled'),
      body: attentionBody(detail),
      sound: Platform.OS !== 'android',
      data: attentionRouteData(pending),
      ...(preferences.strongAlerts ? {
        priority: Notifications.AndroidNotificationPriority.MAX,
        interruptionLevel: 'timeSensitive' as const,
      } : {}),
    };
    const channelId = TASK_ATTENTION_CHANNEL_ID;

    await Notifications.scheduleNotificationAsync({
      identifier,
      content,
      trigger: Platform.OS === 'android' ? { channelId } : null,
    });

    if (!preferences.repeatAlerts) return;
    for (const [index, seconds] of ATTENTION_REMINDER_DELAYS_SECONDS.entries()) {
      await Notifications.scheduleNotificationAsync({
        identifier: reminders[index],
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds,
          ...(Platform.OS === 'android' ? { channelId } : {}),
        },
      });
    }
  } catch (error) {
    telemetry.warn('notification.schedule.failed', { kind: 'attention' });
    throw error;
  }
}
