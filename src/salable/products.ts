import { shouldUseMockSalable, salableGet } from "./client.js";
import { mockList, mockProducts } from "./mock.js";
import type {
	ListSalableProductsResult,
	ProductSummary,
	SalableList,
	SalableObject,
	SalableProduct,
} from "./types.js";

export async function listSalableProducts(params: {
	limit?: number | null;
	after?: string | null;
	search?: string | null;
	includeArchived?: boolean | null;
} = {}): Promise<SalableList<SalableProduct>> {
	if (shouldUseMockSalable()) {
		return mockList(mockProducts, params.limit);
	}

	return salableGet<SalableList<SalableProduct>>("/api/products", {
		limit: params.limit ?? undefined,
		after: params.after,
		search: params.search,
		includeArchived: params.includeArchived ? "true" : undefined,
		expand: ["plans", "settings"],
	});
}

export async function retrieveSalableProduct(
	productId: string,
): Promise<SalableProduct | null> {
	const id = productId.trim();

	if (!id) {
		return null;
	}

	if (shouldUseMockSalable()) {
		return mockProducts.find((product) => product.id === id) ?? null;
	}

	const response = await salableGet<SalableObject<SalableProduct>>(
		`/api/products/${encodeURIComponent(id)}`,
		{ expand: ["plans", "settings"] },
	);

	return response.data;
}

export function summarizeProduct(product: SalableProduct): ProductSummary {
	return {
		id: product.id,
		organisation: product.organisation,
		name: product.name,
		isActive: product.isActive,
		archivedAt: product.archivedAt,
		createdAt: product.createdAt,
		updatedAt: product.updatedAt,
		planCount: product.plans?.data.length ?? null,
	};
}

export function summarizeProductList(
	page: SalableList<SalableProduct>,
	source: "salable_api" | "mock",
): ListSalableProductsResult {
	return {
		source,
		count: page.data.length,
		hasMore: page.hasMore,
		nextCursor: page.nextCursor ?? null,
		products: page.data.map(summarizeProduct),
	};
}
