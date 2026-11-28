import { wechatLayout } from '@/runtime/shell/layout-mode';
import { ChatLandingScreen } from '@/features/chat/index';

// Full-screen chat route for the WeChat-style build. In E2E mode the chat is
// the first tab at / and nothing navigates here; render nothing rather than a
// blank screen if a stray deep link points at it.
export default wechatLayout ? ChatLandingScreen : () => null;