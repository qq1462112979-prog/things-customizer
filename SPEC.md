# Things Customizer — 项目规范与架构说明书

## 1. 项目概览
- **插件 ID**：`things-customizer`
- **定位**：面向 Obsidian **Things** 主题（及兼容原生变量体系）的深度视觉定制插件。
- **核心原则**：
  1. **零侵入主题源码**：不改动原版 `Things/theme.css`，通过 `body.tc-enabled` 与 `<style id="things-customizer-styles">` 动态接管，关闭开关或卸载插件即刻无痕还原。
  2. **配置可校验、可迁移**：所有持久化配置与剪贴板 JSON 导入均经过 `settingsSchema.ts` 与 `cssUtils.ts` 的类型检查、数值钳制与 CSS 防注入过滤。
  3. **可测与可移植**：纯逻辑模块与 Obsidian API 完全解耦；构建同步路径通过 `.deploy.local.json` / `OBSIDIAN_PLUGIN_DIR` 外置，仓库不含个人本地路径。

---

## 2. 功能模块规范

### 2.1 总控与预设模板（`总控与模板`）
- **总开关与外观模式切换**：一键启用 / 停用全部样式接管，注册命令面板快捷切换（`toggle-things-customizer`）；支持在插件内直接切换 Obsidian 基础配色模式（深色 / 浅色 / 跟随系统），并提供当前模式快捷强调色圆点与取色器入口。
- **统一预设管理**：
  - 内置系统预设（`青黑深蓝高对比`、`纯黑极夜青（OLED）`、`Things 原版默认`）；
  - 用户自定义模板：支持新建保存当前完整外观快照（含深浅配色、排版、标题、格式与七色语义调色板）、一键应用、覆盖更新已有模板、删除模板。
- **备份与恢复**：JSON 剪贴板导出、严格 Schema 校验后的剪贴板导入（兼容无 `customPresets` 的精简导入并保留现有模板）、重置默认设置。

### 2.2 字体与排版（`字体与排版`）
- **系统字体库扫描**：基于 `window.queryLocalFonts()` 扫描本机已安装字体（无权限或环境不支持时静默降级至内置精选字体库）。
- **单框融合下拉选择框（`renderFontCombobox`）**：
  - 单输入框 + 右侧 `▾` 按钮，支持中英文别名检索（`FONT_CN_ALIASES`）与自定义字体名回车录入；
  - 显示层展示 `"中文别名 (Font Family)"`，配置与 CSS 层严格保存标准 Font Family。
- **分区域独立字号**：正文字号、左右侧栏字号、底部状态栏字号、设置页（Settings）字号，以及正文行高与段落间距。

### 2.3 标题样式 H1–H6（`标题样式`）
- 迁移并扩展 Things 主题标题格式化能力：
  - 全局标题字体（留空跟随正文字体）与「下划线颜色跟随标题自身颜色」开关；
  - `H1`–`H6` 独立子标签配置：独立字体、字体大小（`px` / `em` / `rem` / `%` 实时校验）、字重、颜色（可选留空继承默认）、底部下划线、小型大写字母（Small Caps）、大小写转换（无 / 全部大写 / 首字母大写）及单级别重置。
- 同时覆盖阅读视图（`.markdown-rendered` / `.markdown-preview-view`）与实时预览/源码视图（`.HyperMD-header-*` / `.cm-header-*`）。

### 2.4 区块与配色（`区块与配色`）
- **Dark / Light 双模式独立配置**：
  - 前置主题核心强调色（Accent Color）与快捷色板，完整接管 `--color-accent*`、`--accent-h/s/l/d`、`--interactive-accent*`、`--text-on-accent`、`--text-selection`、`--link-color*`；
  - 7 项区域背景：主工作区、顶栏（窗口标题栏 + 标签栏 + Ribbon 顶角）、激活标签页、左侧栏、右侧栏、功能区（Ribbon）、底部状态栏；
  - 3 项边界与高对比文字：区块分割线、正文主文字、次要文字。
- **Things 七色语义调色板（全局）**：支持自定义 `--blue`、`--pink`、`--green`、`--yellow`、`--orange`、`--red`、`--purple`（同步映射 `--color-*`）及恢复默认七色。
- **预览与提交分离取色器（`renderUniversalColorSetting`）**：支持取色板拾取与 `#RGB`/`#RRGGBB`/`#RRGGBBAA`/`rgb()`/`rgba()`/`transparent` 手工输入，保留原有 Alpha 透明度；修改实时预览页面效果，点击「保存」或按 `Enter` 落盘，点击「取消」、按 `Escape` 或离开页面自动回滚。

### 2.5 特殊格式、Todo 与 Tag（`特殊格式、Todo 与 Tag`）
- **加粗（Bold）**：文字颜色、字重、背景胶囊开关与底色、底部高亮线开关。
- **斜体（Italic）**：文字颜色、取消斜体倾斜（保持汉字直立防发虚）、浅底色开关与背景色。
- **高亮（Highlight）**：4 种形状（`classic` / `pill` / `underline` / `glow-box`）、背景/下划线色、文字颜色。
- **标签（#Tag）**：4 种形状（`pill` / `rounded` / `square` / `outline`）、文字色、背景色、边框色、字号，保证实时预览拆分的 `.cm-hashtag-begin`/`.cm-hashtag-end` 与阅读视图 `a.tag` 一致。
- **行内代码与引用块**：行内代码前/背景色与等宽字体、引用块左边框与背景色。
- **待办清单（Todo / Checkbox）**：勾选框形状（`rounded` / `circle` / `square`）与尺寸（`12–24px`）、未完成边框/底色/文字色、已完成填充色/对勾色（留空自动跟随强调色）、完成文本颜色、淡化透明度及删除线开关，同时保留 Things 主题的自定义特殊任务图标（`[!]`、`[?]`、`[/]` 等）。

---

## 3. 工程质量与发版契约
- 类型检查：`npm run typecheck`
- 自动化测试：`npm test`（覆盖 CSS 清洗防注入、颜色解析、字体别名还原、Schema 迁移与 DOM 注入清理）
- 生产构建：`npm run build`（生成 `main.js` 并按本地配置自动同步至 Vault）
- 发版清单：`manifest.json`、`versions.json`、`main.js`、`styles.css`、`README.md`、`CHANGELOG.md`、`AGENTS.md`、`LICENSE`。
