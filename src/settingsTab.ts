import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { isValidCssLength } from "./cssUtils";
import { detectLocalFonts, mergeFontOptions } from "./fontHelper";
import type ThingsCustomizerPlugin from "./main";
import {
	ACCENT_SWATCHES,
	DEFAULT_HEADINGS,
	DEFAULT_SEMANTIC_COLORS,
	DEFAULT_SETTINGS,
	THEME_PRESETS,
} from "./presets";
import { mergeSemanticColors, parseSettingsImport } from "./settingsSchema";
import { applyStyles } from "./styleEngine";
import {
	CheckboxShape,
	CustomPreset,
	HeadingsSettings,
	HighlightShape,
	SemanticColorsSettings,
	TagShape,
	TextTransformMode,
	ThingsCustomizerSettings,
	ZonePalette,
} from "./types";
import { renderFontCombobox, renderUniversalColorSetting } from "./uiComponents";

type TabId = "general" | "typography" | "headings" | "zones" | "formats";
type PaletteMode = "dark" | "light";
type HeadingKey = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

export class ThingsCustomizerSettingTab extends PluginSettingTab {
	plugin: ThingsCustomizerPlugin;
	private activeTab: TabId = "general";
	private activePaletteMode: PaletteMode = "dark";
	private activeHeadingKey: HeadingKey = "h1";
	private systemFonts: string[] = [];
	private hasScannedSystemFonts = false;

