export interface ZonePalette {
	bgPrimary: string;
	bgTopBar: string;
	bgActiveTab: string;
	bgLeftSidebar: string;
	bgRightSidebar: string;
	bgRibbon: string;
	bgStatusBar: string;
	borderColor: string;
	textNormal: string;
	textMuted: string;
	accentColor: string;
}

export interface SemanticColorsSettings {
	blue: string;
	pink: string;
	green: string;
	yellow: string;
	orange: string;
	red: string;
	purple: string;
}

export interface TypographySettings {
	textFontFamily: string;
	uiFontFamily: string;
	monoFontFamily: string;
	editorFontSize: number;
	lineHeight: number;
	paragraphSpacing: number;
	sidebarFontSize: number;
	statusBarFontSize: number;
	settingsFontSize: number;
}

export type HighlightShape = "classic" | "pill" | "underline" | "glow-box";
export type TagShape = "pill" | "rounded" | "square" | "outline";
export type CheckboxShape = "circle" | "rounded" | "square";
export type TextTransformMode = "none" | "uppercase" | "capitalize";

export interface HeadingLevelStyle {
	fontFamily: string;
	size: string;
	weight: number;
	color: string;
	underline: boolean;
	smallCaps: boolean;
	transform: TextTransformMode;
}

export interface HeadingsSettings {
	fontFamily: string;
	matchUnderlineColor: boolean;
	h1: HeadingLevelStyle;
	h2: HeadingLevelStyle;
	h3: HeadingLevelStyle;
	h4: HeadingLevelStyle;
	h5: HeadingLevelStyle;
	h6: HeadingLevelStyle;
}

export interface FormatStylesSettings {
	boldColor: string;
	boldWeight: number;
	boldPillEnabled: boolean;
	boldPillBg: string;
	boldUnderlineEnabled: boolean;

	italicColor: string;
	italicBgEnabled: boolean;
	italicBg: string;
	italicNoSlant: boolean;

	highlightBg: string;
	highlightTextColor: string;
	highlightShape: HighlightShape;

	tagColor: string;
	tagBg: string;
	tagBorderColor: string;
	tagShape: TagShape;
	tagFontSize: number;

	inlineCodeColor: string;
	inlineCodeBg: string;
	blockquoteBorderColor: string;
	blockquoteBg: string;

	todoCheckboxShape: CheckboxShape;
	todoCheckboxSize: number;
	todoUncheckedBorderColor: string;
	todoUncheckedBg: string;
	todoUncheckedTextColor: string;
	todoCheckedBg: string;
	todoCheckmarkColor: string;
	todoCompletedTextColor: string;
	todoCompletedOpacity: number;
	todoStrikethrough: boolean;
}

export interface CustomPreset {
	id: string;
	name: string;
	createdAt: string;
	darkPalette: ZonePalette;
	lightPalette: ZonePalette;
	typography: TypographySettings;
	headings: HeadingsSettings;
	formats: FormatStylesSettings;
	semanticColors?: SemanticColorsSettings;
}

export interface ThingsCustomizerSettings {
	enabled: boolean;
	activePresetId: string;
	darkPalette: ZonePalette;
	lightPalette: ZonePalette;
	typography: TypographySettings;
	headings: HeadingsSettings;
	formats: FormatStylesSettings;
	semanticColors: SemanticColorsSettings;
	customPresets: CustomPreset[];
}

export interface ThemePreset {
	id: string;
	name: string;
	description: string;
	darkPalette: ZonePalette;
	lightPalette: ZonePalette;
	headings?: Partial<HeadingsSettings>;
	formats: Partial<FormatStylesSettings>;
	semanticColors?: Partial<SemanticColorsSettings>;
}
