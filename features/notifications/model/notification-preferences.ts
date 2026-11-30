// Device-local presentation preferences for needs-input alerts. They never
// change which prompts alert; they only decide how loudly this device asks for
// attention (heads-up channel, iOS interruption level) and whether an
// unanswered prompt is reminded again.
export type NotificationPreferences = {
  // High-importance channel, sound/vibration, and the iOS time-sensitive
  // interruption level. Off falls back to the older default-importance channel.
  strongAlerts: boolean;
  // Two extra reminders at five and fifteen minutes while a prompt stays
  // unresolved. Answered prompts cancel the pending reminders.
  repeatAlerts: boolean;
};

export const defaultNotificationPreferences: NotificationPreferences = {
  strongAlerts: true,
  repeatAlerts: true,
};

export function normalizeNotificationPreferences(value: unknown): NotificationPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...defaultNotificationPreferences };
  }
  const record = value as Record<string, unknown>;
  return {
    strongAlerts: typeof record.strongAlerts === 'boolean' ? record.strongAlerts : defaultNotificationPreferences.strongAlerts,
    repeatAlerts: typeof record.repeatAlerts === 'boolean' ? record.repeatAlerts : defaultNotificationPreferences.repeatAlerts,
  };
}
