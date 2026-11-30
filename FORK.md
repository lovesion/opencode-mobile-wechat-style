# 这个 fork 是什么

`opencode-mobile-wechat-style` 是 [alvarolorentedev/opencode-mobile](https://github.com/alvarolorentedev/opencode-mobile) 的二开分支，目标只有一个：**把界面改成微信式的会话列表 + 全屏聊天**，同时把聊天的 Markdown 渲染拉齐到桌面版的水准。

除下面列出的差异外，其余行为、协议、构建流程与上游完全一致。

## 和上游的差异

### 渲染

- `react-native-enriched-markdown` 升级到 1.2.0，开启 `enableCodeHighlight` / `enableMath`
- 显式 `fontFamily`（Android `sans-serif`），修掉中文回退到衬线体的问题
- 表格：关闭斑马纹、圆角容器、`horizontalOverflow` 横向滚动
- 行内代码改为填充 chip、字号与正文一致
- 引用块加淡背景
- 流式输出接 `streamingAnimation`（只作用于最后一条 assistant 消息）
- 输入框高度 32 → 120，按需长高

### 导航

- 首屏是会话列表（复用原 `ChatLibrary` 的 `variant="page"`）
- 会话改为 `app/chat.tsx` 全屏路由，聊天页不显示底栏
- 返回键常显：能回退就回退，否则 `replace('/(tabs)')`
- 底栏第一项文案 `聊天` → `会话`（en / zh）

### 状态提示

- 列表行右侧单点：待办（橙）> 运行中（绿）> 失败（红）> 未读（主题色）
- 聊天页返回键旁的角标显示「其他会话」的动态数量
- 遵循「隐藏子代理」偏好，角标数量始终能在列表里找到对应行

## 局域网优先（LAN-first）

连接配置里多了一个可选字段 **「局域网地址」**。填上之后：

1. 每次连接时先探测这个地址（1.5s 超时）；
2. 通了 → 聊天、会话列表、事件流全部走局域网；
3. 不通/离开局域网 → 自动回退到主地址（frp/公网隧道），不需要手动切；
4. Wi-Fi ↔ 蜂窝切换时自动重新选一次。

**连接身份不变**：作用域仍然按主地址（`serverUrl`）计算，切 LAN/隧道不会重载会话缓存，只是换传输通道。运行时选中的地址不会持久化，只有你填的「局域网地址」会保存。

用法示例：

- 主地址：`https://<tunnel-host>`（保持不变）
- 局域网地址：`http://<computer-lan-ip>:<lan-port>`（如 `http://192.168.1.10:4096`）

**要求**：局域网入口必须也走同一道鉴权网关（隐藏头 + Basic），这样局域网内的
权限回复仍算「经网关」，手机端批准照常可用。如果局域网是直连后端、绕过网关，
远程批准会被判定为无效——这是设计约束，不是 bug。

设置 → 连接 → 编辑当前连接 → 第二步「详细信息」里填写「局域网地址（可选）」→ 保存。

限制：Cloud Link（官方 connector）和 OIDC 连接不会替换端点——它们的凭据绑定在隧道的 HTTPS 源上，局域网明文地址不适用。

## 跟随上游更新

`.github/workflows/upstream-sync.yml` 每天 04:17 UTC 执行（也可手动 `workflow_dispatch`）：

1. 拉取上游 `main`
2. 在 `sync/upstream-<日期>` 分支上合并
3. **合并干净** → 自动开 PR，CI 通过后合并
4. **有冲突** → 中止合并、保持 `main` 干净，开一个带冲突文件清单的 issue

本地手动同步：

```bash
git remote add upstream https://github.com/alvarolorentedev/opencode-mobile.git
git fetch upstream main
git merge upstream/main
```

首次 push 前需要在仓库设置里确认：Settings → Actions → General → Workflow permissions 选 **Read and write permissions**，否则 workflow 无法开 PR。

## 构建

与上游一致，只是包名换成 `app.getopencode.ocmdev` 以便和官方版共存：

```bash
EXPO_ANDROID_PACKAGE=app.getopencode.ocmdev node ./scripts/build-android-release.mjs
```
