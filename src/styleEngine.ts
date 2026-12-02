import {
	clampNumber,
	colorToHsl,
	colorWithAlpha,
	getContrastTextColor,
	sanitizeCssColor,
	sanitizeCssLength,
	sanitizeFontList,
	shiftColorLightness,
} from "./cssUtils";
import { DEFAULT_HEADINGS, DEFAULT_SEMANTIC_COLORS, DEFAULT_SETTINGS, FONT_CN_ALIASES } from "./presets";
import {
	CheckboxShape,
	FormatStylesSettings,
	HeadingLevelStyle,
	HeadingsSettings,
	HighlightShape,
	SemanticColorsSettings,
	TagShape,
	ThingsCustomizerSettings,
	ZonePalette,
} from "./types";

const STYLE_ELEMENT_ID = "things-customizer-styles";
const BODY_CLASS = "tc-enabled";

function buildPaletteVars(palette: ZonePalette, isDark: boolean): string {
	const fallback = isDark ? DEFAULT_SETTINGS.darkPalette : DEFAULT_SETTINGS.lightPalette;
	const bgPrimary = sanitizeCssColor(palette.bgPrimary, fallback.bgPrimary);
	const bgTopBar = sanitizeCssColor(palette.bgTopBar, fallback.bgTopBar);
	const bgActiveTab = sanitizeCssColor(palette.bgActiveTab, fallback.bgActiveTab);
	const bgLeftSidebar = sanitizeCssColor(palette.bgLeftSidebar, fallback.bgLeftSidebar);
	const bgRightSidebar = sanitizeCssColor(palette.bgRightSidebar, fallback.bgRightSidebar);
	const bgRibbon = sanitizeCssColor(palette.bgRibbon, fallback.bgRibbon);
	const bgStatusBar = sanitizeCssColor(palette.bgStatusBar, fallback.bgStatusBar);
	const borderColor = sanitizeCssColor(palette.borderColor, fallback.borderColor);
	const textNormal = sanitizeCssColor(palette.textNormal, fallback.textNormal);
	const textMuted = sanitizeCssColor(palette.textMuted, fallback.textMuted);
	const accentColor = sanitizeCssColor(palette.accentColor, fallback.accentColor);

	const accentHsl = colorToHsl(accentColor);
	const baseHsl = colorToHsl(bgPrimary, isDark ? { h: 215, s: 44, l: 5 } : { h: 210, s: 20, l: 98 });
	const accent1 = shiftColorLightness(accentColor, isDark ? -4 : 4, accentColor);
	const accent2 = shiftColorLightness(accentColor, isDark ? 6 : 8, accentColor);
	const accentHover = shiftColorLightness(accentColor, isDark ? 7 : -7, accentColor);
	const textOnAccent = getContrastTextColor(accentColor);
	const hoverTint = colorWithAlpha(accentColor, isDark ? 0.1 : 0.08, "rgba(34, 211, 238, 0.10)");
	const activeTint = colorWithAlpha(accentColor, 0.14, "rgba(34, 211, 238, 0.14)");
	const selectionTint = colorWithAlpha(accentColor, 0.25, "rgba(34, 211, 238, 0.25)");

	const primaryAlt = isDark ? "#0D1524" : "#F8FAFC";
	const cardBg = isDark ? "rgba(255, 255, 255, 0.025)" : "rgba(15, 23, 42, 0.025)";
	return `
		--base-h: ${baseHsl.h};
		--base-s: ${baseHsl.s}%;
		${isDark ? `--base-d: ${baseHsl.l}%;` : `--base-l: ${baseHsl.l}%;`}
		--accent-h: ${accentHsl.h};
		--accent-s: ${accentHsl.s}%;
		--accent-l: ${accentHsl.l}%;
		--accent-d: ${accentHsl.l}%;
		--color-accent-hsl: ${accentHsl.h}, ${accentHsl.s}%, ${accentHsl.l}%;
		--interactive-accent-hsl: ${accentHsl.h}, ${accentHsl.s}%, ${accentHsl.l}%;
		--color-accent: ${accentColor};
		--color-accent-1: ${accent1};
		--color-accent-2: ${accent2};
		--interactive-accent: ${accentColor};
		--interactive-accent-hover: ${accentHover};
		--text-on-accent: ${textOnAccent};
		--text-accent: ${accentColor};
		--text-accent-hover: ${accentHover};
		--link-color: ${accentColor};
		--link-color-hover: ${accentHover};
		--link-external-color: ${accentColor};
		--link-external-color-hover: ${accentHover};
		--text-selection: ${selectionTint};
		--background-primary: ${bgPrimary};
		--background-primary-alt: ${primaryAlt};
		--background-secondary: ${bgLeftSidebar};
		--background-secondary-alt: ${bgRightSidebar};
		--background-modifier-border: ${borderColor};
		--background-modifier-hover: ${hoverTint};
		--titlebar-background: ${bgTopBar};
		--titlebar-background-focused: ${bgTopBar};
		--tab-container-background: ${bgTopBar};
		--tab-background-active: ${bgActiveTab};
		--text-normal: ${textNormal};
		--text-muted: ${textMuted};
		--tc-bg-topbar: ${bgTopBar};
		--tc-bg-active-tab: ${bgActiveTab};
		--tc-bg-left: ${bgLeftSidebar};
		--tc-bg-right: ${bgRightSidebar};
		--tc-bg-ribbon: ${bgRibbon};
		--tc-bg-status: ${bgStatusBar};
		--tc-border: ${borderColor};
		--tc-accent: ${accentColor};
		--tc-active-tint: ${activeTint};
		--tc-setting-card-bg: ${cardBg};
	`;
}

