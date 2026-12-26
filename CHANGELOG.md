# Changelog

## 0.4.0 — 2026-12-27

一句话：这是一版面向 DSH 0.4.0-rc.1 的兼容发版——支持范围加入 0.4.x，客户端在 `$mount` 后按 0.4 规范冒号键读取命名空间（旧宿主回退点号键），并保留 0.2.2-rc.5 与 0.3.x 的声明；已在 0.4.0-rc.1 真机验收通过。

### 你会看到的变化

- `engines.dsh` 扩为 `^0.2.2-rc.5 || ^0.3.0-rc.1 || ^0.4.0-rc.1`：

  | 宿主版本 | 结果 |
  | --- | --- |
  | `0.2.2-rc.5` 与 `0.2.x`（自 rc.5） | 通过 |
  | `0.3.0-rc.1` 与 `0.3.x` | 通过 |
  | `0.4.0-rc.1` 与 `0.4.x`（自 rc.1） | 通过 |
  | `0.2.1` 及更早、低于 `0.4.0-rc.1` 的 0.4 预发布、`0.5.x` | 拒绝 |

- 版本门按 DSH 实际使用的 node-semver 选项 `{ includePrerelease: true }` 判定：同一 minor 的预发布（如 `0.2.3-alpha.x`、`0.3.1-beta.x`、`0.4.1-alpha.x`）也在范围内；0.3.0 文档里「未点名预发布不在」的说法与版本门实际行为不符，本版按实际选项断言并在 0.4 设计档 D1 勘误。
- `dsh.client.inject` 增列 `@deepseek-ai/dsh-client-input-trigger`（DSH 0.4 起 `ctx.inputTriggers` 的提供方），保留 `@deepseek-ai/dsh-client-ui-input-trigger`（旧宿主提供方与 0.4 候选菜单）；全部保持根拼写、无 `/client` 后缀。
- 客户端在 `ctx.remote.$mount(...)` 成功后改用 `ctx.reflect.get('remote:promptLibrary') ?? ctx.reflect.get('remote.promptLibrary')` 取命名空间：0.4 先读规范冒号键 `remote:<namespace>`，0.2/0.3 回退点号键，不依赖 0.4 临时点号兼容层。首版曾尝试 `ctx.remote.promptLibrary` 属性访问，真机首测发现 0.4 的属性访问要求消费 fiber inject `remote:promptLibrary`，本插件运行时 `$mount` 无法静态 inject，赋值处抛错导致 RPC 未挂载；已改为 `reflect.get`（文档明确为不要求 inject 的读取入口）并重测通过。`$mount` 抛错时现在会用 `console.error` 记录并清理，不再无声卡死。
- `/` 触发源保持原接口：0.4 的 `warm(session)` scope 预热点额外实参被忽略、`candidates(session, req)` 新字段兼容；并发刷新、缓存与弹窗行为不变。
- 开发/编译基线 `@deepseek-ai/dsh-typert-protocol` 升到 `0.4.0-rc.1`；`pnpm-lock.yaml` 重生成（仍为 `lockfileVersion: 9.0`）；pnpm 11 自动在 `pnpm-workspace.yaml` 追加三个 0.4.0-rc.1 包的 `minimumReleaseAgeExclude`。
- `package.json` 与 `dsh.plugin.json` 的版本同步为 `0.4.0`。

### 验证情况

