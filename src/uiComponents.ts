import { Setting } from "obsidian";
import { hexToRgbaString, isValidCssColor, normalizeFontFamily, parseColorValue } from "./cssUtils";
import { FontOption, formatFontDisplay } from "./fontHelper";
import { FONT_CN_ALIASES } from "./presets";

export interface ColorControlHandlers {
	onPreview: (val: string) => void;
	onCommit: (val: string) => Promise<void>;
	onDiscard: () => void;
}

/**
 * 统一取色器（预览 / 确认保存 / 放弃还原分离）：
 * - 拖动取色板或输入合法颜色时：仅实时预览页面样式，不污染已保存配置
 * - 点击「保存」或按回车：正式写入配置并持久化到 data.json
 * - 点击「取消」或切走页面：立即还原至修改前颜色
 */
export function renderUniversalColorSetting(
	containerEl: HTMLElement,
	name: string,
	desc: string,
	currentValue: string,
	placeholder: string,
	allowEmpty: boolean,
	handlers: ColorControlHandlers
): void {
	const setting = new Setting(containerEl).setName(name);
	if (desc) setting.setDesc(desc);

	let committedVal = currentValue;
	let draftVal = currentValue;
	let textInputEl: HTMLInputElement | null = null;
	let pickerRef: { setValue: (v: string) => void } = { setValue: () => {} };

	const actionWrap = setting.controlEl.createDiv({ cls: "tc-color-actions" });
	const statusSpan = actionWrap.createSpan({ cls: "tc-color-saved-badge is-hidden", text: "已保存" });
	const saveBtn = actionWrap.createEl("button", {
		type: "button",
		text: "保存",
		cls: "tc-color-btn is-save is-hidden",
	});
	const cancelBtn = actionWrap.createEl("button", {
		type: "button",
		text: "取消",
		cls: "tc-color-btn is-cancel is-hidden",
	});

	let savedTimer: number | null = null;

	const syncDirtyState = () => {
		const isDirty = draftVal !== committedVal;
		const valid = isValidCssColor(draftVal, allowEmpty);
		saveBtn.toggleClass("is-hidden", !isDirty);
		cancelBtn.toggleClass("is-hidden", !isDirty);
		saveBtn.disabled = !valid;
		if (textInputEl) {
			textInputEl.toggleClass("is-dirty", isDirty && valid);
			textInputEl.toggleClass("is-invalid", !valid);
		}
		if (isDirty) {
			statusSpan.addClass("is-hidden");
		}
	};

	const commitDraft = async () => {
		if (!isValidCssColor(draftVal, allowEmpty) || draftVal === committedVal) return;
		await handlers.onCommit(draftVal);
		committedVal = draftVal;
		syncDirtyState();
		statusSpan.removeClass("is-hidden");
		if (savedTimer) window.clearTimeout(savedTimer);
		savedTimer = window.setTimeout(() => {
			if (statusSpan.isConnected) {
				statusSpan.addClass("is-hidden");
			}
		}, 1500);
	};

	const handlePickerUpdate = (pickedHex: string) => {
		const baseForAlpha = draftVal || committedVal;
		const prevParsed = parseColorValue(baseForAlpha);
		const nextVal = prevParsed.isRgba ? hexToRgbaString(pickedHex, prevParsed.alpha) : pickedHex.toUpperCase();
		draftVal = nextVal;
		if (textInputEl) textInputEl.value = nextVal;
		handlers.onPreview(nextVal);
		syncDirtyState();
	};

	setting.addColorPicker((cp) => {
		pickerRef = cp;
		const parsed = parseColorValue(currentValue);
		cp.setValue(parsed.hex).onChange((pickedHex) => {
			handlePickerUpdate(pickedHex);
		});
	});

	setting.addText((text) => {
		textInputEl = text.inputEl;
		textInputEl.addClass("tc-color-text-input");
		if (placeholder) text.setPlaceholder(placeholder);
		text.setValue(currentValue).onChange((val) => {
			const trimmed = val.trim();
			draftVal = trimmed;
			if (isValidCssColor(trimmed, allowEmpty)) {
				const parsed = parseColorValue(trimmed);
				if (trimmed) {
					pickerRef.setValue(parsed.hex);
				}
				handlers.onPreview(trimmed);
			}
			syncDirtyState();
		});
		textInputEl.addEventListener("keydown", async (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				await commitDraft();
			} else if (e.key === "Escape") {
				draftVal = committedVal;
				if (textInputEl) textInputEl.value = committedVal;
				pickerRef.setValue(parseColorValue(committedVal).hex);
				handlers.onDiscard();
				syncDirtyState();
			}
		});
	});

	// 将操作按钮区移动到文本框后面，保持取色板 -> 文本框 -> 保存/取消的顺序
	setting.controlEl.appendChild(actionWrap);

	saveBtn.addEventListener("click", async () => {
		await commitDraft();
	});

	cancelBtn.addEventListener("click", () => {
		draftVal = committedVal;
		if (textInputEl) textInputEl.value = committedVal;
		pickerRef.setValue(parseColorValue(committedVal).hex);
		handlers.onDiscard();
		syncDirtyState();
	});
}