function buildSemanticColorVars(semantic?: SemanticColorsSettings): string {
	const d = DEFAULT_SEMANTIC_COLORS;
	const blue = sanitizeCssColor(semantic?.blue, d.blue);
	const pink = sanitizeCssColor(semantic?.pink, d.pink);
	const green = sanitizeCssColor(semantic?.green, d.green);
	const yellow = sanitizeCssColor(semantic?.yellow, d.yellow);
	const orange = sanitizeCssColor(semantic?.orange, d.orange);
	const red = sanitizeCssColor(semantic?.red, d.red);
	const purple = sanitizeCssColor(semantic?.purple, d.purple);
	return `
		--blue: ${blue};
		--pink: ${pink};
		--green: ${green};
		--yellow: ${yellow};
		--orange: ${orange};
		--red: ${red};
		--purple: ${purple};
		--color-blue: ${blue};
		--color-pink: ${pink};
		--color-green: ${green};
		--color-cyan: ${green};
		--color-yellow: ${yellow};
		--color-orange: ${orange};
		--color-red: ${red};
		--color-purple: ${purple};
	`;
}

function buildHeadingsCss(headings: HeadingsSettings): string {
	const levels: Array<{ num: number; style: HeadingLevelStyle; fallback: HeadingLevelStyle }> = [
		{ num: 1, style: headings.h1, fallback: DEFAULT_HEADINGS.h1 },
		{ num: 2, style: headings.h2, fallback: DEFAULT_HEADINGS.h2 },
		{ num: 3, style: headings.h3, fallback: DEFAULT_HEADINGS.h3 },
		{ num: 4, style: headings.h4, fallback: DEFAULT_HEADINGS.h4 },
		{ num: 5, style: headings.h5, fallback: DEFAULT_HEADINGS.h5 },
		{ num: 6, style: headings.h6, fallback: DEFAULT_HEADINGS.h6 },
	];

	const globalHeadingFont = sanitizeFontList(headings.fontFamily, FONT_CN_ALIASES);
	const rules: string[] = [];

	for (const { num, style, fallback } of levels) {
		const validColor = sanitizeCssColor(style.color, "", true);
		const safeSize = sanitizeCssLength(style.size, fallback.size);
		const safeWeight = clampNumber(style.weight, 100, 900, fallback.weight);
		const safeTransform =
			style.transform === "uppercase" || style.transform === "capitalize" || style.transform === "none"
				? style.transform
				: fallback.transform;
		const colorCss = validColor ? `color: ${validColor};` : "";
		const levelFont = sanitizeFontList(style.fontFamily, FONT_CN_ALIASES) || globalHeadingFont;
		const fontCss = levelFont ? `font-family: ${levelFont}, var(--font-text);` : "";
		const borderColor = headings.matchUnderlineColor && validColor ? validColor : "var(--tc-border)";
		const underlineCss = style.underline
			? `border-bottom: 2px solid ${borderColor}; padding-bottom: 2px;`
			: `border-bottom: none; padding-bottom: 0;`;
		const smallCapsCss = style.smallCaps ? "font-variant-caps: small-caps;" : "font-variant-caps: normal;";
		const transformCss = `text-transform: ${safeTransform};`;

		rules.push(`
		body.${BODY_CLASS} {
			--h${num}-size: ${safeSize};
			--h${num}-weight: ${safeWeight};
			${validColor ? `--h${num}-color: ${validColor};` : ""}
			${levelFont ? `--h${num}-font: ${levelFont}, var(--font-text);` : ""}
		}
		body.${BODY_CLASS} .markdown-preview-view h${num},
		body.${BODY_CLASS} .markdown-rendered h${num} {
			${fontCss}
			font-size: ${safeSize};
			font-weight: ${safeWeight};
			${colorCss}
			${underlineCss}
			${style.underline ? "width: 100%;" : ""}
			${smallCapsCss}
			${transformCss}
		}
		body.${BODY_CLASS} .HyperMD-header.HyperMD-header-${num}.cm-line {
			${fontCss}
			font-size: ${safeSize};
			font-weight: ${safeWeight};
			${underlineCss}
			${smallCapsCss}
			${transformCss}
		}
		${
			fontCss || validColor
				? `body.${BODY_CLASS} .cm-s-obsidian .cm-header-${num} { ${fontCss} ${colorCss} }`
				: ""
		}
		`);
	}

	return rules.join("\n");
}

