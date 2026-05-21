import {
	maskSecretFields,
	salableGet,
	SalableApiError,
	type SalableParamValue,
} from "./client.js";
import { mockList } from "./mock.js";
import type { SalableList, SalableSource } from "./types.js";

// Descriptor-driven read resources give the Worker broad GET endpoint coverage while
// preserving an allowlist of known Salable paths. Each descriptor becomes one narrow
// read-only Worker tool in src/index.ts.
type ReadFilterKey =
	| "after"
	| "before"
	| "limit"
	| "search"
	| "expand"
	| "owner"
	| "status"
	| "productId"
	| "planId"
	| "priceId"
	| "lineItemId"
	| "meterSlug"
	| "conversationId"
	| "webhookId"
	| "destinationId"
	| "groupId";

export type SalableReadListInput = Record<ReadFilterKey, string | number | null>;

export type SalableReadResourceDescriptor = {
	key: string;
	title: string;
	description: string;
	path: string;
	filters: ReadFilterKey[];
};

export type SalableRetrieveResourceDescriptor = {
	key: string;
	title: string;
	description: string;
	path: (id: string) => string;
	filters?: ReadFilterKey[];
};

export const SALABLE_LIST_RESOURCES = [
	resource("listSalableAiConversations", "List Salable AI Conversations", "List Salable AI conversation history.", "/api/ai/conversations", ["after", "before", "limit"]),
	resource("listSalableAiMessages", "List Salable AI Messages", "List Salable AI messages for a conversation.", "/api/ai/messages", ["conversationId", "after", "before", "limit"]),
	resource("listSalableApiKeys", "List Salable API Keys", "List Salable API key records with secret-like fields masked.", "/api/api-keys", ["after", "before", "limit"]),
	resource("listSalableCarts", "List Salable Carts", "List Salable carts.", "/api/carts", ["owner", "status", "after", "before", "limit"]),
	resource("listSalableCurrencyOptions", "List Salable Currency Options", "List Salable currency options, optionally filtered by price.", "/api/currency-options", ["priceId", "after", "before", "limit", "expand"]),
	resource("listSalableDestinations", "List Salable Event Destinations", "List Salable webhook event destinations.", "/api/destinations", ["after", "before", "limit"]),
	resource("listSalableEvents", "List Salable Events", "List Salable events for operational triage.", "/api/events", ["after", "before", "limit", "expand"]),
	resource("listSalableEventAttempts", "List Salable Event Attempts", "List Salable webhook delivery attempts.", "/api/event-attempts", ["after", "before", "limit", "webhookId", "destinationId"]),
	resource("listSalableGrantees", "List Salable Grantees", "List Salable grantees.", "/api/grantees", ["search", "after", "before", "limit"]),
	resource("listSalableGroups", "List Salable Groups", "List Salable grantee groups.", "/api/groups", ["owner", "search", "after", "before", "limit", "expand"]),
	resource("listSalableLineItems", "List Salable Line Items", "List Salable line items, optionally filtered by plan.", "/api/line-items", ["planId", "after", "before", "limit", "expand"]),
	resource("listSalableMemberships", "List Salable Memberships", "List Salable group memberships.", "/api/memberships", ["groupId", "after", "before", "limit", "expand"]),
	resource("listSalableMeters", "List Salable Meters", "List Salable billing meters.", "/api/meters", ["after", "before", "limit"]),
	resource("listSalableOwners", "List Salable Owners", "List Salable owners.", "/api/owners", ["search", "after", "before", "limit"]),
	resource("listSalablePaymentIntegrations", "List Salable Payment Integrations", "List Salable payment integrations with secret-like fields masked.", "/api/payment-integrations", ["after", "before", "limit"]),
	resource("listSalablePrices", "List Salable Prices", "List Salable prices, optionally filtered by line item.", "/api/prices", ["lineItemId", "after", "before", "limit", "expand"]),
	resource("listSalableReceipts", "List Salable Receipts", "List Salable receipts.", "/api/receipts", ["owner", "after", "before", "limit", "expand"]),
	resource("listSalableSigningKeys", "List Salable Signing Keys", "List Salable signing keys with secret-like fields masked.", "/api/signing-keys", ["after", "before", "limit"]),
	resource("listSalableSubscriptionPlans", "List Salable Subscription Plans", "List Salable subscription plan records.", "/api/subscription-plans", ["owner", "productId", "planId", "status", "after", "before", "limit", "expand"]),
	resource("listSalableTierTags", "List Salable Tier Tags", "List Salable tier tags.", "/api/tier-tags", ["search", "after", "before", "limit"]),
	resource("listSalableTiers", "List Salable Tiers", "List Salable price tiers.", "/api/tiers", ["after", "before", "limit"]),
	resource("listSalableUsageRecords", "List Salable Usage Records", "List Salable usage records by owner, meter slug, or status.", "/api/usage-records", ["owner", "meterSlug", "status", "after", "before", "limit"]),
	resource("listSalableWebhooks", "List Salable Webhooks", "List Salable webhook destinations.", "/api/webhooks", ["after", "before", "limit"]),
] as const;