/**
 * 单框融合下拉菜单的字体选择组件
 */
export function renderFontCombobox(
	containerEl: HTMLElement,
	name: string,
	desc: string,
	currentValue: string,
	options: FontOption[],
	onChange: (val: string) => Promise<void>
): void {
	const setting = new Setting(containerEl).setName(name);
	if (desc) setting.setDesc(desc);

	const comboEl = setting.controlEl.createDiv({ cls: "tc-combobox" });
	const inputGroup = comboEl.createDiv({ cls: "tc-combobox-input-group" });

	const inputEl = inputGroup.createEl("input", {
		type: "text",
		cls: "tc-combobox-input",
		placeholder: "输入字体名或点击右侧选择",
	});
	let savedValue = normalizeFontFamily(currentValue, FONT_CN_ALIASES);
	inputEl.value = formatFontDisplay(savedValue);

	const toggleBtn = inputGroup.createEl("button", {
		type: "button",
		cls: "tc-combobox-toggle",
		attr: { "aria-label": "展开字体列表" },
	});
	toggleBtn.setText("▾");

	const menuEl = comboEl.createDiv({ cls: "tc-combobox-menu is-hidden" });
	let isOpen = false;
	let suppressNextFocusOpen = false;

	const closeMenu = () => {
		isOpen = false;
		menuEl.addClass("is-hidden");
	};

	const renderMenuItems = (query: string) => {
		menuEl.empty();
		const q = query.trim().toLowerCase();

		const defaultItem = menuEl.createDiv({
			cls: `tc-combobox-item ${!savedValue ? "is-selected" : ""}`,
			text: "（跟随默认）",
		});
		defaultItem.addEventListener("mousedown", async (e) => {
			e.preventDefault();
			savedValue = "";
			inputEl.value = "";
			closeMenu();
			await onChange("");
		});

		const filtered = q ? options.filter((o) => o.searchText.includes(q)) : options;

		if (filtered.length === 0) {
			menuEl.createDiv({
				cls: "tc-combobox-empty",
				text: "无匹配预设，按回车可直接使用当前输入",
			});
			return;
		}

		for (const opt of filtered) {
			const item = menuEl.createDiv({
				cls: `tc-combobox-item ${opt.value === savedValue ? "is-selected" : ""}`,
				text: opt.label,
			});
			item.addEventListener("mousedown", async (e) => {
				e.preventDefault();
				savedValue = opt.value;
				inputEl.value = formatFontDisplay(opt.value);
				closeMenu();
				await onChange(opt.value);
			});
		}
	};

	const openMenu = (filterText: string) => {
		renderMenuItems(filterText);
		isOpen = true;
		menuEl.removeClass("is-hidden");
	};

	toggleBtn.addEventListener("mousedown", (e) => {
		e.preventDefault();
		if (isOpen) {
			closeMenu();
		} else {
			if (document.activeElement !== inputEl) {
				suppressNextFocusOpen = true;
				inputEl.focus();
			}
			const currentDisplay = formatFontDisplay(savedValue);
			const filter = inputEl.value === currentDisplay ? "" : inputEl.value;
			openMenu(filter);
		}
	});

	inputEl.addEventListener("focus", () => {
		if (suppressNextFocusOpen) {
			suppressNextFocusOpen = false;
			return;
		}
		const currentDisplay = formatFontDisplay(savedValue);
		const filter = inputEl.value === currentDisplay ? "" : inputEl.value;
		openMenu(filter);
	});

	inputEl.addEventListener("input", () => {
		openMenu(inputEl.value);
	});

	const commitRawInput = async () => {
		const raw = inputEl.value.trim();
		if (!raw) {
			if (savedValue !== "") {
				savedValue = "";
				await onChange("");
			}
			return;
		}

		if (raw === formatFontDisplay(savedValue)) {
			return;
		}

		const matched = options.find(
			(o) => o.value.toLowerCase() === raw.toLowerCase() || o.label.toLowerCase() === raw.toLowerCase()
		);
		const nextVal = matched ? matched.value : normalizeFontFamily(raw, FONT_CN_ALIASES);
		if (!nextVal) {
			inputEl.value = formatFontDisplay(savedValue);
			return;
		}
		if (nextVal !== savedValue) {
			savedValue = nextVal;
			inputEl.value = formatFontDisplay(nextVal);
			await onChange(nextVal);
		} else {
			inputEl.value = formatFontDisplay(savedValue);
		}
	};

	inputEl.addEventListener("keydown", async (e) => {
		if (e.key === "Enter") {
			e.preventDefault();
			const q = inputEl.value.trim().toLowerCase();
			const matched = q ? options.filter((o) => o.searchText.includes(q)) : [];
			if (matched.length === 1) {
				savedValue = matched[0].value;
				inputEl.value = formatFontDisplay(savedValue);
				closeMenu();
				await onChange(savedValue);
			} else {
				closeMenu();
				await commitRawInput();
			}
		} else if (e.key === "Escape") {
			inputEl.value = formatFontDisplay(savedValue);
			closeMenu();
		}
	});

	inputEl.addEventListener("blur", async () => {
		closeMenu();
		await commitRawInput();
	});
}