function buildHighlightCss(formats: FormatStylesSettings): string {
	const d = DEFAULT_SETTINGS.formats;
	const highlightBg = sanitizeCssColor(formats.highlightBg, d.highlightBg);
	const highlightText = sanitizeCssColor(formats.highlightTextColor, "", true);
	const textColor = highlightText ? `color: ${highlightText};` : "";
	const shapeMap: Record<HighlightShape, string> = {
		classic: `
			background-color: ${highlightBg};
			border-radius: 3px;
			padding: 1px 3px;`,
		pill: `
			background-color: ${highlightBg};
			border-radius: 999px;
			padding: 1px 8px;`,
		underline: `
			background-color: transparent;
			border-bottom: 2px solid ${highlightBg};
			border-radius: 0;
			padding: 0 2px 1px 2px;`,
		"glow-box": `
			background-color: ${highlightBg};
			border: 1px solid ${highlightBg};
			border-radius: 5px;
			padding: 1px 5px;
			box-shadow: 0 0 8px ${highlightBg};`,
	};

	const shapeCss = shapeMap[formats.highlightShape] ?? shapeMap.classic;

	return `
	body.${BODY_CLASS} .cm-s-obsidian .cm-highlight,
	body.${BODY_CLASS} .markdown-rendered mark,
	body.${BODY_CLASS} .markdown-preview-view mark {
		${shapeCss}
		${textColor}
	}`;
}

