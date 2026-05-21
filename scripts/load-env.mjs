import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export function loadLocalEnv(fileName = ".env") {
	const envPath = resolve(process.cwd(), fileName);

	if (!existsSync(envPath)) {
		return false;
	}

	const content = readFileSync(envPath, "utf8");
	for (const rawLine of content.split(/\r?\n/)) {
		const line = rawLine.trim();

		if (!line || line.startsWith("#")) {
			continue;
		}

		const equalsIndex = line.indexOf("=");
		if (equalsIndex === -1) {
			continue;
		}

		const key = line.slice(0, equalsIndex).trim();
		const rawValue = line.slice(equalsIndex + 1).trim();
		const value = rawValue.replace(/^['"]|['"]$/g, "");

		if (key && process.env[key] == null) {
			process.env[key] = value;
		}
	}

	return true;
}
