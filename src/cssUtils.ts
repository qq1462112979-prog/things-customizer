export interface ParsedColor {
	hex: string;
	alpha: number;
	isRgba: boolean;
}

export interface HslColor {
	h: number;
	s: number;
	l: number;
}

const UNSAFE_CSS_PATTERN = /[;{}<>]|url\s*\(|expression\s*\(|@import/i;
const HEX3_RE = /^#([0-9a-fA-F]{3})$/;
const HEX6_RE = /^#([0-9a-fA-F]{6})$/;
const HEX8_RE = /^#([0-9a-fA-F]{8})$/;
const RGBA_RE = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(\d+(?:\.\d+)?|\.\d+))?\s*\)$/i;
const CSS_LENGTH_RE = /^\d+(?:\.\d+)?(?:px|em|rem|%)$/i;
const FONT_DISPLAY_SUFFIX_RE = /^(.+?)\s*\(([^()]+)\)$/;

export function isValidCssColor(raw: string, allowEmpty = false): boolean {
	if (typeof raw !== "string") return false;
	const trimmed = raw.trim();
	if (!trimmed) return allowEmpty;
	if (UNSAFE_CSS_PATTERN.test(trimmed)) return false;
	if (trimmed.toLowerCase() === "transparent") return true;
	if (HEX3_RE.test(trimmed) || HEX6_RE.test(trimmed) || HEX8_RE.test(trimmed)) return true;

	const rgba = RGBA_RE.exec(trimmed);
	if (!rgba) return false;
	const r = Number(rgba[1]);
	const g = Number(rgba[2]);
	const b = Number(rgba[3]);
	if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) return false;
	if (rgba[4] !== undefined) {
		const a = Number(rgba[4]);
		if (Number.isNaN(a) || a < 0 || a > 1) return false;
	}
	return true;
}

export function sanitizeCssColor(raw: unknown, fallback: string, allowEmpty = false): string {
	if (typeof raw !== "string") return allowEmpty ? "" : fallback;
	const trimmed = raw.trim();
	if (!trimmed) return allowEmpty ? "" : fallback;
	return isValidCssColor(trimmed, allowEmpty) ? trimmed : fallback;
}

export function parseColorValue(raw: string): ParsedColor {
	const trimmed = raw.trim();
	const hex6 = HEX6_RE.exec(trimmed);
	if (hex6) {
		return { hex: `#${hex6[1].toUpperCase()}`, alpha: 1, isRgba: false };
	}

	const hex8 = HEX8_RE.exec(trimmed);
	if (hex8) {
		const raw8 = hex8[1];
		const rgbHex = `#${raw8.slice(0, 6).toUpperCase()}`;
		const alpha = Math.round((parseInt(raw8.slice(6, 8), 16) / 255) * 100) / 100;
		return { hex: rgbHex, alpha, isRgba: alpha < 1 };
	}

	const hex3 = HEX3_RE.exec(trimmed);
	if (hex3) {
		const [r, g, b] = hex3[1].split("");
		return { hex: `#${r}${r}${g}${g}${b}${b}`.toUpperCase(), alpha: 1, isRgba: false };
	}

	const rgba = RGBA_RE.exec(trimmed);
	if (rgba) {
		const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
		const hex = `#${toHex(Number(rgba[1]))}${toHex(Number(rgba[2]))}${toHex(Number(rgba[3]))}`.toUpperCase();
		const alpha = rgba[4] !== undefined ? Math.max(0, Math.min(1, Number(rgba[4]))) : 1;
		return { hex, alpha, isRgba: rgba[4] !== undefined && alpha < 1 };
	}

	return { hex: "#000000", alpha: 1, isRgba: false };
}

export function hexToRgbaString(hex: string, alpha: number): string {
	const clean = hex.replace("#", "");
	if (clean.length !== 6) return hex;
	const clampedAlpha = Math.max(0, Math.min(1, Math.round(alpha * 100) / 100));
	const r = parseInt(clean.slice(0, 2), 16);
	const g = parseInt(clean.slice(2, 4), 16);
	const b = parseInt(clean.slice(4, 6), 16);
	return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}

