import { hasSalableApiKey, shouldUseMockSalable, SalableApiError } from "./client.js";
import { listSalableProducts } from "./products.js";
import type { SalableConnectionResult } from "./types.js";

export async function checkSalableConnection(): Promise<SalableConnectionResult> {
	const configured = hasSalableApiKey();
	const source = shouldUseMockSalable() ? "mock" : "salable_api";

	if (source === "mock") {
		const page = await listSalableProducts({ limit: 1 });
		return {
			configured,
			source,
			ok: true,
			probe: {
				endpoint: "mock:/api/products?limit=1",
				status: null,
				count: page.data.length,
				hasMore: page.hasMore,
			},
			notes: configured
				? ["SALABLE_API_KEY is present, but SALABLE_MOCK=1 forced mock mode."]
				: ["SALABLE_API_KEY is not set; using local mock Salable data."],
		};
	}

	try {
		const page = await listSalableProducts({ limit: 1 });
		return {
			configured,
			source,
			ok: true,
			probe: {
				endpoint: "/api/products?limit=1",
				status: 200,
				count: page.data.length,
				hasMore: page.hasMore,
			},
			notes: ["Salable API key is configured and the products probe succeeded."],
		};
	} catch (error) {
		return {
			configured,
			source,
			ok: false,
			probe: {
				endpoint: "/api/products?limit=1",
				status: error instanceof SalableApiError ? error.status : null,
				count: null,
				hasMore: null,
			},
			notes: [summarizeConnectionError(error)],
		};
	}
}

function summarizeConnectionError(error: unknown): string {
	if (error instanceof SalableApiError) {
		return `Salable API probe failed with HTTP ${error.status}. Check the API key, mode, and scopes.`;
	}

	return error instanceof Error
		? `Salable API probe failed: ${error.message}`
		: "Salable API probe failed for an unknown reason.";
}
