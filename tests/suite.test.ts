import test from "node:test";
import assert from "node:assert/strict";
import {
	clampNumber,
	colorToHsl,
	colorWithAlpha,
	getContrastTextColor,
	hexToRgbaString,
	isValidCssColor,
	isValidCssLength,
	normalizeFontFamily,
	parseColorValue,
	sanitizeCssColor,
	sanitizeCssLength,
	sanitizeFontList,
	shiftColorLightness,
} from "../src/cssUtils";
import { formatFontDisplay, mergeFontOptions } from "../src/fontHelper";
import { DEFAULT_SEMANTIC_COLORS, DEFAULT_SETTINGS, FONT_CN_ALIASES, THEME_PRESETS } from "../src/presets";
import { mergeHeadings, mergeSemanticColors, mergeWithDefaults, parseSettingsImport } from "../src/settingsSchema";
import { applyStyles, compileStyles, removeStyles } from "../src/styleEngine";

test("CSS 颜色校验与 8 位 Hex / RGBA 解析", () => {
	assert.equal(isValidCssColor("#22D3EE"), true);
	assert.equal(isValidCssColor("#0af"), true);
	assert.equal(isValidCssColor("#22D3EE80"), true);
	assert.equal(isValidCssColor("rgba(34, 211, 238, 0.24)"), true);
	assert.equal(isValidCssColor("transparent"), true);
	assert.equal(isValidCssColor("", true), true);
	assert.equal(isValidCssColor("", false), false);

	// 非法范围与注入阻断
	assert.equal(isValidCssColor("rgba(999, 0, 0, 0.5)"), false);
	assert.equal(isValidCssColor("rgba(10, 20, 30, 1.5)"), false);
	assert.equal(isValidCssColor("red; } body { display: none"), false);
	assert.equal(isValidCssColor("</style><script>alert(1)</script>"), false);
	assert.equal(isValidCssColor("url(https://evil.test/x)"), false);

	const parsedHex8 = parseColorValue("#38BDF880");
	assert.equal(parsedHex8.hex, "#38BDF8");
	assert.equal(parsedHex8.isRgba, true);
	assert.ok(parsedHex8.alpha > 0.49 && parsedHex8.alpha < 0.51);

	assert.equal(hexToRgbaString("#38BDF8", 0.25), "rgba(56, 189, 248, 0.25)");
	assert.equal(colorWithAlpha("#2E80F2", 0.14, "#000000"), "rgba(46, 128, 242, 0.14)");
	assert.equal(sanitizeCssColor("javascript:alert(1)", "#22D3EE"), "#22D3EE");

	const hsl = colorToHsl("#22D3EE");
	assert.ok(hsl.h >= 185 && hsl.h <= 192);
	assert.ok(hsl.s > 80);
	assert.ok(shiftColorLightness("#22D3EE", 8, "#22D3EE").startsWith("hsl("));
	assert.equal(getContrastTextColor("#22D3EE"), "#041018");
	assert.equal(getContrastTextColor("#081730"), "#ffffff");
});

test("CSS 长度校验与数值边界保护", () => {
	assert.equal(isValidCssLength("1.7em"), true);
	assert.equal(isValidCssLength("16px"), true);
	assert.equal(isValidCssLength("1.25rem"), true);
	assert.equal(isValidCssLength("110%"), true);
	assert.equal(isValidCssLength("1.7em; color: red"), false);
	assert.equal(isValidCssLength("calc(10px)"), false);
	assert.equal(sanitizeCssLength("bad", "1.5em"), "1.5em");
	assert.equal(clampNumber(999, 10, 40, 16), 40);
	assert.equal(clampNumber(Number.NaN, 10, 40, 16), 16);
});