function buildTagCss(formats: FormatStylesSettings): string {
	const d = DEFAULT_SETTINGS.formats;
	const tagColor = sanitizeCssColor(formats.tagColor, d.tagColor);
	const tagBg = sanitizeCssColor(formats.tagBg, d.tagBg);
	const tagBorderColor = sanitizeCssColor(formats.tagBorderColor, d.tagBorderColor);
	const tagFontSize = clampNumber(formats.tagFontSize, 9, 24, d.tagFontSize);

	const radiusMap: Record<TagShape, string> = {
		pill: "999px",
		rounded: "5px",
		square: "2px",
		outline: "999px",
	};

	const bg = formats.tagShape === "outline" ? "transparent" : tagBg;
	const border =
		formats.tagShape === "outline"
			? `1.5px solid ${tagBorderColor || tagColor}`
			: `1px solid ${tagBorderColor || "transparent"}`;
	const radius = radiusMap[formats.tagShape] ?? radiusMap.pill;

	return `
	body.${BODY_CLASS} a.tag,
	body.${BODY_CLASS} .markdown-rendered a.tag {
		color: ${tagColor};
		background-color: ${bg};
		border: ${border};
		border-radius: ${radius};
		font-size: ${tagFontSize}px;
		padding: 2px 8px;
		line-height: 1.4;
		text-decoration: none;
	}

	body.${BODY_CLASS} .cm-s-obsidian span.cm-hashtag {
		color: ${tagColor};
		background-color: ${bg};
		font-size: ${tagFontSize}px;
		padding-top: 2px;
		padding-bottom: 2px;
		border-top: ${border};
		border-bottom: ${border};
	}

	body.${BODY_CLASS} .cm-s-obsidian span.cm-hashtag-begin {
		border-left: ${border};
		border-top-left-radius: ${radius};
		border-bottom-left-radius: ${radius};
		padding-left: 7px;
	}

	body.${BODY_CLASS} .cm-s-obsidian span.cm-hashtag-end {
		border-right: ${border};
		border-top-right-radius: ${radius};
		border-bottom-right-radius: ${radius};
		padding-right: 7px;
	}`;
}

