import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/shared/ui/cn';
import { ChatLibrary } from './chat-library';
import { useCurrentSession } from '../context';

/**
 * First tab: the session list. Opening a row pushes the full-screen chat route,
 * so the tab bar stays out of the conversation.
 */
export function SessionListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { createSession, openSession } = useCurrentSession();
  const openChat = useCallback(() => { router.push('/chat'); }, [router]);
  const newChat = useCallback(() => {
    // createSession only creates it; without opening, the chat route would fall
    // back to the most recent session.
    void createSession()
      .then(async (session) => {
        await openSession(session.id);
        openChat();
      })
      .catch(() => undefined);
  }, [createSession, openSession, openChat]);

  return (
    <View className={cn('flex-1 bg-background px-4')} style={{ paddingTop: insets.top + 8 }}>
      <ChatLibrary
        variant="page"
        visible
        onClose={openChat}
        onNewChat={newChat}
        onOpen={openChat}
        onOpenAsync={(_, action) => {
          // The list flips focus and re-sorts when the tapped row becomes the
          // current session. Defer that until the push transition has covered
          // the list, so the reorder happens off-screen instead of flashing.
          requestAnimationFrame(() => requestAnimationFrame(() => {
            void action().catch(() => undefined);
          }));
        }}
      />
    </View>
  );
}
