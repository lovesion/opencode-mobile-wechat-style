import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWorkspaceActions } from '@/runtime/workspace';
import { cn } from '@/shared/ui/cn';
import { ChatLibrary } from './chat-library';
import { NewChatSheet } from './new-chat-sheet';

/**
 * First tab: the session list. Opening a row pushes the full-screen chat route,
 * so the tab bar stays out of the conversation. Creating a chat uses the same
 * project/worktree sheet as the chat screen, then lands on the new chat.
 */
export function SessionListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { focus } = useWorkspaceActions();
  const [newChatVisible, setNewChatVisible] = useState(false);
  const openChat = useCallback(() => { router.push('/chat'); }, [router]);
  const newChat = useCallback(() => { setNewChatVisible(true); }, []);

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
      {newChatVisible ? (
        <NewChatSheet
          target={focus}
          onCreated={openChat}
          onClose={() => setNewChatVisible(false)}
        />
      ) : null}
    </View>
  );
}