function buildTodoCss(formats: FormatStylesSettings): string {
	const d = DEFAULT_SETTINGS.formats;
	const radiusMap: Record<CheckboxShape, string> = {
		circle: "50%",
		rounded: "30%",
		square: "2px",
	};
	const radius = radiusMap[formats.todoCheckboxShape] ?? radiusMap.rounded;
	const checkboxSize = clampNumber(formats.todoCheckboxSize, 12, 24, d.todoCheckboxSize);
	const uncheckedBorder = sanitizeCssColor(formats.todoUncheckedBorderColor, "", true) || "var(--text-muted)";
	const uncheckedBg = sanitizeCssColor(formats.todoUncheckedBg, "", true) || "transparent";
	const uncheckedText = sanitizeCssColor(formats.todoUncheckedTextColor, "", true);
	const checkedBg = sanitizeCssColor(formats.todoCheckedBg, "", true) || "var(--tc-accent)";
	const checkmarkColor = sanitizeCssColor(formats.todoCheckmarkColor, "", true) || "var(--text-on-accent)";
	const completedText = sanitizeCssColor(formats.todoCompletedTextColor, "", true) || "var(--text-muted)";
	const completedOpacity = clampNumber(formats.todoCompletedOpacity, 0.2, 1.0, d.todoCompletedOpacity);
	const strikethroughCss = formats.todoStrikethrough ? "line-through" : "none";

	const uncheckedTextRule = uncheckedText
		? `
	body.${BODY_CLASS} .markdown-preview-view ul > li.task-list-item:not(.is-checked),
	body.${BODY_CLASS} .markdown-rendered ul > li.task-list-item:not(.is-checked),
	body.${BODY_CLASS} .markdown-source-view.mod-cm6 .HyperMD-task-line[data-task=" "] {
		color: ${uncheckedText};
	}`
		: "";

	return `
	body.${BODY_CLASS} {
		--checkbox-radius: ${radius};
		--checkbox-size: ${checkboxSize}px;
		--checkbox-border-color: ${uncheckedBorder};
		--checkbox-border-color-hover: ${checkedBg};
		--checkbox-color: ${checkedBg};
		--checkbox-color-hover: ${checkedBg};
		--checkbox-marker-color: ${checkmarkColor};
	}

	body.${BODY_CLASS} input[type="checkbox"].task-list-item-checkbox:not(:checked) {
		border-color: ${uncheckedBorder};
		background-color: ${uncheckedBg};
	}

	body.${BODY_CLASS} input[type="checkbox"].task-list-item-checkbox:checked:not([data-task]),
	body.${BODY_CLASS} input[type="checkbox"].task-list-item-checkbox[data-task="x"]:checked,
	body.${BODY_CLASS} input[type="checkbox"].task-list-item-checkbox[data-task="X"]:checked {
		background-color: ${checkedBg};
		border-color: ${checkedBg};
	}
	${uncheckedTextRule}

	body.${BODY_CLASS} .markdown-preview-view ul > li.task-list-item.is-checked[data-task="x"],
	body.${BODY_CLASS} .markdown-preview-view ul > li.task-list-item.is-checked[data-task="X"],
	body.${BODY_CLASS} .markdown-preview-view ul > li.task-list-item.is-checked:not([data-task]),
	body.${BODY_CLASS} .markdown-rendered ul > li.task-list-item.is-checked[data-task="x"],
	body.${BODY_CLASS} .markdown-rendered ul > li.task-list-item.is-checked[data-task="X"],
	body.${BODY_CLASS} .markdown-rendered ul > li.task-list-item.is-checked:not([data-task]),
	body.${BODY_CLASS} .markdown-source-view.mod-cm6 .HyperMD-task-line[data-task="x"],
	body.${BODY_CLASS} .markdown-source-view.mod-cm6 .HyperMD-task-line[data-task="X"] {
		color: ${completedText};
		opacity: ${completedOpacity};
		text-decoration: ${strikethroughCss};
	}

	body.${BODY_CLASS} .markdown-preview-view ul > li.task-list-item.is-checked[data-task="x"] > p,
	body.${BODY_CLASS} .markdown-preview-view ul > li.task-list-item.is-checked[data-task="X"] > p,
	body.${BODY_CLASS} .markdown-rendered ul > li.task-list-item.is-checked[data-task="x"] > p,
	body.${BODY_CLASS} .markdown-rendered ul > li.task-list-item.is-checked[data-task="X"] > p {
		text-decoration: ${strikethroughCss};
	}`;
}