- 全量单测 `node --test tests/*.test.mjs`：198 条，197 pass / 0 fail / 1 skipped（跳过的是未设 `DSH_API_GATEWAY_CLIENT` 时的可选网关交叉校验）；新增旧宿主点号键回退用例。
- 设 `DSH_API_GATEWAY_CLIENT=G:\Code\deepseek-harness\packages\api\gateway\src\client\index.ts` 后 `tests/gateway-reserved.test.mjs`：4/4 pass（测试支持直接解析 0.4 的 TS 源码），0.4 源码的保留字集合与钉住的 13 个名字一致，8 个 `promptLibrary/*` 方法无冲突。
- `pnpm typecheck` 退出码 0（按 0.4.0-rc.1 protocol 类型编译）；`pnpm build` 退出码 0。
- `git diff --stat -- lib/` 仅 `lib/client.js` 变化（命名空间读取与挂载 try/catch），`lib/host/**` 无差异。
- `pnpm install --frozen-lockfile` 通过；`pnpm-lock.yaml` 的 `lockfileVersion` 仍为 `9.0`。
- DSH 0.4 源码注册烟雾（Node 24 `--experimental-transform-types` 直接加载 `vendor/cordis/src/index.ts` 与 `packages/typert/registry/src/index.ts`）：`ctx.typert.register(buildManifest(contract))` 成功注册 `dsh-prompt-library/host` 与 8 个 endpoint，dispose 后归零。
- 官方 0.4 源码 `evaluatePluginCompatibility` 对 `0.4.0-rc.1` / `0.3.0-rc.2` / `0.2.2-rc.5` 判定兼容；对 `0.4.0-alpha.3` / `0.5.0` 返回未满足的 `engines.dsh`。
- 对照 `G:\Code\deepseek-harness`（`dsh-v0.4.0-rc.1`）核对了 0.4 升级指南 58 条中的命中项（input-trigger、cordis-associate-colon）与其它插件使用面（typert/gateway/system-prompt/插槽输入/模块装载/会话目录）。
- **DSH 0.4.0-rc.1 真机验收通过（2026-12-27，更新后的宿主）**：`app.asar` 内 `@deepseek-ai/dsh` 版本为 `0.4.0-rc.1`，`contractWatch` 报告 `0.4.0-rc.1`，`plugin_manager` 中 `include:dsh-prompt-library` 为 `enabled=true / fiberPhase=active`。设置 → 提示词库列出 10 条并实测新增/编辑/删除临时提示词（磁盘 `prompts.json` 同步，删除后恢复 10 条）；输入 `/` 首组为「提示词」全部 10 条可选；编辑正文后「插入输入框」把 `/` 替换为编辑后的完整正文；active 会话（`composerSeat` 为 `will-change: transform` + sticky）下遮罩矩形与会话内容区 `[data-conversation-scroll]` 四边一致（x=280 y=76 w=982 h=729），弹窗中心 (771,441) 对内容区中心 (771,440.5)，侧栏右缘 272 不被遮罩覆盖；hero 相位同样对齐；「注入系统提示词」后 chip 显示「说人话 ×」与总 token，会话层文件 `$DSH_HOME/sessions/<project>/<sessionId>/prompt-library-layers.json` 落盘，刷新后 chip 自动恢复，点 × 后 chip 消失且层文件 `layers` 变为 `[]`。验收临时数据已清理。
- 未做：未发送模型请求验证系统层正文实际进入模型上下文（系统段逻辑由单测覆盖）；旧版 0.2.2-rc.5 / 0.3.x 本轮只做声明与源码兼容核对，未真机回归。

### 升级

