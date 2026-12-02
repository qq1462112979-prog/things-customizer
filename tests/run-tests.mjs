import esbuild from "esbuild";
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import process from "process";

const outFile = path.resolve("tests/.compiled-tests.mjs");

try {
	await esbuild.build({
		entryPoints: [path.resolve("tests/suite.test.ts")],
		bundle: true,
		platform: "node",
		format: "esm",
		target: "node22",
		outfile: outFile,
		logLevel: "silent",
	});

	const result = spawnSync(process.execPath, ["--test", outFile], {
		stdio: "inherit",
	});

	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
} finally {
	if (fs.existsSync(outFile)) {
		fs.unlinkSync(outFile);
	}
}
