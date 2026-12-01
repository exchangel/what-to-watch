// What a sync room keeps: one encrypted blob and a version that goes up with every write.
// The worker never sees what is inside, the key stays on the devices.

export interface RoomState {
	version: number;
	data: string;
}

export type PutResult = { ok: true; version: number } | { ok: false; current: RoomState | null };

// Rooms are named after a hash of the sync code, never the code itself.
export const ROOM_ID = /^[0-9a-f]{32}$/;

// Durable Object values can be up to 2 MiB. A few thousand films take a small part of that.
export const MAX_DATA = 1_500_000;

export function isValidPut(body: unknown): body is { base: number; data: string } {
	if (typeof body !== 'object' || body === null) return false;
	const { base, data } = body as Record<string, unknown>;
	return (
		Number.isInteger(base) &&
		(base as number) >= 0 &&
		typeof data === 'string' &&
		data.length > 0 &&
		data.length <= MAX_DATA &&
		/^[A-Za-z0-9+/]+=*$/.test(data)
	);
}

/** Writes only if nobody else wrote since the writer last read. */
export function nextState(
	current: RoomState | null,
	base: number,
	data: string
): { state: RoomState; result: PutResult } | { state: null; result: PutResult } {
	const version = current?.version ?? 0;
	if (base !== version) return { state: null, result: { ok: false, current } };
	const state = { version: version + 1, data };
	return { state, result: { ok: true, version: state.version } };
}
