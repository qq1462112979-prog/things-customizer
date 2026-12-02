import { clampNumber, normalizeFontFamily, sanitizeCssColor, sanitizeCssLength } from "./cssUtils";
import { DEFAULT_HEADINGS, DEFAULT_SEMANTIC_COLORS, DEFAULT_SETTINGS, FONT_CN_ALIASES } from "./presets";
import {
	CheckboxShape,
	CustomPreset,
	FormatStylesSettings,
	HeadingLevelStyle,
	HeadingsSettings,
	HighlightShape,
	SemanticColorsSettings,
	TagShape,
	TextTransformMode,
	ThingsCustomizerSettings,
	TypographySettings,
	ZonePalette,
} from "./types";

const HIGHLIGHT_SHAPES: readonly HighlightShape[] = ["classic", "pill", "underline", "glow-box"];
const TAG_SHAPES: readonly TagShape[] = ["pill", "rounded", "square", "outline"];
const CHECKBOX_SHAPES: readonly CheckboxShape[] = ["circle", "rounded", "square"];
const TRANSFORM_MODES: readonly TextTransformMode[] = ["none", "uppercase", "capitalize"];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickEnum<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
	return typeof raw === "string" && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

export function mergePalette(raw: Partial<ZonePalette> | null | undefined, fallback: ZonePalette): ZonePalette {
	const p = isPlainRecord(raw) ? (raw as Partial<ZonePalette>) : {};
	return {
		bgPrimary: sanitizeCssColor(p.bgPrimary, fallback.bgPrimary),
		bgTopBar: sanitizeCssColor(p.bgTopBar, fallback.bgTopBar),
		bgActiveTab: sanitizeCssColor(p.bgActiveTab, fallback.bgActiveTab),
		bgLeftSidebar: sanitizeCssColor(p.bgLeftSidebar, fallback.bgLeftSidebar),
		bgRightSidebar: sanitizeCssColor(p.bgRightSidebar, fallback.bgRightSidebar),
		bgRibbon: sanitizeCssColor(p.bgRibbon, fallback.bgRibbon),
		bgStatusBar: sanitizeCssColor(p.bgStatusBar, fallback.bgStatusBar),
		borderColor: sanitizeCssColor(p.borderColor, fallback.borderColor),
		textNormal: sanitizeCssColor(p.textNormal, fallback.textNormal),
		textMuted: sanitizeCssColor(p.textMuted, fallback.textMuted),
		accentColor: sanitizeCssColor(p.accentColor, fallback.accentColor),
	};
}

export function mergeTypography(raw: Partial<TypographySettings> | null | undefined): TypographySettings {
	const t = isPlainRecord(raw) ? (raw as Partial<TypographySettings>) : {};
	const d = DEFAULT_SETTINGS.typography;
	return {
		textFontFamily: normalizeFontFamily(t.textFontFamily, FONT_CN_ALIASES) || d.textFontFamily,
		uiFontFamily: normalizeFontFamily(t.uiFontFamily, FONT_CN_ALIASES) || d.uiFontFamily,
		monoFontFamily: normalizeFontFamily(t.monoFontFamily, FONT_CN_ALIASES) || d.monoFontFamily,
		editorFontSize: clampNumber(t.editorFontSize, 10, 40, d.editorFontSize),
		lineHeight: clampNumber(t.lineHeight, 1.0, 3.0, d.lineHeight),
		paragraphSpacing: clampNumber(t.paragraphSpacing, 0, 4.0, d.paragraphSpacing),
		sidebarFontSize: clampNumber(t.sidebarFontSize, 9, 28, d.sidebarFontSize),
		statusBarFontSize: clampNumber(t.statusBarFontSize, 9, 24, d.statusBarFontSize),
		settingsFontSize: clampNumber(t.settingsFontSize, 10, 28, d.settingsFontSize),
	};
}

function mergeHeadingLevel(
	raw: Partial<HeadingLevelStyle> | null | undefined,
	fallback: HeadingLevelStyle
): HeadingLevelStyle {
	const l = isPlainRecord(raw) ? (raw as Partial<HeadingLevelStyle>) : {};
	return {
		fontFamily: normalizeFontFamily(l.fontFamily, FONT_CN_ALIASES),
		size: sanitizeCssLength(l.size, fallback.size),
		weight: clampNumber(l.weight, 100, 900, fallback.weight),
		color: typeof l.color === "string" ? sanitizeCssColor(l.color, fallback.color, true) : fallback.color,
		underline: typeof l.underline === "boolean" ? l.underline : fallback.underline,
		smallCaps: typeof l.smallCaps === "boolean" ? l.smallCaps : fallback.smallCaps,
		transform: pickEnum(l.transform, TRANSFORM_MODES, fallback.transform),
	};
}

