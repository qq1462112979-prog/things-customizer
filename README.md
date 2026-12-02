# Things Customizer

面向 **Obsidian Things** 主题的深度视觉定制插件：提供青黑深蓝高对比预设、全工作区独立配色（含顶栏与激活标签）、单框融合中英文字体搜索选择器、H1–H6 标题格式定制，以及阅读/实时预览双视图一致的特殊格式与 Tag 样式。

## 核心特性

- **非侵入式接管**：不修改原版 `Things/theme.css`，通过 `body.tc-enabled` 与动态 `<style>` 注入样式；关闭开关或卸载插件即刻恢复原生外观。
- **总控、外观切换与主题色接管**：插件内直接切换 Obsidian 深色 / 浅色 / 跟随系统配色模式；完整接管 Obsidian 与 Things 的 `--color-accent*`、`--accent-h/s/l`、`--interactive-accent*`、`--text-on-accent` 与链接/开关高亮，总控页提供常用主题色圆点一键切换与实时取色。
- **预设模板管理**：内置 3 套系统预设（`青黑深蓝高对比`、`纯黑极夜青（OLED）`、`Things 原版默认`），支持保存/应用/覆盖/删除自定义完整模板及 JSON 剪贴板导入导出。
- **全区域独立配色（Dark / Light 分离）+ Things 七色语义调色板**：分别控制主工作区、顶栏（窗口栏 + 标签栏）、激活标签、左右侧栏、功能区（Ribbon）、底部状态栏背景、边框/正文/次要文字，以及全局 `--blue` / `--pink` / `--green` / `--yellow` / `--orange` / `--red` / `--purple`。
- **预览/保存分离取色器**：支持取色板与 `#Hex`/`#Hex8`/`rgba()` 输入（保留透明度）；改动即时预览，点击「保存」或回车落盘，点击「取消」或关闭设置页自动回滚。
- **单框融合字体选择器**：结合 `window.queryLocalFonts()` 扫描本机字体与精选字库，支持中文别名检索（如“微软雅黑”“思源宋体”“霞鹜文楷”）与自定义字体输入。
- **字体与独立字号**：分别调整正文、左右侧栏、底部状态栏、设置页（Settings）字体大小与正文行高、段落间距。
- **标题样式（H1–H6）**：支持全局与单级别标题字体、字号、字重、颜色、下划线开关与跟随标题色、小型大写字母（Small Caps）和大小写转换。
- **特殊格式、Todo 与 #Tag**：双视图一致的加粗（胶囊/底线）、斜体（支持取消倾斜防中文发虚）、高亮（4 种形状）、`#Tag`（4 种形状）、行内代码、引用块，以及待办清单 Todo（勾选框形状/尺寸、未完成与已完成配色、透明度与删除线开关）。

## 安装方式

### 方式一：通过 BRAT 安装（推荐）
1. 在 Obsidian 中安装并启用社区插件 **BRAT**。
2. 打开 BRAT 设置，点击 **Add Beta plugin**，填入本仓库地址，即可自动拉取 Release 产物安装与更新。

### 方式二：手动安装
1. 从 [GitHub Releases](../../releases) 下载最新版本的 `main.js`、`manifest.json`、`styles.css`。
2. 放入你的 Vault 目录：`<你的仓库>/.obsidian/plugins/things-customizer/`。
3. 在 Obsidian「设置 → 第三方插件」中启用 **Things Customizer**（推荐搭配 **Things** 主题使用）。

## 开发与构建

```bash
# 安装依赖
npm install

# 类型检查
npm run typecheck

# 运行自动化单元测试
npm test

# 生产构建（生成 main.js）
npm run build
```

### 同步到本地 Obsidian 测试库

通过环境变量 `OBSIDIAN_PLUGIN_DIR` 或仓库根目录（已加入 `.gitignore`）的 `.deploy.local.json` 指定目标插件目录，执行 `npm run build` 或 `npm run sync` 即可自动复制 `main.js`、`manifest.json`、`styles.css`：

```json
{
  "vaultPluginDir": "你的Vault路径/.obsidian/plugins/things-customizer"
}
```

## 开源协议

[MIT License](./LICENSE)