	constructor(app: App, plugin: ThingsCustomizerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	hide(): void {
		// 关闭设置页时清理未点保存的颜色预览
		applyStyles(this.plugin.settings);
	}

	display(): void {
		applyStyles(this.plugin.settings);
		const { containerEl } = this;
		containerEl.empty();
		containerEl.addClass("tc-settings-container");

		const headerEl = containerEl.createDiv({ cls: "tc-page-header" });
		headerEl.createEl("h2", { text: "Things Customizer" });

		this.renderThemeStatusBanner(containerEl);

		const navEl = containerEl.createDiv({ cls: "tc-tabs-nav" });
		const tabs: Array<{ id: TabId; label: string }> = [
			{ id: "general", label: "总控与模板" },
			{ id: "typography", label: "字体与排版" },
			{ id: "headings", label: "标题样式" },
			{ id: "zones", label: "区块与配色" },
			{ id: "formats", label: "特殊格式、Todo 与 Tag" },
		];

		for (const tab of tabs) {
			const btn = navEl.createEl("button", {
				text: tab.label,
				cls: `tc-tab-btn ${this.activeTab === tab.id ? "is-active" : ""}`,
			});
			btn.addEventListener("click", () => {
				this.activeTab = tab.id;
				this.display();
			});
		}

		const contentEl = containerEl.createDiv({ cls: "tc-tab-content" });
		if (this.activeTab === "general") {
			this.renderGeneralTab(contentEl);
		} else if (this.activeTab === "typography") {
			this.renderTypographyTab(contentEl);
		} else if (this.activeTab === "headings") {
			this.renderHeadingsTab(contentEl);
		} else if (this.activeTab === "zones") {
			this.renderZonesTab(contentEl);
		} else {
			this.renderFormatsTab(contentEl);
		}
	}

	private cloneSettings(): ThingsCustomizerSettings {
		return {
			...this.plugin.settings,
			darkPalette: { ...this.plugin.settings.darkPalette },
			lightPalette: { ...this.plugin.settings.lightPalette },
			typography: { ...this.plugin.settings.typography },
			headings: this.plugin.mergeHeadings(this.plugin.settings.headings),
			formats: { ...this.plugin.settings.formats },
			semanticColors: { ...this.plugin.settings.semanticColors },
			customPresets: this.plugin.settings.customPresets,
		};
	}

	private getAppearanceThemeConfig(): "obsidian" | "moonstone" | "system" {
		const vaultAny = this.app.vault as unknown as {
			getConfig?: (key: string) => unknown;
		};
		const val = vaultAny.getConfig?.("theme");
		if (val === "moonstone" || val === "system" || val === "obsidian") {
			return val;
		}
		return document.body.classList.contains("theme-dark") ? "obsidian" : "moonstone";
	}

	private isObsidianDarkActive(): boolean {
		return document.body.classList.contains("theme-dark");
	}

	private async switchAppearanceScheme(mode: "obsidian" | "moonstone" | "system"): Promise<void> {
		const appAny = this.app as unknown as {
			changeTheme?: (theme: string) => void;
			commands?: { executeCommandById?: (id: string) => boolean };
		};
		const cmdMap: Record<"obsidian" | "moonstone" | "system", string> = {
			obsidian: "theme:use-dark",
			moonstone: "theme:use-light",
			system: "theme:use-system",
		};

		if (typeof appAny.changeTheme === "function") {
			appAny.changeTheme(mode);
		} else if (typeof appAny.commands?.executeCommandById === "function") {
			appAny.commands.executeCommandById(cmdMap[mode]);
		} else {
			document.body.classList.toggle("theme-dark", mode === "obsidian");
			document.body.classList.toggle("theme-light", mode === "moonstone");
		}

		if (mode === "obsidian") this.activePaletteMode = "dark";
		if (mode === "moonstone") this.activePaletteMode = "light";
		applyStyles(this.plugin.settings);
		window.setTimeout(() => this.display(), 40);
	}

	private renderAccentSwatchesSetting(containerEl: HTMLElement, mode: PaletteMode): void {
		const paletteKey = mode === "dark" ? "darkPalette" : "lightPalette";
		const currentAccent = this.plugin.settings[paletteKey].accentColor.toLowerCase();
		const setting = new Setting(containerEl)
			.setName(`常用主题强调色板（${mode === "dark" ? "深色" : "浅色"}）`)
			.setDesc("一键切换并保存，右侧同步下方取色器");

		const wrap = setting.controlEl.createDiv({ cls: "tc-swatch-row" });
		for (const swatch of ACCENT_SWATCHES) {
			const color = mode === "dark" ? swatch.dark : swatch.light;
			const btn = wrap.createEl("button", {
				type: "button",
				cls: `tc-swatch-btn ${currentAccent === color.toLowerCase() ? "is-active" : ""}`,
				attr: { title: `${swatch.name} (${color})`, "aria-label": `${swatch.name} ${color}` },
			});
			btn.style.backgroundColor = color;
			btn.addEventListener("click", async () => {
				this.plugin.settings[paletteKey].accentColor = color;
				await this.plugin.saveAndApply();
				new Notice(`已应用主题色：${swatch.name}`);
				this.display();
			});
		}
	}

	private bindColorSetting(
		containerEl: HTMLElement,
		name: string,
		desc: string,
		currentValue: string,
		placeholder: string,
		allowEmpty: boolean,
		applyToTarget: (settings: ThingsCustomizerSettings, val: string) => void
	): void {
		renderUniversalColorSetting(containerEl, name, desc, currentValue, placeholder, allowEmpty, {
			onPreview: (val) => {
				const draft = this.cloneSettings();
				applyToTarget(draft, val);
				applyStyles(draft);
			},
			onCommit: async (val) => {
				applyToTarget(this.plugin.settings, val);
				await this.plugin.saveAndApply();
			},
			onDiscard: () => {
				applyStyles(this.plugin.settings);
			},
		});
	}

	private createSectionCard(containerEl: HTMLElement, title: string, desc?: string): HTMLElement {
		const card = containerEl.createDiv({ cls: "tc-section-card" });
		const head = card.createDiv({ cls: "tc-section-header" });
		head.createDiv({ cls: "tc-section-title", text: title });
		if (desc) {
			head.createDiv({ cls: "tc-section-desc", text: desc });
		}
		return card.createDiv({ cls: "tc-section-body" });
	}

	private renderThemeStatusBanner(containerEl: HTMLElement): void {
		const appAny = this.app as unknown as {
			customCss?: { theme?: string };
		};
		const currentTheme = appAny.customCss?.theme || "默认主题";
		const isThings = currentTheme.toLowerCase().includes("things");

		const banner = containerEl.createDiv({
			cls: `tc-banner ${isThings ? "is-ok" : "is-warn"}`,
		});
		banner.setText(
			isThings
				? `当前主题：${currentTheme}`
				: `当前主题为「${currentTheme}」，建议切换为 Things 主题`
		);
	}

	private renderGeneralTab(containerEl: HTMLElement): void {
		const mainBody = this.createSectionCard(containerEl, "全局控制");

		new Setting(mainBody)
			.setName("启用 Things Customizer 样式接管")
			.setDesc("关闭后立即恢复 Obsidian 原生与 Things 默认样式")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.enabled).onChange(async (value) => {
					this.plugin.settings.enabled = value;
					await this.plugin.saveAndApply();
				})
			);

		const currentScheme = this.getAppearanceThemeConfig();
		const activeMode: PaletteMode = this.isObsidianDarkActive() ? "dark" : "light";
		const activePaletteKey = activeMode === "dark" ? "darkPalette" : "lightPalette";

		const schemeSetting = new Setting(mainBody)
			.setName("外观基础配色模式")
			.setDesc("同步切换 Obsidian 当前深色 / 浅色外观方案");
		const schemeWrap = schemeSetting.controlEl.createDiv({ cls: "tc-scheme-group" });
		const schemes: Array<{ id: "obsidian" | "moonstone" | "system"; label: string }> = [
			{ id: "obsidian", label: "深色" },
			{ id: "moonstone", label: "浅色" },
			{ id: "system", label: "跟随系统" },
		];
		for (const item of schemes) {
			const btn = schemeWrap.createEl("button", {
				type: "button",
				text: item.label,
				cls: `tc-subtab-btn ${currentScheme === item.id ? "is-active" : ""}`,
			});
			btn.addEventListener("click", async () => {
				await this.switchAppearanceScheme(item.id);
			});
		}