export function mergeHeadings(raw?: Partial<HeadingsSettings> | null): HeadingsSettings {
	const h = isPlainRecord(raw) ? (raw as Partial<HeadingsSettings>) : {};
	return {
		fontFamily: normalizeFontFamily(h.fontFamily, FONT_CN_ALIASES),
		matchUnderlineColor:
			typeof h.matchUnderlineColor === "boolean"
				? h.matchUnderlineColor
				: DEFAULT_HEADINGS.matchUnderlineColor,
		h1: mergeHeadingLevel(h.h1, DEFAULT_HEADINGS.h1),
		h2: mergeHeadingLevel(h.h2, DEFAULT_HEADINGS.h2),
		h3: mergeHeadingLevel(h.h3, DEFAULT_HEADINGS.h3),
		h4: mergeHeadingLevel(h.h4, DEFAULT_HEADINGS.h4),
		h5: mergeHeadingLevel(h.h5, DEFAULT_HEADINGS.h5),
		h6: mergeHeadingLevel(h.h6, DEFAULT_HEADINGS.h6),
	};
}

export function mergeFormats(raw: Partial<FormatStylesSettings> | null | undefined): FormatStylesSettings {
	const f = isPlainRecord(raw) ? (raw as Partial<FormatStylesSettings>) : {};
	const d = DEFAULT_SETTINGS.formats;
	return {
		boldColor: sanitizeCssColor(f.boldColor, d.boldColor),
		boldWeight: clampNumber(f.boldWeight, 100, 900, d.boldWeight),
		boldPillEnabled: typeof f.boldPillEnabled === "boolean" ? f.boldPillEnabled : d.boldPillEnabled,
		boldPillBg: sanitizeCssColor(f.boldPillBg, d.boldPillBg),
		boldUnderlineEnabled:
			typeof f.boldUnderlineEnabled === "boolean" ? f.boldUnderlineEnabled : d.boldUnderlineEnabled,

		italicColor: sanitizeCssColor(f.italicColor, d.italicColor),
		italicBgEnabled: typeof f.italicBgEnabled === "boolean" ? f.italicBgEnabled : d.italicBgEnabled,
		italicBg: sanitizeCssColor(f.italicBg, d.italicBg),
		italicNoSlant: typeof f.italicNoSlant === "boolean" ? f.italicNoSlant : d.italicNoSlant,

		highlightBg: sanitizeCssColor(f.highlightBg, d.highlightBg),
		highlightTextColor:
			typeof f.highlightTextColor === "string"
				? sanitizeCssColor(f.highlightTextColor, d.highlightTextColor, true)
				: d.highlightTextColor,
		highlightShape: pickEnum(f.highlightShape, HIGHLIGHT_SHAPES, d.highlightShape),

		tagColor: sanitizeCssColor(f.tagColor, d.tagColor),
		tagBg: sanitizeCssColor(f.tagBg, d.tagBg),
		tagBorderColor: sanitizeCssColor(f.tagBorderColor, d.tagBorderColor),
		tagShape: pickEnum(f.tagShape, TAG_SHAPES, d.tagShape),
		tagFontSize: clampNumber(f.tagFontSize, 9, 24, d.tagFontSize),

		inlineCodeColor: sanitizeCssColor(f.inlineCodeColor, d.inlineCodeColor),
		inlineCodeBg: sanitizeCssColor(f.inlineCodeBg, d.inlineCodeBg),
		blockquoteBorderColor: sanitizeCssColor(f.blockquoteBorderColor, d.blockquoteBorderColor),
		blockquoteBg: sanitizeCssColor(f.blockquoteBg, d.blockquoteBg),

		todoCheckboxShape: pickEnum(f.todoCheckboxShape, CHECKBOX_SHAPES, d.todoCheckboxShape),
		todoCheckboxSize: clampNumber(f.todoCheckboxSize, 12, 24, d.todoCheckboxSize),
		todoUncheckedBorderColor:
			typeof f.todoUncheckedBorderColor === "string"
				? sanitizeCssColor(f.todoUncheckedBorderColor, d.todoUncheckedBorderColor, true)
				: d.todoUncheckedBorderColor,
		todoUncheckedBg:
			typeof f.todoUncheckedBg === "string"
				? sanitizeCssColor(f.todoUncheckedBg, d.todoUncheckedBg, true)
				: d.todoUncheckedBg,
		todoUncheckedTextColor:
			typeof f.todoUncheckedTextColor === "string"
				? sanitizeCssColor(f.todoUncheckedTextColor, d.todoUncheckedTextColor, true)
				: d.todoUncheckedTextColor,
		todoCheckedBg:
			typeof f.todoCheckedBg === "string"
				? sanitizeCssColor(f.todoCheckedBg, d.todoCheckedBg, true)
				: d.todoCheckedBg,
		todoCheckmarkColor:
			typeof f.todoCheckmarkColor === "string"
				? sanitizeCssColor(f.todoCheckmarkColor, d.todoCheckmarkColor, true)
				: d.todoCheckmarkColor,
		todoCompletedTextColor:
			typeof f.todoCompletedTextColor === "string"
				? sanitizeCssColor(f.todoCompletedTextColor, d.todoCompletedTextColor, true)
				: d.todoCompletedTextColor,
		todoCompletedOpacity: clampNumber(f.todoCompletedOpacity, 0.2, 1.0, d.todoCompletedOpacity),
		todoStrikethrough:
			typeof f.todoStrikethrough === "boolean" ? f.todoStrikethrough : d.todoStrikethrough,
	};
}

