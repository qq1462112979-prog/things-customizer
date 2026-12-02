# Changelog

## 1.2.0 - 2026-12-03

### Features
- **待办清单（Todo / Checkbox）深度定制**：在「特殊格式、Todo 与 Tag」新增「待办清单」卡片，支持勾选框形状（圆角方形 / 圆形 / 方角）、尺寸（12–24px）、未完成边框/底色/文字色、已完成填充色/对勾色、完成文本颜色、淡化透明度及删除线开关（兼容保留 Things 自定义特殊任务图标）。

## 1.1.0 - 2026-12-03

### Features
- **全量主题强调色接管**：补全 `--accent-h/s/l/d`、`--color-accent`、`--color-accent-1`、`--color-accent-2`、`--color-accent-hsl`、`--interactive-accent-hsl`、`--interactive-accent-hover`、`--text-on-accent`、`--text-selection`、`--link-color*` 与 `--base-h/s/d/l`，彻底覆盖 Obsidian 外观设置与 Things 默认主题色，动态计算高对比按钮文字色。
- **总控页显眼主题色与深浅切换**：在「总控与模板 → 全局控制」新增「外观基础配色模式（深色 / 浅色 / 跟随系统）」切换按钮、7 组一键切换主题色圆点色板及「当前模式主题强调色」取色器；并将「主题强调色」在「区块与配色」前置展示。
- **Things 七色语义调色板**：支持独立自定义并保存 `--blue` / `--pink` / `--green` / `--yellow` / `--orange` / `--red` / `--purple`（同步写入 `--color-*` 变量），纳入自定义预设快照与系统预设切换。

## 1.0.0 - 2026-12-03

### Features
- 初始正式版发布，提供面向 Obsidian Things 主题的非侵入式深度视觉定制能力。
- **总控与模板**：全局接管开关、命令面板快捷键、内置 3 套预设（`青黑深蓝高对比`、`纯黑极夜青`、`Things 原版默认`）、用户自定义模板增删改用、JSON 导入导出与重置。
- **字体与排版**：单框融合下拉检索的字体组合框（支持 `queryLocalFonts()` 系统扫描与中英文别名匹配）、正文/侧栏/底栏/设置页独立字号、行高与段落间距控制。
- **标题样式（H1–H6）**：完整实现全局/分级别字体、字号、字重、颜色、下划线、下划线跟随标题色、Small Caps 与大小写转换。
- **区块与配色**：Dark / Light 双模式独立调色（含顶栏与激活标签页背景），全量取色器支持预览 / 保存 / 取消与透明度保留。
- **特殊格式与 #Tag**：双视图一致的加粗、斜体（含取消倾斜）、4 种高亮形状、4 种 `#Tag` 形状、行内代码与引用块样式；设置页采用类 Obsidian 原生大外框与单一分隔线排版。

### Security & Hardening
- 新增 `src/cssUtils.ts` 与 `src/settingsSchema.ts`，对所有注入 `<style>` 的颜色、字体、长度、数值及 JSON 导入执行严格校验与 CSS 防注入清洗。
- 修复字体展示别名（如 `思源宋体 (Source Han Serif SC)`）在未扫描系统字体时误写入配置的问题，并自动迁移修复历史配置。
- 将本地 Vault 同步路径抽离至 `.deploy.local.json` / `OBSIDIAN_PLUGIN_DIR`，保持构建脚本跨平台可移植。
- 补齐 Node 原生零依赖单元测试套件（`npm test`）。
