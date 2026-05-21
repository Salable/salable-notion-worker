export const DEFAULT_SALABLE_BASE_URL = "https://salable.app";

// Centralized HTTP client for Salable. All API helpers use this module so bearer
// auth, mock/live behavior, error handling, idempotency headers, and secret masking
// stay consistent across tools and syncs.
export class SalableApiError extends Error {
	constructor(
		public readonly method: string,
		public readonly path: string,
		public readonly status: number,
		public readonly responseBody: string,
	) {
		super(
			`Salable ${method} ${path} failed with ${status}: ${responseBody.slice(
				0,
				500,
			)}`,
		);
		this.name = "SalableApiError";
	}
}

export type SalableParamValue =
	| string
	| number
	| boolean
	| null
	| undefined
	| Array<string | number | boolean>;

export type SalableHttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export function salableBaseUrl(): string {
	return process.env.SALABLE_BASE_URL ?? DEFAULT_SALABLE_BASE_URL;
}

export function hasSalableApiKey(): boolean {
	return Boolean(process.env.SALABLE_API_KEY);
}

export function shouldUseMockSalable(): boolean {
	if (process.env.SALABLE_MOCK === "1") {
		return true;
	}

	if (process.env.SALABLE_REQUIRE_API === "1") {
		return false;
	}

	return !hasSalableApiKey();
}

// Salable uses standard JSON REST endpoints plus a few text/blob style endpoints.
// Keep small method wrappers exported so higher-level modules do not construct fetch calls directly.

export async function salableGet<T>(
	path: string,
	params: Record<string, SalableParamValue> = {},
): Promise<T> {
	return salableRequest<T>("GET", path, { params });
}

export async function salablePost<T>(
	path: string,
	body: Record<string, unknown> = {},
	options: { idempotencyKey?: string | null } = {},
): Promise<T> {
	return salableRequest<T>("POST", path, { body, ...options });
}

export async function salablePut<T>(
	path: string,
	body: Record<string, unknown> = {},
	options: { idempotencyKey?: string | null } = {},
): Promise<T> {
	return salableRequest<T>("PUT", path, { body, ...options });
}

export async function salablePatch<T>(
	path: string,
	body: Record<string, unknown> = {},
	options: { idempotencyKey?: string | null } = {},
): Promise<T> {
	return salableRequest<T>("PATCH", path, { body, ...options });
}

export async function salableDelete<T>(
	path: string,
	params: Record<string, SalableParamValue> = {},
	options: { idempotencyKey?: string | null } = {},
): Promise<T> {
	return salableRequest<T>("DELETE", path, { params, ...options });
}

export async function salableGetText(
	path: string,
	params: Record<string, SalableParamValue> = {},
): Promise<string> {
	return salableRequest<string>("GET", path, { params, responseType: "text" });
}

async function salableRequest<T>(
	method: SalableHttpMethod,
	path: string,
	options: {
		params?: Record<string, SalableParamValue>;
		body?: Record<string, unknown>;
		idempotencyKey?: string | null;
		responseType?: "json" | "text";
	} = {},
): Promise<T> {
	const apiKey = process.env.SALABLE_API_KEY;

	if (!apiKey) {
		throw new Error(
			"Missing SALABLE_API_KEY. Set it in salable-worker/.env for local checks or with `ntn workers env set SALABLE_API_KEY=...` for deployed Workers.",
		);
	}

	const url = new URL(path, salableBaseUrl());
	for (const [key, value] of Object.entries(options.params ?? {})) {
		if (value === undefined || value === null || value === "") {
			continue;
		}

		url.searchParams.set(
			key,
			Array.isArray(value) ? value.map(String).join(",") : String(value),
		);
	}

	const headers: Record<string, string> = {
		Authorization: `Bearer ${apiKey}`,
	};

	let body: string | undefined;
	if (options.body && method !== "GET") {
		const cleanedBody = omitNil(options.body);
		if (Object.keys(cleanedBody).length > 0) {
			headers["Content-Type"] = "application/json";
			body = JSON.stringify(cleanedBody);
		}
	}

	if (options.idempotencyKey) {
		headers["idempotency-key"] = options.idempotencyKey;
	}

	const response = await fetch(url, {
		method,
		headers,
		body,
	});

	if (!response.ok) {
		throw new SalableApiError(
			method,
			url.pathname,
			response.status,
			await response.text(),
		);
	}

	if (response.status === 204) {
		return undefined as T;
	}

	if (options.responseType === "text") {
		return (await response.text()) as T;
	}

	return (await response.json()) as T;
}

function omitNil(value: Record<string, unknown>): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(value).filter(
			([, child]) => child !== undefined && child !== null && child !== "",
		),
	);
}

export function maskSecretFields(value: unknown): unknown {
	if (value == null) {
		return value;
	}

	if (Array.isArray(value)) {
		return value.map(maskSecretFields);
	}

	if (typeof value !== "object") {
		return value;
	}

	return Object.fromEntries(
		Object.entries(value as Record<string, unknown>).map(([key, child]) => [
			key,
			isSecretLikeKey(key) ? maskSecretValue(child) : maskSecretFields(child),
		]),
	);
}

function isSecretLikeKey(key: string): boolean {
	return /(^|_|-)(secret|token|authorization|password|api_?key|private_?key|client_?secret|signing_?secret)($|_|-)/i.test(
		key,
	);
}

function maskSecretValue(value: unknown): string | null {
	if (value == null) {
		return null;
	}

	const text = String(value);
	if (text.length <= 8) {
		return "***";
	}

	return `${text.slice(0, 4)}...${text.slice(-4)}`;
}
