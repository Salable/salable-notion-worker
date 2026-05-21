import { shouldUseMockSalable, salableGet, SalableApiError } from "./client.js";
import { mockEntitlementCheck, mockEntitlements, mockList } from "./mock.js";
import type {
	CheckSalableEntitlementsResult,
	SalableEntitlement,
	SalableEntitlementCheckData,
	SalableList,
	SalableObject,
} from "./types.js";

export async function listSalableEntitlements(params: {
	limit?: number | null;
	after?: string | null;
	planId?: string | null;
	search?: string | null;
} = {}): Promise<SalableList<SalableEntitlement>> {
	if (shouldUseMockSalable()) {
		return mockList(mockEntitlements, params.limit);
	}

	return salableGet<SalableList<SalableEntitlement>>("/api/entitlements", {
		limit: params.limit ?? undefined,
		after: params.after,
		planId: params.planId,
		search: params.search,
	});
}

export async function checkSalableEntitlements(params: {
	granteeId: string;
	owner?: string | null;
}): Promise<CheckSalableEntitlementsResult> {
	const granteeId = params.granteeId.trim();
	const owner = params.owner?.trim() || null;
	const source = shouldUseMockSalable() ? "mock" : "salable_api";

	if (!granteeId) {
		return {
			source,
			granteeId,
			owner,
			found: false,
			count: 0,
			entitlements: [],
			signaturePresent: false,
			notes: ["Provide a granteeId to check entitlements."],
		};
	}

	let data: SalableEntitlementCheckData | null;

	if (shouldUseMockSalable()) {
		data = mockEntitlementCheck(granteeId, owner);
	} else {
		try {
			const response = await salableGet<SalableObject<SalableEntitlementCheckData>>(
				"/api/entitlements/check",
				{ granteeId, owner },
			);
			data = response.data;
		} catch (error) {
			if (error instanceof SalableApiError && error.status === 404) {
				data = null;
			} else {
				throw error;
			}
		}
	}

	return {
		source,
		granteeId,
		owner,
		found: Boolean(data),
		count: data?.entitlements.length ?? 0,
		entitlements: data?.entitlements ?? [],
		signaturePresent: Boolean(data?.signature),
		notes: data
			? []
			: [
					owner
						? `No entitlements found for grantee ${granteeId} scoped to owner ${owner}.`
						: `No entitlements found for grantee ${granteeId}.`,
				],
	};
}
