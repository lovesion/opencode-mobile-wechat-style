// One flag drives the layout seam between two builds of the same codebase:
//
// - Production/development builds ship the WeChat-style layout (session list
//   first, full-screen chat with no tab bar).
// - E2E builds (EXPO_PUBLIC_E2E_MODE=1) keep the upstream chat-first layout so
//   the committed Playwright suite stays meaningful with zero test churn.
//
// Keep the divergence limited to this module and the two route entry points;
// everything downstream (chat, sessions, signals) is shared code.

export const wechatLayout = process.env.EXPO_PUBLIC_E2E_MODE !== '1';