import type { SalableList } from "./types.js";

export type CursorState = {
	after?: string;
};

export function nextAfter<T>(page: SalableList<T>): string | undefined {
	return page.nextCursor ?? undefined;
}
