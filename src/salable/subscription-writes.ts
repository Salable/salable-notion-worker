import type { InitiatingActionSummary } from "../notion/initiating-action.js";
import { salablePost, salablePut, shouldUseMockSalable } from "./client.js";
import { mockSubscriptions } from "./mock.js";
import {
	retrieveSalableSubscription,
	summarizeSubscription,
} from "./subscriptions.js";
import type {
	SalableSubscription,
	SalableSubscriptionLifecycleResult,
	SubscriptionLifecycleAction,
	SubscriptionSummary,
} from "./types.js";

// Subscription lifecycle writes are high-impact billing operations. Each tool wraps
// a single Salable endpoint and requires initiatingActionContext plus exact
// confirmation text before it calls Salable.
const CONFIRMATIONS: Record<SubscriptionLifecycleAction, string> = {
	cancel_now: "cancel subscription",
	disable_auto_renew: "disable auto renew",
	enable_auto_renew: "enable auto renew",
};

export async function cancelSalableSubscription(params: {
	subscriptionId: string;
	confirm: string | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<SalableSubscriptionLifecycleResult> {
	return runSubscriptionLifecycleAction({
		action: "cancel_now",
		subscriptionId: params.subscriptionId,
		confirm: params.confirm,
		initiatingAction: params.initiatingAction,
	});
}

export async function disableSalableSubscriptionAutoRenew(params: {
	subscriptionId: string;
	confirm: string | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<SalableSubscriptionLifecycleResult> {
	return runSubscriptionLifecycleAction({
		action: "disable_auto_renew",
		subscriptionId: params.subscriptionId,
		confirm: params.confirm,
		initiatingAction: params.initiatingAction,
	});
}

export async function enableSalableSubscriptionAutoRenew(params: {
	subscriptionId: string;
	confirm: string | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<SalableSubscriptionLifecycleResult> {
	return runSubscriptionLifecycleAction({
		action: "enable_auto_renew",
		subscriptionId: params.subscriptionId,
		confirm: params.confirm,
		initiatingAction: params.initiatingAction,
	});
}

async function runSubscriptionLifecycleAction(params: {
	action: SubscriptionLifecycleAction;
	subscriptionId: string;
	confirm: string | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<SalableSubscriptionLifecycleResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const subscriptionId = params.subscriptionId.trim();
	const confirmationRequired = CONFIRMATIONS[params.action];
	const warnings = [...params.initiatingAction.warnings];

	if (!params.initiatingAction.validForWrite) {
		return blockedLifecycleResult({
			action: params.action,
			source,
			subscriptionId,
			confirmationRequired,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: [
				`Subscription ${params.action} is blocked until userId and workspaceId are supplied.`,
			],
		});
	}

	if (!subscriptionId) {
		return blockedLifecycleResult({
			action: params.action,
			source,
			subscriptionId,
			confirmationRequired,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Provide a subscriptionId."],
		});
	}

	if (params.confirm !== confirmationRequired) {
		return blockedLifecycleResult({
			action: params.action,
			source,
			subscriptionId,
			confirmationRequired,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: [
				`This action requires confirm exactly equal to "${confirmationRequired}".`,
			],
		});
	}

	const before = await retrieveSalableSubscription(subscriptionId);
	if (!before) {
		return blockedLifecycleResult({
			action: params.action,
			source,
			subscriptionId,
			confirmationRequired,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: [`No Salable subscription found for ID ${subscriptionId}.`],
		});
	}
	const beforeSummary = summarizeSubscription(before);

	if (shouldUseMockSalable()) {
		applyMockLifecycleAction(subscriptionId, params.action);
	} else if (params.action === "cancel_now") {
		await salablePost<void>(
			`/api/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
		);
	} else {
		const status = params.action === "enable_auto_renew" ? "enable" : "disable";
		await salablePut<void>(
			`/api/subscriptions/${encodeURIComponent(subscriptionId)}/auto-renew?status=${status}`,
		);
	}

	const after = await retrieveSalableSubscription(subscriptionId);

	return {
		created: true,
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: [successNote(params.action, subscriptionId)],
		action: params.action,
		subscriptionId,
		confirmationRequired,
		before: beforeSummary,
		after: after ? summarizeSubscription(after) : null,
	};
}

function blockedLifecycleResult(params: {
	action: SubscriptionLifecycleAction;
	source: "mock" | "salable_api";
	subscriptionId: string;
	confirmationRequired: string;
	initiatingAction: InitiatingActionSummary;
	warnings: string[];
	notes: string[];
}): SalableSubscriptionLifecycleResult {
	return {
		created: false,
		source: params.source,
		initiatingAction: params.initiatingAction,
		warnings: [
			...params.warnings,
			...(params.initiatingAction.validForWrite
				? []
				: [
						`Missing required initiating action context: ${params.initiatingAction.missingRequirements.join(", ")}.`,
					]),
		],
		notes: params.notes,
		action: params.action,
		subscriptionId: params.subscriptionId,
		confirmationRequired: params.confirmationRequired,
		before: null,
		after: null,
	};
}

function applyMockLifecycleAction(
	subscriptionId: string,
	action: SubscriptionLifecycleAction,
): void {
	const subscription = mockSubscriptions.find(
		(candidate) => candidate.id === subscriptionId,
	) as SalableSubscription | undefined;

	if (!subscription) {
		return;
	}

	if (action === "cancel_now") {
		subscription.status = "canceled";
		subscription.cancelAtPeriodEnd = false;
		subscription.cancelledAt = new Date().toISOString();
	} else if (action === "disable_auto_renew") {
		subscription.cancelAtPeriodEnd = true;
	} else {
		subscription.cancelAtPeriodEnd = false;
		if (subscription.status === "canceled") {
			subscription.status = "active";
			subscription.cancelledAt = null;
		}
	}

	subscription.updatedAt = new Date().toISOString();
}

function successNote(action: SubscriptionLifecycleAction, subscriptionId: string): string {
	if (action === "cancel_now") {
		return `Canceled Salable subscription ${subscriptionId}.`;
	}

	if (action === "disable_auto_renew") {
		return `Disabled auto-renew for Salable subscription ${subscriptionId}; it should cancel at period end.`;
	}

	return `Enabled auto-renew for Salable subscription ${subscriptionId}.`;
}