test("字体显示别名清洗与列表合并", () => {
	assert.equal(normalizeFontFamily("思源宋体 (Source Han Serif SC)", FONT_CN_ALIASES), "Source Han Serif SC");
	assert.equal(normalizeFontFamily("微软雅黑", FONT_CN_ALIASES), "Microsoft YaHei");
	assert.equal(normalizeFontFamily("HarmonyOS Sans SC", FONT_CN_ALIASES), "HarmonyOS Sans SC");
	assert.equal(normalizeFontFamily("BadFont; } body {}", FONT_CN_ALIASES), "");
	assert.equal(sanitizeFontList("思源宋体 (Source Han Serif SC)", FONT_CN_ALIASES), '"Source Han Serif SC"');
	assert.equal(formatFontDisplay("Source Han Serif SC"), "思源宋体 (Source Han Serif SC)");

	const textOpts = mergeFontOptions(["Custom UI Font", "Microsoft YaHei"], false);
	const yaheiMatches = textOpts.filter((o) => o.value === "Microsoft YaHei");
	assert.equal(yaheiMatches.length, 1);
	assert.ok(textOpts.some((o) => o.value === "Source Han Serif SC"));
	assert.ok(textOpts.some((o) => o.value === "Custom UI Font"));
});

test("Schema 合并与旧版畸形数据自动修复", () => {
	const migrated = mergeWithDefaults({
		typography: {
			textFontFamily: "思源宋体 (Source Han Serif SC)",
			editorFontSize: 999,
		} as typeof DEFAULT_SETTINGS.typography,
		darkPalette: {
			bgPrimary: "not-a-color; }",
		} as typeof DEFAULT_SETTINGS.darkPalette,
		customPresets: [
			{
				id: "p1",
				name: "历史预设",
				createdAt: "2026-01-01",
				typography: { textFontFamily: "微软雅黑 (Microsoft YaHei)" } as typeof DEFAULT_SETTINGS.typography,
			} as (typeof DEFAULT_SETTINGS.customPresets)[number],
		],
	});

	assert.equal(migrated.typography.textFontFamily, "Source Han Serif SC");
	assert.equal(migrated.typography.editorFontSize, 40);
	assert.equal(migrated.darkPalette.bgPrimary, DEFAULT_SETTINGS.darkPalette.bgPrimary);
	assert.equal(migrated.darkPalette.bgTopBar, DEFAULT_SETTINGS.darkPalette.bgTopBar);
	assert.equal(migrated.customPresets.length, 1);
	assert.equal(migrated.customPresets[0].typography.textFontFamily, "Microsoft YaHei");
	assert.equal(migrated.customPresets[0].headings.h2.color, DEFAULT_SETTINGS.headings.h2.color);

	const h = mergeHeadings({ h2: { size: "invalid!!", weight: 9999 } as typeof DEFAULT_SETTINGS.headings.h2 });
	assert.equal(h.h2.size, DEFAULT_SETTINGS.headings.h2.size);
	assert.equal(h.h2.weight, 900);
});

test("JSON 导入严格校验非对象输入并保留已有自定义模板", () => {
	assert.throws(() => parseSettingsImport("[]", []), /JSON 对象/);
	assert.throws(() => parseSettingsImport("null", []), /JSON 对象/);
	assert.throws(() => parseSettingsImport("123", []), /JSON 对象/);

	const existing = [
		{
			...DEFAULT_SETTINGS,
			id: "saved-1",
			name: "保留模板",
			createdAt: "2026-12-03",
		},
	];
	const imported = parseSettingsImport(JSON.stringify({ enabled: false }), existing);
	assert.equal(imported.enabled, false);
	assert.equal(imported.customPresets.length, 1);
	assert.equal(imported.customPresets[0].id, "saved-1");
});

