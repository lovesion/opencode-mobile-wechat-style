import { wechatLayout } from '@/runtime/shell/layout-mode';
import { ChatLandingScreen } from '@/features/chat/index';

// Full-screen chat route only exists in the WeChat-style build. In E2E mode the
// chat first tab stays at /, so this route is unreachable and must not be
// declared in the router (declaring a route that only exists conditionally
// breaks expo-router's static route discovery).
export default wechatLayout ? ChatLandingScreen : () => null;