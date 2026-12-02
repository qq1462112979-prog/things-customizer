import { Notice, Plugin } from "obsidian";
import { mergeHeadings as mergeHeadingsSchema, mergeWithDefaults as mergeWithDefaultsSchema } from "./settingsSchema";
import { ThingsCustomizerSettingTab } from "./settingsTab";
import { applyStyles, removeStyles } from "./styleEngine";
import { HeadingsSettings, ThingsCustomizerSettings } from "./types";

export default class ThingsCustomizerPlugin extends Plugin {
	settings: ThingsCustomizerSettings;

	async onload(): Promise<void> {
		await this.loadSettings();
		applyStyles(this.settings);

		this.addSettingTab(new ThingsCustomizerSettingTab(this.app, this));

		this.addCommand({
			id: "toggle-things-customizer",
			name: "切换 Things Customizer 样式接管",
			callback: async () => {
				this.settings.enabled = !this.settings.enabled;
				await this.saveAndApply();
				new Notice(this.settings.enabled ? "已开启 Things Customizer 样式" : "已关闭 Things Customizer 样式");
			},
		});
	}

	onunload(): void {
		removeStyles();
	}

	async loadSettings(): Promise<void> {
		const loaded = await this.loadData();
		this.settings = this.mergeWithDefaults(loaded);
	}

	mergeHeadings(raw?: Partial<HeadingsSettings> | null): HeadingsSettings {
		return mergeHeadingsSchema(raw);
	}

	mergeWithDefaults(raw: Partial<ThingsCustomizerSettings> | null | undefined): ThingsCustomizerSettings {
		return mergeWithDefaultsSchema(raw);
	}

	async saveAndApply(): Promise<void> {
		await this.saveData(this.settings);
		applyStyles(this.settings);
	}
}
