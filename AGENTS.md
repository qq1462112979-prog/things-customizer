# Things Customizer — 项目工程规范与 Agent Rule 文档

> 本文件为 **Things Customizer**（`things-customizer`）的项目级工程规范与 AI Agent 协作规则。所有在本仓库工作的开发者与 AI Agent 均须遵守。

---

## 1. 项目定位与核心边界

- **核心定位**：面向 Obsidian **Things** 主题（及兼容 Obsidian 默认变量体系）的深度视觉定制插件，提供青黑深蓝高对比预设、全区域独立配色（含顶栏/激活标签/侧栏/状态栏）、单框融合字体检索、H1–H6 标题格式迁移与特殊格式/Tag 定制。
- **非侵入式接管原则**：
  - **严禁修改**用户 Vault 中的原版 `Things/theme.css`。
  - 所有视觉覆盖必须通过 `body.tc-enabled` 类名与单一 `<style id="things-customizer-styles">` 动态注入完成。
  - 关闭总开关或触发 `onunload()` 时，必须调用 `removeStyles()` 彻底移除 `tc-enabled` 与 `<style>` 节点，瞬间恢复 Obsidian 与 Things 默认外观。
- **零外部网络依赖**：插件运行时纯本地工作，禁止发起远程请求或引入外部字体 CDN。

---

## 2. 目录结构与模块边界

```text
src/
├── main.ts            # 插件入口：生命周期、命令注册、设置持久化（薄委托层）
├── types.ts           # 全局 TypeScript 类型契约
├── presets.ts         # 内置预设（青黑深蓝 / 纯黑极夜 / Things Classic）、精选字体与中英文别名表
├── cssUtils.ts        # 纯函数：CSS 颜色/长度/字体清洗与防注入校验（无 DOM / Obsidian 依赖）
├── settingsSchema.ts  # 纯函数：配置合并、默认值补全、历史畸形数据修复与 JSON 导入校验
├── fontHelper.ts      # 系统字体检测（queryLocalFonts）、别名展示格式化与选项合并
├── styleEngine.ts     # 将已校验的 Settings 编译为隔离 CSS 并管理 DOM 注入/清理
├── uiComponents.ts    # 通用 UI 控件：预览/保存/取消分离的取色器、单框融合字体组合框
└── settingsTab.ts     # 设置页（5 大分页：总控与模板 / 字体与排版 / 标题样式 / 区块与配色 / 特殊格式与 Tag）
scripts/
└── sync-to-vault.mjs  # 可选本地同步脚本（读取 OBSIDIAN_PLUGIN_DIR 或 .deploy.local.json）
tests/
├── run-tests.mjs      # esbuild 编译 + Node 原生测试运行器（npm test）
└── suite.test.ts      # 纯逻辑校验、Schema 迁移、防注入与 DOM 生命周期测试
```

### 模块分层铁律
1. **纯逻辑与 Obsidian API 解耦**：`cssUtils.ts`、`settingsSchema.ts`、`presets.ts`、`styleEngine.ts` 严禁直接 `import "obsidian"`，确保无需启动 Obsidian 客户端即可在 Node 环境执行真实单元测试。
2. **单一数据源**：颜色校验、字体别名还原、CSS 长度校验统一复用 `cssUtils.ts`，禁止在 `uiComponents.ts` 或 `settingsTab.ts` 中复制正则校验逻辑。

---

## 3. 安全、数据与 UI 交互铁律

### 3.1 CSS 防注入与数据校验
1. 所有注入 `<style>` 的字符串必须经过 `cssUtils.ts` 清洗：
   - 颜色字段：仅允许 `#RGB` / `#RRGGBB` / `#RRGGBBAA`、`rgb()` / `rgba()`（RGB 范围 `0..255`，Alpha `0..1`）与 `transparent`；严禁 `;`、`{`、`}`、`<`、`>`、`url(...)`、`expression(...)`。
   - 长度字段（如标题字号）：仅允许 `px` / `em` / `rem` / `%` 合法数值。
   - 字体名称：必须经过 `normalizeFontFamily()` 与 `sanitizeFontList()`。
2. **JSON 导入安全**：`parseSettingsImport()` 必须校验根结构为纯对象（拒绝 `null` / 数组 / 原始类型），并对全部字段、`customPresets` 逐一执行 `mergeWithDefaults` 归一与边界钳制。

### 3.2 字体选择器落盘契约
- UI 显示可使用 `"中文别名 (Font Family)"`（如 `"思源宋体 (Source Han Serif SC)"`），但写入 `settings` 与 CSS 的**必须是真实 CSS Font Family**（如 `"Source Han Serif SC"`）。
- `uiComponents.ts` 的 `blur` / `Enter` 提交路径若检测到输入框未改动显示文本，严禁因为未扫描系统字体而把展示标签误写入配置；`settingsSchema.ts` 与 `styleEngine.ts` 需对历史误存数据做自动还原。

### 3.3 取色器交互契约
- 所有颜色配置必须使用 `renderUniversalColorSetting`：
  - 拖动取色板或输入合法颜色时仅调用 `onPreview` 临时渲染克隆副本（不写入 `data.json`）。
  - 仅在点击「保存」或按 `Enter` 时调用 `onCommit` 正式落盘。
  - 点击「取消」、按 `Escape`、切换标签页或关闭设置页（`hide()`）时，立即恢复已保存配置样式。

### 3.4 设置页视觉与兼容性规则
- 插件自定义面板 CSS 必须限定在 `.tc-settings-container` 作用域内。
- `.tc-section-card` 使用「外框分组 + 内部 `1px` 单线分隔」的类 Obsidian 原生列表结构，禁止单条目独立套框或与原生边框叠加产生双层外框与错位分割线。
- 强调色按钮文字使用 `var(--text-on-accent, #ffffff)`，高亮底色优先使用 `color-mix(in srgb, var(--interactive-accent) ...)`（保留 `rgba` 兜底），避免硬编码特定主题色破坏其他预设对比度。

---

## 4. 构建、测试与本地同步流程

1. **禁止将个人路径写入公共仓库**：`esbuild.config.mjs` 与 `scripts/sync-to-vault.mjs` 通过环境变量 `OBSIDIAN_PLUGIN_DIR` 或被 `.gitignore` 忽略的 `.deploy.local.json` 读取本地 Vault 插件路径。
2. **交付前强制验证顺序**：每次修改 `src/` 或 `styles.css` 后，必须按顺序执行并全部通过：
   1. `npm run typecheck`（`tsc -noEmit -skipLibCheck` 零错误）
   2. `npm test`（`node tests/run-tests.mjs` 全部用例通过）
   3. `npm run build`（生产打包并按本地配置同步 `main.js`、`manifest.json`、`styles.css`）

---

## 5. Git 提交与发版规范

1. **精确暂存红线**：提交前必须先检查 `git status` 与 `git diff`，**只暂存本任务相关文件路径**，严禁默认执行 `git add -A` 或 `git add .`（防止 `.deploy.local.json`、临时产物或无关笔记进入历史）。
2. **提交信息格式**：遵循 Conventional Commits（`feat:` / `fix:` / `refactor:` / `test:` / `docs:` / `chore:`）。
3. **Obsidian 发版对齐铁律**：
   - 更新 `manifest.json`、`package.json` 的 `version` 字段；
   - 同步更新 `versions.json`（键为插件版本，值为最低支持 Obsidian 版本 `minAppVersion`）；
   - GitHub Release Tag **不带 `v` 前缀**（例如 `1.0.0`，以兼容 Obsidian 官方与 BRAT 识别），Release 附件必须包含且不少于：`main.js`、`manifest.json`、`styles.css`。