export const SALABLE_RETRIEVE_RESOURCES = [
	retrieve("getSalableProduct", "Get Salable Product", "Retrieve one Salable product by ID.", (id) => `/api/products/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableEntitlement", "Get Salable Entitlement", "Retrieve one Salable entitlement by ID.", (id) => `/api/entitlements/${encodeURIComponent(id)}`),
	retrieve("getSalableAiConversation", "Get Salable AI Conversation", "Retrieve one Salable AI conversation by ID.", (id) => `/api/ai/conversations/${encodeURIComponent(id)}`),
	retrieve("getSalableApiKey", "Get Salable API Key", "Retrieve one Salable API key record with secret-like fields masked.", (id) => `/api/api-keys/${encodeURIComponent(id)}`),
	retrieve("getSalableCart", "Get Salable Cart", "Retrieve one Salable cart by ID.", (id) => `/api/carts/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableCurrencyOption", "Get Salable Currency Option", "Retrieve one Salable currency option by ID.", (id) => `/api/currency-options/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableDestination", "Get Salable Event Destination", "Retrieve one Salable event destination by ID.", (id) => `/api/destinations/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableEvent", "Get Salable Event", "Retrieve one Salable event by ID.", (id) => `/api/events/${encodeURIComponent(id)}`),
	retrieve("getSalableGrantee", "Get Salable Grantee", "Retrieve one Salable grantee by ID.", (id) => `/api/grantees/${encodeURIComponent(id)}`),
	retrieve("getSalableGroup", "Get Salable Group", "Retrieve one Salable group by ID.", (id) => `/api/groups/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableLineItem", "Get Salable Line Item", "Retrieve one Salable line item by ID.", (id) => `/api/line-items/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableMembership", "Get Salable Membership", "Retrieve one Salable membership by ID.", (id) => `/api/memberships/${encodeURIComponent(id)}`),
	retrieve("getSalableOwner", "Get Salable Owner", "Retrieve one Salable owner by ID.", (id) => `/api/owners/${encodeURIComponent(id)}`),
	retrieve("getSalablePaymentIntegration", "Get Salable Payment Integration", "Retrieve one Salable payment integration with secret-like fields masked.", (id) => `/api/payment-integrations/${encodeURIComponent(id)}`),
	retrieve("getSalablePrice", "Get Salable Price", "Retrieve one Salable price by ID.", (id) => `/api/prices/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableReceipt", "Get Salable Receipt", "Retrieve one Salable receipt by ID.", (id) => `/api/receipts/${encodeURIComponent(id)}`),
	retrieve("getSalableSubscriptionPlan", "Get Salable Subscription Plan", "Retrieve one Salable subscription plan by ID.", (id) => `/api/subscription-plans/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableSubscriptionPlanLineItem", "Get Salable Subscription Plan Line Item", "Retrieve one Salable subscription plan line item by ID.", (id) => `/api/subscription-plan-line-items/${encodeURIComponent(id)}`, ["expand"]),
	retrieve("getSalableTier", "Get Salable Tier", "Retrieve one Salable price tier by ID.", (id) => `/api/tiers/${encodeURIComponent(id)}`),
	retrieve("getSalableWebhook", "Get Salable Webhook", "Retrieve one Salable webhook by ID.", (id) => `/api/webhooks/${encodeURIComponent(id)}`),
] as const;

export type SalableReadListKey = (typeof SALABLE_LIST_RESOURCES)[number]["key"];
export type SalableRetrieveKey = (typeof SALABLE_RETRIEVE_RESOURCES)[number]["key"];

export async function listSalableReadResource(params: {
	key: SalableReadListKey;
	input: SalableReadListInput;
	source: SalableSource;
}) {
	const descriptor = SALABLE_LIST_RESOURCES.find((candidate) => candidate.key === params.key);

	if (!descriptor) {
		throw new Error(`Unknown Salable list resource ${params.key}`);
	}

	if (params.source === "mock") {
		return {
			source: params.source,
			resource: descriptor.key,
			endpoint: `mock:${descriptor.path}`,
			count: 0,
			hasMore: false,
			nextCursor: null,
			data: [],
			notes: ["Mock data is not implemented for this Salable resource yet."],
		};
	}

	const response = await salableGet<SalableList<unknown>>(
		descriptor.path,
		buildParams(descriptor.filters, params.input),
	);

	return {
		source: params.source,
		resource: descriptor.key,
		endpoint: descriptor.path,
		count: Array.isArray(response.data) ? response.data.length : 0,
		hasMore: Boolean(response.hasMore),
		nextCursor: response.nextCursor ?? null,
		previousCursor: response.previousCursor ?? null,
		data: maskSecretFields(response.data),
		notes: [],
	};
}

export async function retrieveSalableReadResource(params: {
	key: SalableRetrieveKey;
	id: string;
	expand?: string | null;
	source: SalableSource;
}) {
	const descriptor = SALABLE_RETRIEVE_RESOURCES.find((candidate) => candidate.key === params.key);
	const id = params.id.trim();

	if (!descriptor) {
		throw new Error(`Unknown Salable retrieve resource ${params.key}`);
	}

	if (!id) {
		return {
			source: params.source,
			resource: descriptor.key,
			found: false,
			endpoint: null,
			data: null,
			notes: ["Provide an ID to retrieve."],
		};
	}

	const endpoint = descriptor.path(id);

	if (params.source === "mock") {
		return {
			source: params.source,
			resource: descriptor.key,
			found: false,
			endpoint: `mock:${endpoint}`,
			data: null,
			notes: ["Mock data is not implemented for this Salable resource yet."],
		};
	}

	try {
		const response = await salableGet<unknown>(
			endpoint,
			buildParams(descriptor.filters ?? [], {
				expand: params.expand,
			} as SalableReadListInput),
		);

		return {
			source: params.source,
			resource: descriptor.key,
			found: true,
			endpoint,
			data: maskSecretFields(response),
			notes: [],
		};
	} catch (error) {
		if (error instanceof SalableApiError && error.status === 404) {
			return {
				source: params.source,
				resource: descriptor.key,
				found: false,
				endpoint,
				data: null,
				notes: [`No resource found for ID ${id}.`],
			};
		}

		throw error;
	}
}

function resource(
	key: string,
	title: string,
	description: string,
	path: string,
	filters: ReadFilterKey[],
): SalableReadResourceDescriptor {
	return { key, title, description, path, filters };
}

function retrieve(
	key: string,
	title: string,
	description: string,
	path: (id: string) => string,
	filters: ReadFilterKey[] = [],
): SalableRetrieveResourceDescriptor {
	return { key, title, description, path, filters };
}

function buildParams(
	filters: ReadFilterKey[],
	input: SalableReadListInput,
): Record<string, SalableParamValue> {
	const params: Record<string, SalableParamValue> = {};

	for (const filter of filters) {
		const value = input[filter];
		if (value !== null && value !== undefined && value !== "") {
			params[filter] = value;
		}
	}

	return params;
}
