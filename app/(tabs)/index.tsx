import { wechatLayout } from '@/runtime/shell/layout-mode';
import { SessionListScreen } from '@/features/sessions/index';
import { ChatLandingScreen } from '@/features/chat/index';

// First tab: session list in the WeChat-style build, chat landing otherwise.
export default wechatLayout ? SessionListScreen : ChatLandingScreen;