test("样式编译覆盖全部预设且防注入", () => {
	for (const preset of THEME_PRESETS) {
		const settings = mergeWithDefaults({
			...DEFAULT_SETTINGS,
			activePresetId: preset.id,
			darkPalette: preset.darkPalette,
			lightPalette: preset.lightPalette,
			headings: preset.headings ? mergeHeadings(preset.headings) : DEFAULT_SETTINGS.headings,
			formats: { ...DEFAULT_SETTINGS.formats, ...preset.formats },
		});
		const css = compileStyles(settings);
		assert.ok(css.includes("--tc-bg-topbar:"));
		assert.ok(css.includes("--tc-bg-active-tab:"));
		assert.ok(css.includes("--tc-active-tint:"));
		assert.ok(!css.includes("undefined"));
		assert.ok(!css.includes("</style>"));
	}

	const hostile = mergeWithDefaults({
		typography: {
			...DEFAULT_SETTINGS.typography,
			textFontFamily: 'Arial; } </style><script>alert(1)</script> {',
		},
		headings: {
			...DEFAULT_SETTINGS.headings,
			h1: {
				...DEFAULT_SETTINGS.headings.h1,
				color: "red; background: url(http://evil)",
				size: "2em; } body { display:none",
			},
		},
	});
	const safeCss = compileStyles(hostile);
	assert.ok(!safeCss.includes("<script>"));
	assert.ok(!safeCss.includes("http://evil"));
	assert.ok(!safeCss.includes("display:none"));
});

test("样式编译覆盖全部高亮形状、Tag 形状、加粗斜体特效与标题跟随下划线", () => {
	const highlightShapes = ["classic", "pill", "underline", "glow-box"] as const;
	for (const shape of highlightShapes) {
		const css = compileStyles(
			mergeWithDefaults({
				formats: {
					...DEFAULT_SETTINGS.formats,
					highlightShape: shape,
					highlightTextColor: "#041018",
				},
			})
		);
		assert.ok(css.includes("color: #041018;"));
	}

	const tagShapes = ["pill", "rounded", "square", "outline"] as const;
	for (const tagShape of tagShapes) {
		const css = compileStyles(
			mergeWithDefaults({
				formats: {
					...DEFAULT_SETTINGS.formats,
					tagShape,
					boldPillEnabled: true,
					boldUnderlineEnabled: true,
					italicBgEnabled: true,
					italicNoSlant: true,
				},
			})
		);
		assert.ok(css.includes("font-style: normal;"));
		assert.ok(css.includes("border-bottom: 1.5px solid"));
		if (tagShape === "outline") {
			assert.ok(css.includes("background-color: transparent;"));
		}
	}

	const headingsCss = compileStyles(
		mergeWithDefaults({
			headings: {
				...DEFAULT_SETTINGS.headings,
				fontFamily: "Inter",
				matchUnderlineColor: true,
				h1: {
					...DEFAULT_SETTINGS.headings.h1,
					color: "#22D3EE",
					underline: true,
					smallCaps: true,
					transform: "capitalize",
				},
			},
		})
	);
	assert.ok(headingsCss.includes("border-bottom: 2px solid #22D3EE;"));
	assert.ok(headingsCss.includes("font-variant-caps: small-caps;"));
	assert.ok(headingsCss.includes("text-transform: capitalize;"));
	assert.ok(headingsCss.includes('--h2-font: "Inter", var(--font-text);'));
});

test("全量主题强调色变量与 Things 七色语义调色板编译与向后兼容", () => {
	const mergedOld = mergeWithDefaults({ activePresetId: "cyan-navy" });
	assert.deepEqual(mergedOld.semanticColors, DEFAULT_SEMANTIC_COLORS);

	const semantic = mergeSemanticColors({ blue: "#1D4ED8", red: "invalid;;" });
	assert.equal(semantic.blue, "#1D4ED8");
	assert.equal(semantic.red, DEFAULT_SEMANTIC_COLORS.red);

	const css = compileStyles(
		mergeWithDefaults({
			darkPalette: { ...DEFAULT_SETTINGS.darkPalette, accentColor: "#2E80F2" },
			semanticColors: { ...DEFAULT_SEMANTIC_COLORS, pink: "#EC4899" },
		})
	);
	assert.ok(css.includes("--accent-h:"));
	assert.ok(css.includes("--color-accent: #2E80F2;"));
	assert.ok(css.includes("--color-accent-1:"));
	assert.ok(css.includes("--color-accent-2:"));
	assert.ok(css.includes("--interactive-accent-hover:"));
	assert.ok(css.includes("--text-on-accent: #ffffff;"));
	assert.ok(css.includes("--link-color: #2E80F2;"));
	assert.ok(css.includes("--pink: #EC4899;"));
	assert.ok(css.includes("--color-pink: #EC4899;"));
});