		this.renderAccentSwatchesSetting(mainBody, activeMode);
		this.bindColorSetting(
			mainBody,
			`主题强调色（当前：${activeMode === "dark" ? "深色" : "浅色"}模式）`,
			"接管链接、按钮、开关与高亮选中边框（拖动预览，点保存生效）",
			this.plugin.settings[activePaletteKey].accentColor,
			"#22D3EE",
			false,
			(s, val) => {
				s[activePaletteKey].accentColor = val;
			}
		);

		const presetBody = this.createSectionCard(containerEl, "预设模板");

		let newPresetName = "";
		new Setting(presetBody)
			.setName("保存当前配置为新模板")
			.addText((text) =>
				text.setPlaceholder("输入模板名称").onChange((val) => {
					newPresetName = val.trim();
				})
			)
			.addButton((btn) =>
				btn
					.setButtonText("保存为新预设")
					.setCta()
					.onClick(async () => {
						const name = newPresetName || `自定义模板 ${this.plugin.settings.customPresets.length + 1}`;
						const id = `custom-${Date.now()}`;
						const newPreset: CustomPreset = {
							id,
							name,
							createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
							darkPalette: { ...this.plugin.settings.darkPalette },
							lightPalette: { ...this.plugin.settings.lightPalette },
							typography: { ...this.plugin.settings.typography },
							headings: this.plugin.mergeHeadings(this.plugin.settings.headings),
							formats: { ...this.plugin.settings.formats },
							semanticColors: { ...this.plugin.settings.semanticColors },
						};
						this.plugin.settings.customPresets.push(newPreset);
						this.plugin.settings.activePresetId = id;
						await this.plugin.saveAndApply();
						new Notice(`已保存模板：${name}`);
						this.display();
					})
			);

		for (const sysPreset of THEME_PRESETS) {
			const isCurrent = this.plugin.settings.activePresetId === sysPreset.id;
			new Setting(presetBody)
				.setName(isCurrent ? `${sysPreset.name}（系统预设 · 当前）` : `${sysPreset.name}（系统预设）`)
				.setDesc(sysPreset.description)
				.addButton((btn) =>
					btn.setButtonText("应用").onClick(async () => {
						this.plugin.settings.activePresetId = sysPreset.id;
						this.plugin.settings.darkPalette = { ...sysPreset.darkPalette };
						this.plugin.settings.lightPalette = { ...sysPreset.lightPalette };
						if (sysPreset.headings) {
							this.plugin.settings.headings = this.plugin.mergeHeadings(
								sysPreset.headings as HeadingsSettings
							);
						}
						this.plugin.settings.formats = {
							...this.plugin.settings.formats,
							...sysPreset.formats,
						};
						this.plugin.settings.semanticColors = mergeSemanticColors(sysPreset.semanticColors);
						await this.plugin.saveAndApply();
						new Notice(`已应用系统预设：${sysPreset.name}`);
						this.display();
					})
				);
		}

		for (const preset of this.plugin.settings.customPresets) {
			const isCurrent = this.plugin.settings.activePresetId === preset.id;
			new Setting(presetBody)
				.setName(isCurrent ? `${preset.name}（自定义 · 当前）` : `${preset.name}（自定义）`)
				.setDesc(`保存时间：${preset.createdAt}`)
				.addButton((btn) =>
					btn.setButtonText("应用").onClick(async () => {
						this.plugin.settings.activePresetId = preset.id;
						this.plugin.settings.darkPalette = { ...DEFAULT_SETTINGS.darkPalette, ...preset.darkPalette };
						this.plugin.settings.lightPalette = { ...DEFAULT_SETTINGS.lightPalette, ...preset.lightPalette };
						this.plugin.settings.typography = { ...DEFAULT_SETTINGS.typography, ...preset.typography };
						this.plugin.settings.headings = this.plugin.mergeHeadings(preset.headings);
						this.plugin.settings.formats = { ...DEFAULT_SETTINGS.formats, ...preset.formats };
						this.plugin.settings.semanticColors = mergeSemanticColors(preset.semanticColors);
						await this.plugin.saveAndApply();
						new Notice(`已应用模板：${preset.name}`);
						this.display();
					})
				)
				.addButton((btn) =>
					btn.setButtonText("覆盖更新").onClick(async () => {
						preset.createdAt = new Date().toLocaleString("zh-CN", { hour12: false });
						preset.darkPalette = { ...this.plugin.settings.darkPalette };
						preset.lightPalette = { ...this.plugin.settings.lightPalette };
						preset.typography = { ...this.plugin.settings.typography };
						preset.headings = this.plugin.mergeHeadings(this.plugin.settings.headings);
						preset.formats = { ...this.plugin.settings.formats };
						preset.semanticColors = { ...this.plugin.settings.semanticColors };
						this.plugin.settings.activePresetId = preset.id;
						await this.plugin.saveAndApply();
						new Notice(`已更新模板：${preset.name}`);
						this.display();
					})
				)
				.addButton((btn) =>
					btn
						.setButtonText("删除")
						.setWarning()
						.onClick(async () => {
							this.plugin.settings.customPresets = this.plugin.settings.customPresets.filter(
								(p) => p.id !== preset.id
							);
							if (this.plugin.settings.activePresetId === preset.id) {
								this.plugin.settings.activePresetId = "cyan-navy";
							}
							await this.plugin.saveAndApply();
							new Notice(`已删除模板：${preset.name}`);
							this.display();
						})
				);
		}