export function mergeSemanticColors(raw: Partial<SemanticColorsSettings> | null | undefined): SemanticColorsSettings {
	const s = isPlainRecord(raw) ? (raw as Partial<SemanticColorsSettings>) : {};
	const d = DEFAULT_SEMANTIC_COLORS;
	return {
		blue: sanitizeCssColor(s.blue, d.blue),
		pink: sanitizeCssColor(s.pink, d.pink),
		green: sanitizeCssColor(s.green, d.green),
		yellow: sanitizeCssColor(s.yellow, d.yellow),
		orange: sanitizeCssColor(s.orange, d.orange),
		red: sanitizeCssColor(s.red, d.red),
		purple: sanitizeCssColor(s.purple, d.purple),
	};
}

export function mergeCustomPresets(rawPresets: unknown): CustomPreset[] {
	if (!Array.isArray(rawPresets)) return [];
	const result: CustomPreset[] = [];

	for (let i = 0; i < rawPresets.length; i++) {
		const item = rawPresets[i];
		if (!isPlainRecord(item)) continue;
		const id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : `custom-${i + 1}`;
		const name = typeof item.name === "string" && item.name.trim() ? item.name.trim() : `自定义模板 ${i + 1}`;
		const createdAt = typeof item.createdAt === "string" ? item.createdAt : "";

		result.push({
			id,
			name,
			createdAt,
			darkPalette: mergePalette(item.darkPalette as Partial<ZonePalette>, DEFAULT_SETTINGS.darkPalette),
			lightPalette: mergePalette(item.lightPalette as Partial<ZonePalette>, DEFAULT_SETTINGS.lightPalette),
			typography: mergeTypography(item.typography as Partial<TypographySettings>),
			headings: mergeHeadings(item.headings as Partial<HeadingsSettings>),
			formats: mergeFormats(item.formats as Partial<FormatStylesSettings>),
			semanticColors: mergeSemanticColors(item.semanticColors as Partial<SemanticColorsSettings>),
		});
	}

	return result;
}

export function mergeWithDefaults(raw: Partial<ThingsCustomizerSettings> | null | undefined): ThingsCustomizerSettings {
	const data = isPlainRecord(raw) ? (raw as Partial<ThingsCustomizerSettings>) : {};
	return {
		enabled: typeof data.enabled === "boolean" ? data.enabled : DEFAULT_SETTINGS.enabled,
		activePresetId:
			typeof data.activePresetId === "string" && data.activePresetId.trim()
				? data.activePresetId.trim()
				: DEFAULT_SETTINGS.activePresetId,
		darkPalette: mergePalette(data.darkPalette, DEFAULT_SETTINGS.darkPalette),
		lightPalette: mergePalette(data.lightPalette, DEFAULT_SETTINGS.lightPalette),
		typography: mergeTypography(data.typography),
		headings: mergeHeadings(data.headings),
		formats: mergeFormats(data.formats),
		semanticColors: mergeSemanticColors(data.semanticColors),
		customPresets: mergeCustomPresets(data.customPresets),
	};
}

export function parseSettingsImport(rawJson: string, fallbackCustomPresets: CustomPreset[]): ThingsCustomizerSettings {
	const parsed: unknown = JSON.parse(rawJson);
	if (!isPlainRecord(parsed)) {
		throw new Error("配置根结构必须是 JSON 对象");
	}
	const merged = mergeWithDefaults(parsed as Partial<ThingsCustomizerSettings>);
	if (!("customPresets" in parsed) || !Array.isArray(parsed.customPresets)) {
		merged.customPresets = mergeCustomPresets(fallbackCustomPresets);
	}
	return merged;
}