test("Todo / Checkbox 样式编译与旧配置兼容", () => {
	const merged = mergeWithDefaults({
		formats: {
			...DEFAULT_SETTINGS.formats,
			todoCheckboxShape: "circle",
			todoCheckboxSize: 18,
			todoUncheckedBorderColor: "#38BDF8",
			todoCheckedBg: "#10B981",
			todoCheckmarkColor: "#FFFFFF",
			todoCompletedTextColor: "#64748B",
			todoCompletedOpacity: 0.5,
			todoStrikethrough: true,
		},
	});
	const css = compileStyles(merged);
	assert.ok(css.includes("--checkbox-radius: 50%;"));
	assert.ok(css.includes("--checkbox-size: 18px;"));
	assert.ok(css.includes("--checkbox-border-color: #38BDF8;"));
	assert.ok(css.includes("--checkbox-color: #10B981;"));
	assert.ok(css.includes("--checkbox-marker-color: #FFFFFF;"));
	assert.ok(css.includes("text-decoration: line-through;"));
	assert.ok(css.includes("opacity: 0.5;"));

	const noStrikeCss = compileStyles(
		mergeWithDefaults({
			formats: {
				...DEFAULT_SETTINGS.formats,
				todoCheckboxShape: "square",
				todoStrikethrough: false,
			},
		})
	);
	assert.ok(noStrikeCss.includes("--checkbox-radius: 2px;"));
	assert.ok(noStrikeCss.includes("text-decoration: none;"));
});

test("DOM 样式注入与彻底清理生命周期", () => {
	const classSet = new Set<string>();
	const headChildren: Array<{ id: string; textContent: string; remove: () => void }> = [];

	const mockDocument = {
		body: {
			classList: {
				add: (c: string) => classSet.add(c),
				remove: (c: string) => classSet.delete(c),
			},
		},
		head: {
			appendChild: (el: { id: string; textContent: string; remove: () => void }) => {
				headChildren.push(el);
			},
		},
		getElementById: (id: string) => headChildren.find((el) => el.id === id) ?? null,
		createElement: () => {
			const el = {
				id: "",
				textContent: "",
				remove: () => {
					const idx = headChildren.indexOf(el);
					if (idx >= 0) headChildren.splice(idx, 1);
				},
			};
			return el;
		},
	};

	const prevDoc = (globalThis as { document?: unknown }).document;
	(globalThis as { document?: unknown }).document = mockDocument;
	try {
		applyStyles(DEFAULT_SETTINGS);
		assert.equal(classSet.has("tc-enabled"), true);
		assert.equal(headChildren.length, 1);
		assert.ok(headChildren[0].textContent.includes("body.tc-enabled"));

		applyStyles({ ...DEFAULT_SETTINGS, enabled: false });
		assert.equal(classSet.has("tc-enabled"), false);
		assert.equal(headChildren.length, 0);

		applyStyles(DEFAULT_SETTINGS);
		assert.equal(headChildren.length, 1);
		removeStyles();
		assert.equal(classSet.has("tc-enabled"), false);
		assert.equal(headChildren.length, 0);
	} finally {
		if (prevDoc === undefined) {
			delete (globalThis as { document?: unknown }).document;
		} else {
			(globalThis as { document?: unknown }).document = prevDoc;
		}
	}
});
