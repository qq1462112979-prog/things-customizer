import { CURATED_MONO_FONTS, CURATED_TEXT_FONTS, FONT_CN_ALIASES } from "./presets";

interface LocalFontData {
	family: string;
}

type QueryLocalFontsFn = () => Promise<LocalFontData[]>;

export interface FontOption {
	value: string;
	label: string;
	searchText: string;
}

let cachedLocalFonts: string[] | null = null;

/**
 * 尝试读取本机已安装字体列表；若浏览器/Electron 权限受限或不支持，
 * 自动降级为空数组，并由 mergeFontOptions 合并精选字体列表。
 */
export async function detectLocalFonts(forceRefresh = false): Promise<{
	fonts: string[];
	fromSystem: boolean;
}> {
	if (cachedLocalFonts && !forceRefresh) {
		return { fonts: cachedLocalFonts, fromSystem: cachedLocalFonts.length > 0 };
	}

	try {
		const win = window as unknown as { queryLocalFonts?: QueryLocalFontsFn };
		if (typeof win.queryLocalFonts === "function") {
			const list = await win.queryLocalFonts();
			const unique = Array.from(
				new Set(list.map((item) => item.family?.trim()).filter((name): name is string => Boolean(name)))
			).sort((a, b) => a.localeCompare(b, "zh-CN"));

			if (unique.length > 0) {
				cachedLocalFonts = unique;
				return { fonts: unique, fromSystem: true };
			}
		}
	} catch {
		// 权限被拒绝或当前环境不支持 queryLocalFonts，静默降级至预设列表
	}

	return { fonts: [], fromSystem: false };
}

export function formatFontDisplay(family: string): string {
	if (!family) return "";
	const cnAlias = FONT_CN_ALIASES[family];
	return cnAlias ? `${cnAlias} (${family})` : family;
}

function buildFontOption(family: string): FontOption {
	const cnAlias = FONT_CN_ALIASES[family];
	const label = formatFontDisplay(family);
	const searchText = `${family} ${cnAlias ?? ""}`.toLowerCase();
	return { value: family, label, searchText };
}

export function mergeFontOptions(systemFonts: string[], isMono: boolean): FontOption[] {
	const curated = isMono ? CURATED_MONO_FONTS : CURATED_TEXT_FONTS;
	const seen = new Set<string>();
	const result: FontOption[] = [];

	for (const font of curated) {
		if (font && !seen.has(font)) {
			seen.add(font);
			result.push(buildFontOption(font));
		}
	}

	for (const font of systemFonts) {
		if (font && !seen.has(font)) {
			seen.add(font);
			result.push(buildFontOption(font));
		}
	}

	return result;
}