- 本地 link 安装：`git pull` + `pnpm install` + `pnpm build`，重启或刷新 DSH 到 0.4.0-rc.1 后即可使用（本版已在运行中的 0.4.0-rc.1 宿主真机验收通过）。
- GitHub 源安装：在插件管理里更新本仓库到 `v0.4.0`。
- 提示词库文件与会话层文件格式、路径不变，无需迁移。
- 若要从头复现验证：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm build`、`node --test tests/*.test.mjs`。

### 不变

- Host RPC 的 8 个 endpoint、manifest 形状与 `@Remote` 标记；客户端四个入口（`/` 菜单、确认弹窗、dock chips、设置页）的交互。
- 存储位置与文件格式、`dsh.client.inject` 的根拼写、React/zod 运行期依赖方式、公开 API 与 UI 文案。

## 0.3.0 — 2026-12-13

一句话：这是一版只改声明、不改行为的兼容发版——同一份 0.3.0 既能装在 DSH 0.2.2-rc.5 上，也能装在 0.3.x 上。

### 你会看到的变化

- `package.json` 新增 `engines.dsh = "^0.2.2-rc.5 || ^0.3.0-rc.1"`。以前没有这条声明，DSH 对任何宿主版本都放行；现在版本门真的会把关：

  | 宿主版本 | 结果 |
  | --- | --- |
  | `0.2.2-rc.5` | 通过 |
  | `0.3.0-rc.1` 与 `0.3.x` | 通过 |
  | `0.2.1` 及更早 | 拒绝（DSH 报 incompatible-version，不再装上后半坏） |
  | `0.4.0` | 拒绝 |

- 支持范围：`0.2.2` 及之后的 `0.2.x` 补丁版（含 `0.2.2` 正式版）也在范围内；未点名的预发布（如 `0.2.3-alpha.x`）不在。范围按 range 的实际语义算，不是只认两个版本号。
- 客户端 React peer 从只写 `^18.2.0` 改成 `^18.3.1 || ^19.3.1`：0.2.2-rc.5 的 React 18 与 0.3.x 的 React 19 都能装配；运行期仍然只 `require('react')`，不打包 React。
- 开发与 CI 改用 React 19 类型编译（`react@19.3.1` + `@types/react@~19.3`），编译基线 `@deepseek-ai/dsh-typert-protocol` 升到 `0.3.0-rc.1`；新增仅测试用的 `semver`，移除无人 import 的 `@deepseek-ai/dsh-session`。
- `dsh.client.inject` 的模块名一个字母都没改（仍是根拼写，没有 `/client` 后缀）——这是 0.2.2-rc.5 仍能加载的前提。

### 验证情况

- 新增守护测试 `tests/manifest.test.mjs`：10 条断言用 node-semver 判行为，不是字符串快照 —— 版本一致性（`package.json` 与 `dsh.plugin.json`）、`engines.dsh` 对 `0.2.2-rc.5`/`0.3.0-rc.1` 为真且对 `0.2.1-rc.3`/`0.4.0` 为假、React peer 覆盖 `18.3.1`/`19.3.1` 不覆盖 `20.0.0`、dev 基线三项、`dsh-session` 已移除、`inject` 无 `/client` 后缀。
- 全套单测 `node --test tests/*.test.mjs`：196 条，195 pass / 0 fail / 1 skipped（跳过的是 `gateway-reserved` 里「未设 `DSH_API_GATEWAY_CLIENT` 就只校验钉住的静态集合」那条，与本次改动无关）。
- 类型检查 `tsc -p tsconfig.json` 退出码 0（React 19.3 类型），`src/` 未做任何类型级修改。
- 构建 `pnpm build` 退出码 0，`git diff --stat lib/` 为空：声明面变更不产出运行时代码差异。
- `pnpm install --frozen-lockfile` 通过，`pnpm-lock.yaml` 的 `lockfileVersion` 仍是 `9.0`。
- lockfile 重生成时 `zod` 由 `4.4.3` 解析到 `4.6.7`（specifier 仍 `^4.4.3`），并补齐旧 lock 缺失的 `importers['.'].dependencies` 段；196 条测试全绿。
- 真机手测（2026-12-14，重启后，DSH 0.3.0-rc.1）：设置 → 提示词库列表渲染正常；`/` 选中一条后确认窗居中覆盖会话内容区、不遮侧栏；chip 显示正常（用户截图与文字确认）。`/` 菜单本体未单独截图（按「选中一条后进入确认窗」推断可用）；`×` 移除与「注入系统提示词」落盘未在本次手测覆盖。0.2.2-rc.5 侧未实测，仅验证了 `engines.dsh` 接受该版本。

### 升级

- 本地 link 安装：`git pull` + 重新安装依赖 + `npm run build`，刷新页面即可（本版没有运行期改动）。
- GitHub 源安装：在插件管理里把本仓库更新到 `v0.3.0`。
- 仓库配置：新增 `pnpm-workspace.yaml`（`autoInstallPeers: false`，与 lockfile 的 `settings.autoInstallPeers` 对齐）与 `.gitignore` 的 `.thincoder/`；维护者改用 pnpm（见 README「开发」）。
- 宿主版本：0.3.0-rc.1 上直接可用；0.2.1 及更早会被版本门拒绝，请先升级 DSH 到 0.2.2-rc.5 或 0.3.x。
- 提示词库文件 `$DSH_HOME/prompt-library/prompts.json` 与会话层文件格式不变，无需迁移；历史数据原样可读。

### 不变

- 运行期行为：`/` 选择、编辑后插入、最多 3 条会话系统层、chip、弹窗定位，均由旧代码原样执行。
- 存储路径与文件格式、`dsh.client.inject` 的包名拼写、公开 API 与 UI 文案。

## 0.2.1 — 2026-11-06

一句话：DSH 更新之后，弹窗不再漂到输入框下面。

### 你会看到的变化

- 点 `/` 选提示词后的确认窗，仍然居中盖在**会话内容区**上、不遮侧栏；DSH 0.2.2 之后也不会跑到输入框下方、把会话整片盖住。
- 弹窗开着时，侧栏展开/收起、窗口缩放、会话滚动，弹窗都跟着内容区走。

### 为什么会漂（根因）

- DSH 0.2.2 给输入框所在的那一层（composer 座位 `.an3WzG_composerSeat`）在 `[data-phase=active]` 下加了 `will-change: transform`。浏览器规则是：带 transform（含 `will-change: transform`）的元素会成为其内部 `position: fixed` 后代的**包含块**。
- 插件原本按视口坐标写 `left/top`，这些数字于是被当成「相对输入框那一层」的坐标 ⇒ 整体被推到输入框下方；高度仍按内容区算 ⇒ 会话被背景盖住。
- 0.2.1 不再假设「fixed = 视口」：先量一次真实矩形，反算包含块原点与缩放，回填 CSS 帧；必要时迭代 3 趟，吸收「fixed 后代计入滚动容器可滚动溢出」带来的滚动条位移。

### 验证情况

- 单测：新增 7 条 placement 用例（视口包含块 / 座位包含块 / 0.8 缩放 / 部分生效 / 幂等 / 退化输入 / 收敛阈值），全套 185 pass / 0 fail。
- 真机浏览器（Chrome，按 DSH 0.2.2 的 CSS 复刻 DOM）：7 个定位场景零偏差 —— hero 相位、active 相位（座位包含块）、滚动 300px、0.8 与 1.25 缩放、外层内边距变化、重复执行幂等；另有 3 项挂载期行为 —— 弹窗打开时相位翻转（包含块消失）、弹窗打开时滚动、卸载后监听器确实释放。
- 真机通过（2026-11-06，用户实测）：bundle 由 client HMR 自动替换，弹窗居中覆盖会话内容区、不再漂到输入框下面，会话也不再被整片盖住。

### 顺带修

- chip 里点开一条「提示词库里已删除」的层，再切到「插入输入框」：以前会报「内容已经变了」并且什么都不插入；现在直接把正文追加到输入框末尾（追加没有可校验的 `/查询` token，整份草稿是本刻从实时输入框算出来的）。

### 已知限制

- 0.2.0 记的「兜底文件搬入失败不自动重试」仍未修（未进本版）。
- 包含块若被旋转变换（rotate/skew）而非平移+缩放，本算法不保证；DSH 当前布局只有平移。

### 升级

- 本地 link 安装：`git pull` + `npm run build`，页面约 0.5 秒内自动热替换，**不用重启 DSH**。
- GitHub 源安装：在插件管理里更新本仓库到 `v0.2.1`。
- 提示词库文件与会话层文件格式不变，无需迁移。

### 不变

- 弹窗内容与交互、投递方式、token 估算、插入/系统层行为、库文件与会话层文件格式。

## 0.2.0 — 2026-10-30

一句话：系统层不再随 DSH 重启消失。

### 你会看到的变化

- 每个会话最多 3 条系统层；chip 显示在输入框上方；重启或刷新后自己回来，点 × 才移除。
- 加/删层先写盘再更新界面；写失败会提示，不会出现假 chip。
- 读失败先试备份/兜底，都不可用就按「没有层」处理；不阻塞会话或侧边栏。
- 读路径不写盘；只有你加/删层，或会话目录出现后搬入兜底文件，才写盘。

### 文件位置

- 提示词库：`$DSH_HOME/prompt-library/prompts.json`（0.1 不变）。
- 系统层：`$DSH_HOME/sessions/<项目>/<会话 id>/prompt-library-layers.json`；上一版 `.bak.json`。
- 会话目录不存在时先写 `$DSH_HOME/prompt-library/sessions/<会话 id>.json` 兜底，目录出现后搬入并删除兜底。
- 单文件上限 1 MiB；超过的不读、不解析。
- 错误提示：`layer-persist`（没保存成功）、`layer-read-failed`（读失败，拒绝覆盖）、`layer-readonly`（文件版本比插件新）、`session-invalid`（会话 id 不合法）。

### 已知限制

- 兜底搬入失败后，同一个进程里不会自己反复重试；下一次文件变化、加/删层或重启时会再试。0.2.1 候选。
- 层文件不纳入导入导出；换机后需要重新加层。

### 验证情况

- 真机通过：重启后文件还在、chip 回来、系统提示词含层正文；加层、第 4 条被拒、× 删除、F5 读回。
- 仅单测：空会话兜底搬入、损坏文件、10 MiB 超大文件、只读目录。
- 未测：单次读取新增耗时的计时预算。
- 两会话隔离：存储路径独立、单测覆盖；真机上两会话层内容相同，正文无法区分串层，不记「真机通过」。

### 不变

- 最多 3 条、同 id 更新、顺序、token 估算、菜单、设置页、弹窗；不加「已恢复」标记或开关。

## 0.1.0 — 2026-10-29

首个版本：

- `/` 提示词选择器：分组、搜索、token 估算。
- 编辑确认后插入；`/查询` 替换、前后文字保留、连续叠加。
- 系统层：每会话最多 3 条，chip + 总 token，单独移除，DSH 重启清空。
- 设置页增删改查、导入/导出；库文件原子写、备份、坏文件隔离。
- 本地存储，不联网。
- TypeScript + tsdown 构建；客户端单文件 bundle。
