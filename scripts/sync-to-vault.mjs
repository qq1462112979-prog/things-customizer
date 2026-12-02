import fs from "fs";
import path from "path";
import process from "process";

const FILES = ["main.js", "manifest.json", "styles.css"];

export function resolveVaultPluginDir() {
	const envDir = process.env.OBSIDIAN_PLUGIN_DIR?.trim();
	if (envDir) return envDir;

	const localConfigPath = path.resolve(".deploy.local.json");
	if (fs.existsSync(localConfigPath)) {
		try {
			const parsed = JSON.parse(fs.readFileSync(localConfigPath, "utf8"));
			if (typeof parsed?.vaultPluginDir === "string" && parsed.vaultPluginDir.trim()) {
				return parsed.vaultPluginDir.trim();
			}
		} catch (err) {
			console.warn("[things-customizer] 读取 .deploy.local.json 失败:", err);
		}
	}
	return null;
}

export function syncBuildToVault(silentIfUnconfigured = false) {
	const targetDir = resolveVaultPluginDir();
	if (!targetDir) {
		if (!silentIfUnconfigured) {
			console.log(
				"[things-customizer] 未配置 OBSIDIAN_PLUGIN_DIR 或 .deploy.local.json，跳过同步到 Vault。"
			);
		}
		return false;
	}

	if (!fs.existsSync(targetDir)) {
		fs.mkdirSync(targetDir, { recursive: true });
	}

	for (const file of FILES) {
		if (fs.existsSync(file)) {
			fs.copyFileSync(file, path.join(targetDir, file));
		}
	}
	console.log(`[things-customizer] 已同步产物至 Vault 插件目录: ${targetDir}`);
	return true;
}

const isDirectCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (isDirectCli) {
	syncBuildToVault(false);
}