		const backupBody = this.createSectionCard(containerEl, "配置备份与重置");

		new Setting(backupBody)
			.setName("导出配置（JSON）")
			.addButton((btn) =>
				btn.setButtonText("复制 JSON").onClick(async () => {
					await navigator.clipboard.writeText(JSON.stringify(this.plugin.settings, null, 2));
					new Notice("配置 JSON 已复制到剪贴板");
				})
			);

		new Setting(backupBody)
			.setName("导入配置（JSON）")
			.addButton((btn) =>
				btn.setButtonText("从剪贴板导入").onClick(async () => {
					try {
						const raw = await navigator.clipboard.readText();
						this.plugin.settings = parseSettingsImport(raw, this.plugin.settings.customPresets);
						await this.plugin.saveAndApply();
						new Notice("配置导入成功");
						this.display();
					} catch {
						new Notice("导入失败：剪贴板内容不是有效的 JSON 配置对象");
					}
				})
			);

		new Setting(backupBody)
			.setName("恢复默认设置")
			.addButton((btn) =>
				btn
					.setButtonText("重置为默认")
					.setWarning()
					.onClick(async () => {
						const savedPresets = this.plugin.settings.customPresets;
						this.plugin.settings = this.plugin.mergeWithDefaults(DEFAULT_SETTINGS);
						this.plugin.settings.customPresets = savedPresets;
						await this.plugin.saveAndApply();
						new Notice("已恢复默认设置");
						this.display();
					})
			);
	}

	private renderTypographyTab(containerEl: HTMLElement): void {
		const fontBody = this.createSectionCard(containerEl, "字体选择");

		new Setting(fontBody)
			.setName("系统字体库")
			.setDesc(this.hasScannedSystemFonts ? `已读取 ${this.systemFonts.length} 个本机字体` : "读取本机已安装字体")
			.addButton((btn) =>
				btn.setButtonText(this.hasScannedSystemFonts ? "重新扫描" : "扫描本机字体").onClick(async () => {
					const res = await detectLocalFonts(true);
					this.systemFonts = res.fonts;
					this.hasScannedSystemFonts = true;
					if (res.fromSystem) {
						new Notice(`成功读取 ${res.fonts.length} 个本机字体`);
					} else {
						new Notice("无法读取系统字体，已加载内置字体库");
					}
					this.display();
				})
			);

		const textOptions = mergeFontOptions(this.systemFonts, false);
		const monoOptions = mergeFontOptions(this.systemFonts, true);

		renderFontCombobox(
			fontBody,
			"正文字体",
			"编辑区与阅读视图",
			this.plugin.settings.typography.textFontFamily,
			textOptions,
			async (val) => {
				this.plugin.settings.typography.textFontFamily = val;
				await this.plugin.saveAndApply();
			}
		);

		renderFontCombobox(
			fontBody,
			"界面与侧栏字体",
			"侧栏、标签栏与设置页",
			this.plugin.settings.typography.uiFontFamily,
			textOptions,
			async (val) => {
				this.plugin.settings.typography.uiFontFamily = val;
				await this.plugin.saveAndApply();
			}
		);

		renderFontCombobox(
			fontBody,
			"等宽代码字体",
			"代码块与行内代码",
			this.plugin.settings.typography.monoFontFamily,
			monoOptions,
			async (val) => {
				this.plugin.settings.typography.monoFontFamily = val;
				await this.plugin.saveAndApply();
			}
		);

		const sizeBody = this.createSectionCard(containerEl, "字号与行距");

		this.renderSliderSetting(
			sizeBody,
			"正文字号（px）",
			"",
			12,
			26,
			1,
			this.plugin.settings.typography.editorFontSize,
			async (val) => {
				this.plugin.settings.typography.editorFontSize = val;
				await this.plugin.saveAndApply();
			}
		);

		this.renderSliderSetting(
			sizeBody,
			"左右侧栏字体大小（px）",
			"",
			10,
			20,
			1,
			this.plugin.settings.typography.sidebarFontSize,
			async (val) => {
				this.plugin.settings.typography.sidebarFontSize = val;
				await this.plugin.saveAndApply();
			}
		);

		this.renderSliderSetting(
			sizeBody,
			"底部状态栏字体大小（px）",
			"",
			10,
			18,
			1,
			this.plugin.settings.typography.statusBarFontSize,
			async (val) => {
				this.plugin.settings.typography.statusBarFontSize = val;
				await this.plugin.saveAndApply();
			}
		);

		this.renderSliderSetting(
			sizeBody,
			"设置页（Settings）字体大小（px）",
			"",
			11,
			20,
			1,
			this.plugin.settings.typography.settingsFontSize,
			async (val) => {
				this.plugin.settings.typography.settingsFontSize = val;
				await this.plugin.saveAndApply();
			}
		);

		this.renderSliderSetting(
			sizeBody,
			"正文行高",
			"",
			1.2,
			2.2,
			0.05,
			this.plugin.settings.typography.lineHeight,
			async (val) => {
				this.plugin.settings.typography.lineHeight = val;
				await this.plugin.saveAndApply();
			}
		);

		this.renderSliderSetting(
			sizeBody,
			"段落间距（em）",
			"",
			0.4,
			2.0,
			0.1,
			this.plugin.settings.typography.paragraphSpacing,
			async (val) => {
				this.plugin.settings.typography.paragraphSpacing = val;
				await this.plugin.saveAndApply();
			}
		);
	}

	private renderHeadingsTab(containerEl: HTMLElement): void {
		const { headings } = this.plugin.settings;
		const textOptions = mergeFontOptions(this.systemFonts, false);

		const globalBody = this.createSectionCard(containerEl, "全局标题规则");
		renderFontCombobox(
			globalBody,
			"全局标题字体",
			"留空则跟随正文字体",
			headings.fontFamily,
			textOptions,
			async (val) => {
				headings.fontFamily = val;
				await this.plugin.saveAndApply();
			}
		);
		new Setting(globalBody)
			.setName("下划线颜色跟随标题自身颜色")
			.setDesc("开启后，带下划线的标题边框将使用该级别标题的文字颜色")
			.addToggle((t) =>
				t.setValue(headings.matchUnderlineColor).onChange(async (v) => {
					headings.matchUnderlineColor = v;
					await this.plugin.saveAndApply();
				})
			);

		const levelBar = containerEl.createDiv({ cls: "tc-subtabs-nav" });
		const levels: HeadingKey[] = ["h1", "h2", "h3", "h4", "h5", "h6"];
		for (const key of levels) {
			const btn = levelBar.createEl("button", {
				text: key.toUpperCase(),
				cls: `tc-subtab-btn ${this.activeHeadingKey === key ? "is-active" : ""}`,
			});
			btn.addEventListener("click", () => {
				this.activeHeadingKey = key;
				this.display();
			});
		}

		const activeKey = this.activeHeadingKey;
		const style = headings[activeKey];
		const label = activeKey.toUpperCase();
		const levelBody = this.createSectionCard(containerEl, `${label} 标题样式`);

		renderFontCombobox(
			levelBody,
			`${label} 字体`,
			"留空则跟随全局标题字体",
			style.fontFamily,
			textOptions,
			async (val) => {
				style.fontFamily = val;
				await this.plugin.saveAndApply();
			}
		);

		new Setting(levelBody)
			.setName(`${label} 字体大小`)
			.setDesc("支持 em / rem / px / %")
			.addText((text) => {
				text.inputEl.addClass("tc-heading-size-input");
				text.setValue(style.size).onChange(async (val) => {
					const trimmed = val.trim();
					const valid = isValidCssLength(trimmed);
					text.inputEl.toggleClass("is-invalid", !valid);
					if (valid) {
						style.size = trimmed;
						await this.plugin.saveAndApply();
					}
				});
			});

		this.renderSliderSetting(levelBody, `${label} 字重`, "", 300, 900, 100, style.weight, async (v) => {
			style.weight = v;
			await this.plugin.saveAndApply();
		});

		this.bindColorSetting(
			levelBody,
			`${label} 颜色`,
			"留空则继承正文默认颜色",
			style.color,
			"留空继承默认",
			true,
			(s, v) => {
				s.headings[activeKey].color = v;
			}
		);

		new Setting(levelBody)
			.setName(`${label} 底部下划线`)
			.addToggle((t) =>
				t.setValue(style.underline).onChange(async (v) => {
					style.underline = v;
					await this.plugin.saveAndApply();
				})
			);

		new Setting(levelBody)
			.setName(`${label} 小型大写字母（Small Caps）`)
			.addToggle((t) =>
				t.setValue(style.smallCaps).onChange(async (v) => {
					style.smallCaps = v;
					await this.plugin.saveAndApply();
				})
			);

		new Setting(levelBody)
			.setName(`${label} 大小写转换`)
			.addDropdown((d) => {
				d.addOption("none", "无转换");
				d.addOption("uppercase", "全部大写");
				d.addOption("capitalize", "首字母大写");
				d.setValue(style.transform);
				d.onChange(async (v) => {
					style.transform = v as TextTransformMode;
					await this.plugin.saveAndApply();
				});
			});

		new Setting(levelBody)
			.setName(`重置 ${label} 为默认值`)
			.addButton((btn) =>
				btn.setButtonText("重置当前级别").onClick(async () => {
					headings[activeKey] = { ...DEFAULT_HEADINGS[activeKey] };
					await this.plugin.saveAndApply();
					this.display();
				})
			);
	}

	private renderZonesTab(containerEl: HTMLElement): void {
		const modeBar = containerEl.createDiv({ cls: "tc-subtabs-nav" });
		const darkBtn = modeBar.createEl("button", {
			text: "深色模式（Dark）",
			cls: `tc-subtab-btn ${this.activePaletteMode === "dark" ? "is-active" : ""}`,
		});
		const lightBtn = modeBar.createEl("button", {
			text: "浅色模式（Light）",
			cls: `tc-subtab-btn ${this.activePaletteMode === "light" ? "is-active" : ""}`,
		});

		darkBtn.addEventListener("click", () => {
			this.activePaletteMode = "dark";
			this.display();
		});
		lightBtn.addEventListener("click", () => {
			this.activePaletteMode = "light";
			this.display();
		});

		const isDark = this.activePaletteMode === "dark";
		const paletteKey = isDark ? "darkPalette" : "lightPalette";
		const palette = this.plugin.settings[paletteKey];

		const accentBody = this.createSectionCard(
			containerEl,
			isDark ? "深色模式 — 主题强调色" : "浅色模式 — 主题强调色"
		);
		this.renderAccentSwatchesSetting(accentBody, this.activePaletteMode);
		this.bindColorSetting(
			accentBody,
			"主题强调色（Accent Color）",
			"全面接管链接、按钮、开关、选区背景与当前文件高亮",
			palette.accentColor,
			isDark ? "#22D3EE" : "#0284C7",
			false,
			(s, val) => {
				s[paletteKey].accentColor = val;
			}
		);

		const bgBody = this.createSectionCard(containerEl, isDark ? "深色模式 — 区块背景" : "浅色模式 — 区块背景");

		const bgFields: Array<{ key: keyof ZonePalette; name: string }> = [
			{ key: "bgPrimary", name: "主工作区 / 编辑区背景色" },
			{ key: "bgTopBar", name: "顶栏（标题栏与标签栏）背景色" },
			{ key: "bgActiveTab", name: "激活标签页背景色" },
			{ key: "bgLeftSidebar", name: "左侧边栏背景色" },
			{ key: "bgRightSidebar", name: "右侧边栏背景色" },
			{ key: "bgRibbon", name: "功能区（Ribbon）背景色" },
			{ key: "bgStatusBar", name: "底部状态栏背景色" },
		];

		for (const field of bgFields) {
			this.bindColorSetting(bgBody, field.name, "", palette[field.key], "#000000", false, (s, val) => {
				s[paletteKey][field.key] = val;
			});
		}

		const contrastBody = this.createSectionCard(containerEl, isDark ? "深色模式 — 边界与文字" : "浅色模式 — 边界与文字");

		const textFields: Array<{ key: keyof ZonePalette; name: string }> = [
			{ key: "borderColor", name: "区块分割线颜色" },
			{ key: "textNormal", name: "正文主文字颜色" },
			{ key: "textMuted", name: "次要文字颜色" },
		];

		for (const field of textFields) {
			this.bindColorSetting(contrastBody, field.name, "", palette[field.key], "#000000", false, (s, val) => {
				s[paletteKey][field.key] = val;
			});
		}

		const semanticBody = this.createSectionCard(containerEl, "Things 七色语义调色板（全局）");
		const semantic = this.plugin.settings.semanticColors;
		const semanticFields: Array<{ key: keyof SemanticColorsSettings; name: string; desc: string }> = [
			{ key: "blue", name: "蓝色（--blue / --color-blue）", desc: "链接、信息提示与默认主题蓝" },
			{ key: "pink", name: "粉色（--pink / --color-pink）", desc: "Things 强调粉与部分特殊装饰" },
			{ key: "green", name: "青绿（--green / --color-cyan）", desc: "引用块、成功状态与青绿点缀" },
			{ key: "yellow", name: "琥珀黄（--yellow / --color-yellow）", desc: "警告提示与中等高亮" },
			{ key: "orange", name: "橙色（--orange / --color-orange）", desc: "辅助标签与提醒高亮" },
			{ key: "red", name: "红色（--red / --color-red）", desc: "危险提示、报错与删除标识" },
			{ key: "purple", name: "紫色（--purple / --color-purple）", desc: "特殊标签与语法着色" },
		];

		for (const field of semanticFields) {
			this.bindColorSetting(
				semanticBody,
				field.name,
				field.desc,
				semantic[field.key],
				DEFAULT_SEMANTIC_COLORS[field.key],
				false,
				(s, val) => {
					s.semanticColors[field.key] = val;
				}
			);
		}

		new Setting(semanticBody)
			.setName("重置七色语义调色板")
			.addButton((btn) =>
				btn.setButtonText("恢复默认七色").onClick(async () => {
					this.plugin.settings.semanticColors = { ...DEFAULT_SEMANTIC_COLORS };
					await this.plugin.saveAndApply();
					new Notice("已恢复默认七色语义调色板");
					this.display();
				})
			);
	}

	private renderFormatsTab(containerEl: HTMLElement): void {
		const { formats } = this.plugin.settings;

		const boldBody = this.createSectionCard(containerEl, "加粗（Bold）");
		this.bindColorSetting(boldBody, "加粗文字颜色", "", formats.boldColor, "#38BDF8", false, (s, v) => {
			s.formats.boldColor = v;
		});
		this.renderSliderSetting(boldBody, "加粗字重", "", 500, 900, 100, formats.boldWeight, async (v) => {
			formats.boldWeight = v;
			await this.plugin.saveAndApply();
		});
		new Setting(boldBody)
			.setName("启用加粗背景胶囊")
			.addToggle((t) =>
				t.setValue(formats.boldPillEnabled).onChange(async (v) => {
					formats.boldPillEnabled = v;
					await this.plugin.saveAndApply();
				})
			);
		this.bindColorSetting(boldBody, "加粗胶囊背景色", "", formats.boldPillBg, "rgba(56, 189, 248, 0.14)", false, (s, v) => {
			s.formats.boldPillBg = v;
		});
		new Setting(boldBody)
			.setName("启用加粗底部高亮线")
			.addToggle((t) =>
				t.setValue(formats.boldUnderlineEnabled).onChange(async (v) => {
					formats.boldUnderlineEnabled = v;
					await this.plugin.saveAndApply();
				})
			);

		const italicBody = this.createSectionCard(containerEl, "斜体（Italic）");
		this.bindColorSetting(italicBody, "斜体文字颜色", "", formats.italicColor, "#2DD4BF", false, (s, v) => {
			s.formats.italicColor = v;
		});
		new Setting(italicBody)
			.setName("取消斜体倾斜")
			.setDesc("保持字体直立，避免中文字体发虚")
			.addToggle((t) =>
				t.setValue(formats.italicNoSlant).onChange(async (v) => {
					formats.italicNoSlant = v;
					await this.plugin.saveAndApply();
				})
			);
		new Setting(italicBody)
			.setName("启用斜体浅底色")
			.addToggle((t) =>
				t.setValue(formats.italicBgEnabled).onChange(async (v) => {
					formats.italicBgEnabled = v;
					await this.plugin.saveAndApply();
				})
			);
		this.bindColorSetting(italicBody, "斜体底色", "", formats.italicBg, "rgba(45, 212, 191, 0.12)", false, (s, v) => {
			s.formats.italicBg = v;
		});

		const highlightBody = this.createSectionCard(containerEl, "高亮（Highlight）");
		new Setting(highlightBody)
			.setName("高亮形状")
			.addDropdown((d) => {
				d.addOption("classic", "经典微圆角矩形");
				d.addOption("pill", "圆角胶囊（Pill）");
				d.addOption("underline", "底部荧光下划线");
				d.addOption("glow-box", "发光边框盒");
				d.setValue(formats.highlightShape);
				d.onChange(async (v) => {
					formats.highlightShape = v as HighlightShape;
					await this.plugin.saveAndApply();
				});
			});
		this.bindColorSetting(highlightBody, "高亮背景 / 下划线颜色", "", formats.highlightBg, "rgba(34, 211, 238, 0.24)", false, (s, v) => {
			s.formats.highlightBg = v;
		});
		this.bindColorSetting(highlightBody, "高亮文字颜色", "留空保持默认", formats.highlightTextColor, "留空保持默认", true, (s, v) => {
			s.formats.highlightTextColor = v;
		});

		const tagBody = this.createSectionCard(containerEl, "标签（#Tag）");
		new Setting(tagBody)
			.setName("标签形状")
			.addDropdown((d) => {
				d.addOption("pill", "圆角胶囊（Pill）");
				d.addOption("rounded", "微圆角矩形");
				d.addOption("square", "方角标签");
				d.addOption("outline", "仅描边镂空");
				d.setValue(formats.tagShape);
				d.onChange(async (v) => {
					formats.tagShape = v as TagShape;
					await this.plugin.saveAndApply();
				});
			});
		this.bindColorSetting(tagBody, "标签文字颜色", "", formats.tagColor, "#67E8F9", false, (s, v) => {
			s.formats.tagColor = v;
		});
		this.bindColorSetting(tagBody, "标签背景色", "", formats.tagBg, "rgba(34, 211, 238, 0.14)", false, (s, v) => {
			s.formats.tagBg = v;
		});
		this.bindColorSetting(tagBody, "标签边框颜色", "", formats.tagBorderColor, "rgba(34, 211, 238, 0.35)", false, (s, v) => {
			s.formats.tagBorderColor = v;
		});
		this.renderSliderSetting(tagBody, "标签字体大小（px）", "", 10, 18, 1, formats.tagFontSize, async (v) => {
			formats.tagFontSize = v;
			await this.plugin.saveAndApply();
		});

		const codeBody = this.createSectionCard(containerEl, "行内代码与引用块");
		this.bindColorSetting(codeBody, "行内代码文字颜色", "", formats.inlineCodeColor, "#67E8F9", false, (s, v) => {
			s.formats.inlineCodeColor = v;
		});
		this.bindColorSetting(codeBody, "行内代码背景色", "", formats.inlineCodeBg, "#0F1E33", false, (s, v) => {
			s.formats.inlineCodeBg = v;
		});
		this.bindColorSetting(codeBody, "引用块左侧竖线颜色", "", formats.blockquoteBorderColor, "#22D3EE", false, (s, v) => {
			s.formats.blockquoteBorderColor = v;
		});
		this.bindColorSetting(codeBody, "引用块背景色", "", formats.blockquoteBg, "rgba(15, 30, 51, 0.55)", false, (s, v) => {
			s.formats.blockquoteBg = v;
		});

		const todoBody = this.createSectionCard(containerEl, "待办清单（Todo / Checkbox）");
		new Setting(todoBody)
			.setName("勾选框形状")
			.addDropdown((d) => {
				d.addOption("rounded", "圆角方形（Things 默认）");
				d.addOption("circle", "圆形（Circle）");
				d.addOption("square", "方角（Square）");
				d.setValue(formats.todoCheckboxShape);
				d.onChange(async (v) => {
					formats.todoCheckboxShape = v as CheckboxShape;
					await this.plugin.saveAndApply();
				});
			});
		this.renderSliderSetting(todoBody, "勾选框尺寸（px）", "", 12, 24, 1, formats.todoCheckboxSize, async (v) => {
			formats.todoCheckboxSize = v;
			await this.plugin.saveAndApply();
		});
		this.bindColorSetting(
			todoBody,
			"未完成边框颜色",
			"留空跟随次要文字色",
			formats.todoUncheckedBorderColor,
			"留空跟随默认",
			true,
			(s, v) => {
				s.formats.todoUncheckedBorderColor = v;
			}
		);
		this.bindColorSetting(
			todoBody,
			"未完成勾选框背景色",
			"留空保持透明",
			formats.todoUncheckedBg,
			"transparent",
			true,
			(s, v) => {
				s.formats.todoUncheckedBg = v;
			}
		);
		this.bindColorSetting(
			todoBody,
			"未完成任务文字颜色",
			"留空跟随正文颜色",
			formats.todoUncheckedTextColor,
			"留空跟随正文",
			true,
			(s, v) => {
				s.formats.todoUncheckedTextColor = v;
			}
		);
		this.bindColorSetting(
			todoBody,
			"已完成勾选框填充色",
			"留空跟随当前主题强调色",
			formats.todoCheckedBg,
			"留空跟随强调色",
			true,
			(s, v) => {
				s.formats.todoCheckedBg = v;
			}
		);
		this.bindColorSetting(
			todoBody,
			"已完成对勾符号颜色",
			"留空自动匹配高对比色",
			formats.todoCheckmarkColor,
			"留空自动高对比",
			true,
			(s, v) => {
				s.formats.todoCheckmarkColor = v;
			}
		);
		this.bindColorSetting(
			todoBody,
			"已完成任务文字颜色",
			"留空跟随次要文字色",
			formats.todoCompletedTextColor,
			"留空跟随次要文字",
			true,
			(s, v) => {
				s.formats.todoCompletedTextColor = v;
			}
		);
		this.renderSliderSetting(
			todoBody,
			"已完成任务淡化透明度",
			"",
			0.2,
			1.0,
			0.05,
			formats.todoCompletedOpacity,
			async (v) => {
				formats.todoCompletedOpacity = v;
				await this.plugin.saveAndApply();
			}
		);
		new Setting(todoBody)
			.setName("已完成任务显示删除线")
			.setDesc("开启后覆盖 Things 默认无删除线效果")
			.addToggle((t) =>
				t.setValue(formats.todoStrikethrough).onChange(async (v) => {
					formats.todoStrikethrough = v;
					await this.plugin.saveAndApply();
				})
			);
	}

	private renderSliderSetting(
		containerEl: HTMLElement,
		name: string,
		desc: string,
		min: number,
		max: number,
		step: number,
		currentValue: number,
		onChange: (val: number) => Promise<void>
	): void {
		const setting = new Setting(containerEl).setName(name);
		if (desc) setting.setDesc(desc);

		const valueLabel = setting.controlEl.createSpan({
			cls: "tc-slider-value",
			text: String(currentValue),
		});

		setting.addSlider((slider) =>
			slider
				.setLimits(min, max, step)
				.setValue(currentValue)
				.setDynamicTooltip()
				.onChange(async (val) => {
					valueLabel.setText(String(val));
					await onChange(val);
				})
		);
	}
}