export function colorWithAlpha(rawColor: string, alpha: number, fallback: string): string {
	if (!isValidCssColor(rawColor, false) || rawColor.trim().toLowerCase() === "transparent") {
		return fallback;
	}
	const parsed = parseColorValue(rawColor);
	return hexToRgbaString(parsed.hex, alpha);
}

function rgbToHslChannels(r255: number, g255: number, b255: number): HslColor {
	const r = r255 / 255;
	const g = g255 / 255;
	const b = b255 / 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;

	if (max === min) {
		return { h: 0, s: 0, l: Math.round(l * 100) };
	}

	const d = max - min;
	const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
	let h = 0;
	if (max === r) {
		h = (g - b) / d + (g < b ? 6 : 0);
	} else if (max === g) {
		h = (b - r) / d + 2;
	} else {
		h = (r - g) / d + 4;
	}
	h /= 6;
	return {
		h: Math.round(h * 360),
		s: Math.round(s * 100),
		l: Math.round(l * 100),
	};
}

export function colorToHsl(rawColor: string, fallback: HslColor = { h: 188, s: 86, l: 53 }): HslColor {
	if (!isValidCssColor(rawColor, false) || rawColor.trim().toLowerCase() === "transparent") {
		return fallback;
	}
	const { hex } = parseColorValue(rawColor);
	const clean = hex.replace("#", "");
	const r = parseInt(clean.slice(0, 2), 16);
	const g = parseInt(clean.slice(2, 4), 16);
	const b = parseInt(clean.slice(4, 6), 16);
	return rgbToHslChannels(r, g, b);
}

export function shiftColorLightness(rawColor: string, deltaL: number, fallback: string): string {
	if (!isValidCssColor(rawColor, false) || rawColor.trim().toLowerCase() === "transparent") {
		return fallback;
	}
	const hsl = colorToHsl(rawColor);
	const nextL = Math.max(5, Math.min(95, hsl.l + deltaL));
	return `hsl(${hsl.h}, ${hsl.s}%, ${nextL}%)`;
}

export function getContrastTextColor(rawColor: string): string {
	if (!isValidCssColor(rawColor, false) || rawColor.trim().toLowerCase() === "transparent") {
		return "#ffffff";
	}
	const { hex } = parseColorValue(rawColor);
	const clean = hex.replace("#", "");
	const r = parseInt(clean.slice(0, 2), 16);
	const g = parseInt(clean.slice(2, 4), 16);
	const b = parseInt(clean.slice(4, 6), 16);
	const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
	return luminance > 0.62 ? "#041018" : "#ffffff";
}

export function isValidCssLength(raw: string): boolean {
	if (typeof raw !== "string") return false;
	return CSS_LENGTH_RE.test(raw.trim());
}

export function sanitizeCssLength(raw: unknown, fallback: string): string {
	if (typeof raw !== "string") return fallback;
	const trimmed = raw.trim();
	return isValidCssLength(trimmed) ? trimmed : fallback;
}

export function clampNumber(raw: unknown, min: number, max: number, fallback: number): number {
	if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
	return Math.max(min, Math.min(max, raw));
}

/**
 * 将误存为「中文别名 (Font Family)」的显示文本还原为真实字体名，并剔除危险 CSS 字符。
 */
export function normalizeFontFamily(raw: unknown, cnAliases: Record<string, string> = {}): string {
	if (typeof raw !== "string") return "";
	let cleaned = raw.trim();
	if (!cleaned || UNSAFE_CSS_PATTERN.test(cleaned) || cleaned.includes("\\")) {
		return "";
	}

	const displayMatch = FONT_DISPLAY_SUFFIX_RE.exec(cleaned);
	if (displayMatch) {
		const prefix = displayMatch[1].trim();
		const candidateFamily = displayMatch[2].trim();
		if (cnAliases[candidateFamily] === prefix) {
			cleaned = candidateFamily;
		}
	} else {
		for (const [family, alias] of Object.entries(cnAliases)) {
			if (alias === cleaned) {
				cleaned = family;
				break;
			}
		}
	}

	return cleaned;
}

export function sanitizeFontList(fontName: string, cnAliases: Record<string, string> = {}): string {
	const normalized = normalizeFontFamily(fontName, cnAliases);
	if (!normalized) return "";
	if (normalized.includes(",") || normalized.startsWith('"') || normalized.startsWith("'")) {
		return normalized;
	}
	return `"${normalized}"`;
}
