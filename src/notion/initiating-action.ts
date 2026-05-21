import type { CapabilityContext } from "@notionhq/workers";

// Write-capable tools use this small audit context because Custom Agent tool calls
// do not automatically expose the current human caller to the Worker runtime.
// The workspace ID is compared with users.me() when that identity is available.
export type InitiatingActionContext = {
	userId?: string | null;
	workspaceId?: string | null;
};

export type WorkerNotionIdentitySummary = {
	available: boolean;
	botId: string | null;
	workspaceId: string | null;
	error: {
		name: string;
		message: string;
		code: string | null;
		status: number | null;
	} | null;
};

export type InitiatingActionSummary = {
	provided: boolean;
	validForWrite: boolean;
	missingRequirements: string[];
	warnings: string[];
	userId: string | null;
	workspaceId: string | null;
	workspaceMatchesWorker: boolean | null;
};

type ErrorLike = {
	name?: unknown;
	message?: unknown;
	code?: unknown;
	status?: unknown;
};

function cleanString(value: string | null | undefined): string | null {
	const trimmed = value?.trim() ?? "";
	return trimmed.length > 0 ? trimmed : null;
}

function summarizeError(error: unknown): WorkerNotionIdentitySummary["error"] {
	const candidate =
		error && typeof error === "object" ? (error as ErrorLike) : undefined;

	return {
		name:
			typeof candidate?.name === "string" ? candidate.name : "UnknownError",
		message:
			typeof candidate?.message === "string"
				? candidate.message
				: String(error),
		code: typeof candidate?.code === "string" ? candidate.code : null,
		status: typeof candidate?.status === "number" ? candidate.status : null,
	};
}

export async function getWorkerNotionIdentity(
	context: CapabilityContext,
): Promise<WorkerNotionIdentitySummary> {
	try {
		const me = await context.notion.users.me({});
		const candidate =
			me && typeof me === "object" ? (me as Record<string, unknown>) : {};
		const bot =
			candidate.bot && typeof candidate.bot === "object"
				? (candidate.bot as Record<string, unknown>)
				: undefined;

		return {
			available: true,
			botId: cleanString(
				typeof candidate.id === "string" ? candidate.id : null,
			),
			workspaceId: cleanString(
				typeof bot?.workspace_id === "string" ? bot.workspace_id : null,
			),
			error: null,
		};
	} catch (error) {
		return {
			available: false,
			botId: null,
			workspaceId: null,
			error: summarizeError(error),
		};
	}
}

export function summarizeInitiatingAction(
	context: InitiatingActionContext | null | undefined,
	workerIdentity?: WorkerNotionIdentitySummary | null,
): InitiatingActionSummary {
	const userId = cleanString(context?.userId);
	const workspaceId = cleanString(context?.workspaceId);
	const workerWorkspaceId = cleanString(workerIdentity?.workspaceId);
	const workspaceMatchesWorker =
		workspaceId && workerWorkspaceId ? workspaceId === workerWorkspaceId : null;
	const summary: InitiatingActionSummary = {
		provided: context != null,
		validForWrite: false,
		missingRequirements: [],
		warnings: [],
		userId,
		workspaceId,
		workspaceMatchesWorker,
	};

	if (!userId) {
		summary.missingRequirements.push("userId");
	}

	if (!workspaceId) {
		summary.missingRequirements.push("workspaceId");
	}

	if (workspaceMatchesWorker === false) {
		summary.missingRequirements.push("workspaceId matching worker identity");
		summary.warnings.push(
			"Agent-supplied workspaceId does not match the workspaceId from users.me.",
		);
	}

	if (!workerIdentity?.available) {
		summary.warnings.push(
			"Worker workspace identity was unavailable; validating only the agent-supplied userId and workspaceId.",
		);
	}

	summary.validForWrite = summary.missingRequirements.length === 0;

	return summary;
}
