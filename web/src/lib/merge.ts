// Three-way merge of what two devices have, against what they last agreed on. Whatever one
// side changed since then wins. If both changed the same thing, this device wins, since it's
// the one in someone's hand right now.

export type Sections = Record<string, Record<string, unknown>>;

/** JSON with sorted keys, so the same value always gives the same text. */
export function stable(value: unknown): string {
	return JSON.stringify(value, (_, v: unknown) =>
		v && typeof v === 'object' && !Array.isArray(v)
			? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
			: v
	);
}

export function same(a: unknown, b: unknown): boolean {
	return stable(a) === stable(b);
}

export function merge3<T extends Sections>(base: T, local: T, remote: T): T {
	const merged: Sections = {};
	const sections = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);

	for (const name of sections) {
		const b = base[name] ?? {};
		const l = local[name] ?? {};
		const r = remote[name] ?? {};
		const out: Record<string, unknown> = {};

		for (const key of new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)])) {
			const value = same(l[key], b[key]) ? r[key] : l[key];
			if (value !== undefined) out[key] = value;
		}
		merged[name] = out;
	}
	return merged as T;
}