export function compileStyles(settings: ThingsCustomizerSettings): string {
	const { darkPalette, lightPalette, typography, headings, formats, semanticColors } = settings;
	const dt = DEFAULT_SETTINGS.typography;
	const df = DEFAULT_SETTINGS.formats;

	const textFont = sanitizeFontList(typography.textFontFamily, FONT_CN_ALIASES);
	const uiFont = sanitizeFontList(typography.uiFontFamily, FONT_CN_ALIASES);
	const monoFont = sanitizeFontList(typography.monoFontFamily, FONT_CN_ALIASES);

	const editorFontSize = clampNumber(typography.editorFontSize, 10, 40, dt.editorFontSize);
	const lineHeight = clampNumber(typography.lineHeight, 1.0, 3.0, dt.lineHeight);
	const paragraphSpacing = clampNumber(typography.paragraphSpacing, 0, 4.0, dt.paragraphSpacing);
	const sidebarFontSize = clampNumber(typography.sidebarFontSize, 9, 28, dt.sidebarFontSize);
	const statusBarFontSize = clampNumber(typography.statusBarFontSize, 9, 24, dt.statusBarFontSize);
	const settingsFontSize = clampNumber(typography.settingsFontSize, 10, 28, dt.settingsFontSize);

	const boldColor = sanitizeCssColor(formats.boldColor, df.boldColor);
	const boldWeight = clampNumber(formats.boldWeight, 100, 900, df.boldWeight);
	const boldPillBg = sanitizeCssColor(formats.boldPillBg, df.boldPillBg);
	const italicColor = sanitizeCssColor(formats.italicColor, df.italicColor);
	const italicBg = sanitizeCssColor(formats.italicBg, df.italicBg);
	const highlightBg = sanitizeCssColor(formats.highlightBg, df.highlightBg);
	const inlineCodeColor = sanitizeCssColor(formats.inlineCodeColor, df.inlineCodeColor);
	const inlineCodeBg = sanitizeCssColor(formats.inlineCodeBg, df.inlineCodeBg);
	const blockquoteBorderColor = sanitizeCssColor(formats.blockquoteBorderColor, df.blockquoteBorderColor);
	const blockquoteBg = sanitizeCssColor(formats.blockquoteBg, df.blockquoteBg);

	const fontFamilyVars = [
		textFont ? `--font-text-override: ${textFont}; --font-text: ${textFont}, var(--font-default);` : "",
		uiFont ? `--font-interface-override: ${uiFont}; --font-interface: ${uiFont}, var(--font-default);` : "",
		monoFont ? `--font-monospace-override: ${monoFont}; --font-monospace: ${monoFont}, monospace;` : "",
	]
		.filter(Boolean)
		.join("\n\t\t");

	const boldPillCss = formats.boldPillEnabled
		? `
		background-color: ${boldPillBg};
		padding: 1px 5px;
		border-radius: 4px;`
		: "";

	const boldUnderlineCss = formats.boldUnderlineEnabled
		? `
		border-bottom: 1.5px solid ${boldColor};
		padding-bottom: 1px;`
		: "";

	const italicBgCss = formats.italicBgEnabled
		? `
		background-color: ${italicBg};
		padding: 1px 4px;
		border-radius: 3px;`
		: "";

	const italicSlantCss = formats.italicNoSlant ? "font-style: normal;" : "";

	return `
	/* Things Customizer - 自动生成样式 */
	body.${BODY_CLASS} {
		--font-text-size: ${editorFontSize}px;
		--line-height-normal: ${lineHeight};
		--p-spacing: ${paragraphSpacing}em;
		--text-highlight-bg: ${highlightBg};
		${buildSemanticColorVars(semanticColors)}
		${fontFamilyVars}
	}

	body.${BODY_CLASS}.theme-dark {
		${buildPaletteVars(darkPalette, true)}
	}

	body.${BODY_CLASS}.theme-light {
		${buildPaletteVars(lightPalette, false)}
	}

	/* 强制开关、CTA 按钮与强调交互使用自定义主题强调色 */
	body.${BODY_CLASS} .checkbox-container.is-enabled,
	body.${BODY_CLASS} button.mod-cta {
		background-color: var(--interactive-accent);
		color: var(--text-on-accent);
	}

	body.${BODY_CLASS} button.mod-cta:hover {
		background-color: var(--interactive-accent-hover);
	}

	/* 主工作区背景 */
	body.${BODY_CLASS} .workspace-split.mod-root .workspace-leaf-content,
	body.${BODY_CLASS} .workspace-split.mod-root .view-content {
		background-color: var(--background-primary);
		color: var(--text-normal);
	}

	/* 顶栏（窗口标题栏、标签栏容器、Ribbon 顶部角、窗口控制按钮） */
	body.${BODY_CLASS} .titlebar,
	body.${BODY_CLASS} .titlebar-button-container,
	body.${BODY_CLASS} .workspace-tab-header-container,
	body.${BODY_CLASS} .workspace-ribbon.mod-left::before {
		background-color: var(--tc-bg-topbar);
	}

	body.${BODY_CLASS} .workspace-tab-header-container {
		border-bottom: 1px solid var(--tc-border);
	}

	body.${BODY_CLASS} .mod-root .workspace-tab-header.is-active,
	body.${BODY_CLASS} .mod-root .workspace-tab-header.is-active .workspace-tab-header-inner {
		background-color: var(--tc-bg-active-tab);
		color: var(--text-normal);
	}

	/* 左侧边栏 */
	body.${BODY_CLASS} .workspace-split.mod-left-split,
	body.${BODY_CLASS} .workspace-split.mod-left-split .workspace-leaf-content,
	body.${BODY_CLASS} .workspace-split.mod-left-split .workspace-tabs {
		background-color: var(--tc-bg-left);
	}

	body.${BODY_CLASS} .workspace-split.mod-left-split .nav-file-title,
	body.${BODY_CLASS} .workspace-split.mod-left-split .nav-folder-title,
	body.${BODY_CLASS} .workspace-split.mod-left-split .tree-item-self,
	body.${BODY_CLASS} .workspace-split.mod-left-split .outline {
		font-size: ${sidebarFontSize}px;
		${uiFont ? `font-family: ${uiFont}, var(--font-interface);` : ""}
	}

	/* 右侧边栏 */
	body.${BODY_CLASS} .workspace-split.mod-right-split,
	body.${BODY_CLASS} .workspace-split.mod-right-split .workspace-leaf-content,
	body.${BODY_CLASS} .workspace-split.mod-right-split .workspace-tabs {
		background-color: var(--tc-bg-right);
	}

	body.${BODY_CLASS} .workspace-split.mod-right-split .tree-item-self,
	body.${BODY_CLASS} .workspace-split.mod-right-split .search-result-file-title,
	body.${BODY_CLASS} .workspace-split.mod-right-split .metadata-container,
	body.${BODY_CLASS} .workspace-split.mod-right-split .outline {
		font-size: ${sidebarFontSize}px;
		${uiFont ? `font-family: ${uiFont}, var(--font-interface);` : ""}
	}

	/* 功能区（Ribbon） */
	body.${BODY_CLASS} .workspace-ribbon.mod-left,
	body.${BODY_CLASS} .workspace-ribbon.mod-left.is-collapsed {
		background-color: var(--tc-bg-ribbon);
		border-right: 1px solid var(--tc-border);
	}

	/* 底部状态栏 */
	body.${BODY_CLASS} .status-bar {
		background-color: var(--tc-bg-status);
		border-top: 1px solid var(--tc-border);
		font-size: ${statusBarFontSize}px;
	}

	/* 设置页（Settings）独立字号与类原生大外框分组（不改单行原生分割线） */
	body.${BODY_CLASS} .modal.mod-settings .vertical-tab-header {
		background-color: var(--tc-bg-left);
		border-right: 1px solid var(--tc-border);
	}

	body.${BODY_CLASS} .modal.mod-settings .vertical-tab-content {
		background-color: var(--background-primary);
	}

	body.${BODY_CLASS} .modal.mod-settings .vertical-tab-nav-item,
	body.${BODY_CLASS} .modal.mod-settings .setting-item-name,
	body.${BODY_CLASS} .modal.mod-settings .tc-section-title {
		font-size: ${settingsFontSize}px;
		${uiFont ? `font-family: ${uiFont}, var(--font-interface);` : ""}
	}

	body.${BODY_CLASS} .modal.mod-settings .setting-item-description,
	body.${BODY_CLASS} .modal.mod-settings .tc-section-desc {
		font-size: ${Math.max(11, settingsFontSize - 2)}px;
	}

	body.${BODY_CLASS} .modal.mod-settings .installed-plugins-container,
	body.${BODY_CLASS} .modal.mod-settings .setting-items {
		background-color: var(--tc-setting-card-bg);
		border: 1px solid var(--tc-border);
		border-radius: 8px;
		padding: 0;
		overflow: hidden;
	}

	body.${BODY_CLASS} .modal.mod-settings .installed-plugins-container .setting-item,
	body.${BODY_CLASS} .modal.mod-settings .setting-items .setting-item {
		background-color: transparent;
		border-radius: 0;
		margin: 0;
		padding: 12px 16px;
		align-items: center;
	}

	body.${BODY_CLASS} .modal.mod-settings .installed-plugins-container .setting-item:first-child,
	body.${BODY_CLASS} .modal.mod-settings .setting-items .setting-item:first-child {
		border-top: none;
	}

	body.${BODY_CLASS} .modal.mod-settings .setting-item:not(.setting-item-heading) {
		align-items: center;
	}

	body.${BODY_CLASS} .modal.mod-settings .setting-item-description:empty {
		display: none;
	}

	/* 侧栏选中态与激活标签 */
	body.${BODY_CLASS} .nav-file-title.is-active,
	body.${BODY_CLASS} .nav-folder-title.is-active {
		background-color: var(--tc-active-tint);
		color: var(--tc-accent);
	}

	body.${BODY_CLASS} .workspace-tab-header.is-active {
		border-bottom: 2px solid var(--tc-accent);
	}

	/* 正文排版 */
	body.${BODY_CLASS} .markdown-source-view.mod-cm6 .cm-scroller,
	body.${BODY_CLASS} .markdown-preview-view,
	body.${BODY_CLASS} .markdown-rendered {
		font-size: ${editorFontSize}px;
		line-height: ${lineHeight};
		${textFont ? `font-family: ${textFont}, var(--font-text);` : ""}
	}

	/* 标题样式（H1-H6） */
	${buildHeadingsCss(headings)}

	/* 加粗 */
	body.${BODY_CLASS} .cm-s-obsidian .cm-strong,
	body.${BODY_CLASS} .markdown-rendered strong,
	body.${BODY_CLASS} .markdown-preview-view strong {
		color: ${boldColor};
		font-weight: ${boldWeight};
		${boldPillCss}
		${boldUnderlineCss}
	}

	/* 斜体 */
	body.${BODY_CLASS} .cm-s-obsidian .cm-em,
	body.${BODY_CLASS} .markdown-rendered em,
	body.${BODY_CLASS} .markdown-preview-view em {
		color: ${italicColor};
		${italicSlantCss}
		${italicBgCss}
	}

	/* 高亮 */
	${buildHighlightCss(formats)}

	/* Tag */
	${buildTagCss(formats)}

	/* 行内代码 */
	body.${BODY_CLASS} .cm-s-obsidian .cm-inline-code,
	body.${BODY_CLASS} .markdown-rendered :not(pre) > code,
	body.${BODY_CLASS} .markdown-preview-view :not(pre) > code {
		color: ${inlineCodeColor};
		background-color: ${inlineCodeBg};
		${monoFont ? `font-family: ${monoFont}, var(--font-monospace);` : ""}
	}

	/* 引用块 */
	body.${BODY_CLASS} .markdown-rendered blockquote,
	body.${BODY_CLASS} .markdown-preview-view blockquote,
	body.${BODY_CLASS} .cm-s-obsidian .HyperMD-quote {
		border-left: 3px solid ${blockquoteBorderColor};
		background-color: ${blockquoteBg};
	}

	/* 待办清单（Todo / Checkbox） */
	${buildTodoCss(formats)}
	`;
}

export function applyStyles(settings: ThingsCustomizerSettings): void {
	if (!settings.enabled) {
		removeStyles();
		return;
	}

	document.body.classList.add(BODY_CLASS);
	let styleEl = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
	if (!styleEl) {
		styleEl = document.createElement("style");
		styleEl.id = STYLE_ELEMENT_ID;
		document.head.appendChild(styleEl);
	}
	styleEl.textContent = compileStyles(settings);
}

export function removeStyles(): void {
	document.body.classList.remove(BODY_CLASS);
	const styleEl = document.getElementById(STYLE_ELEMENT_ID);
	if (styleEl) {
		styleEl.remove();
	}
}
