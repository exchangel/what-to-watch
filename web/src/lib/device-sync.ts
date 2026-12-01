import { getMovie, getRoom, putRoom } from './api';
import { withoutRatings } from './catalog';
import { db, getSetting, setSetting } from './db';
import { merge3, same } from './merge';
import { keysFor, open, seal } from './sync-code';
import { listTrash, putBackInTrash, restoreFromTrash } from './trash';
import type { CatalogFilm, Film, UserFilm } from './types';

// What every linked device keeps the same. Filters and the import's unmatched list stay
// with each device.
export interface Snapshot {
	[section: string]: Record<string, unknown>;
	films: Record<string, UserFilm>;
	trash: Record<string, string>;
	settings: { seeds?: number[]; username?: string | null };
}

interface Payload {
	v: 1;
	snapshot: Snapshot;
}

// What this device and the room last agreed on, so a missing film means it was removed.
interface Base {
	room: string;
	version: number;
	snapshot: Snapshot;
}

const empty = (): Snapshot => ({ films: {}, trash: {}, settings: {} });

export class EmptyRoomError extends Error {}

export async function readSnapshot(): Promise<Snapshot> {
	const d = await db();
	const [userFilms, trash, seeds, username] = await Promise.all([
		d.getAll('userFilms'),
		listTrash(),
		getSetting<number[]>('seeds'),
		getSetting<string | null>('username')
	]);
	return {
		films: Object.fromEntries(userFilms.map((f) => [f.tmdbId, f])),
		// listTrash is newest first, so the oldest date of a film thrown away twice wins.
		trash: Object.fromEntries(trash.map((t) => [t.tmdbId, t.date])),
		settings: { seeds: seeds ?? [], username: username ?? null }
	};
}

async function filmFor(tmdbId: number, catalog: Map<number, CatalogFilm>): Promise<Film | null> {
	const fromCatalog = catalog.get(tmdbId);
	if (fromCatalog) return withoutRatings(fromCatalog);
	// Tried again on the next sync.
	return getMovie(tmdbId).catch(() => null);
}

/** Makes this device look like `to`. True if anything changed. */
async function apply(from: Snapshot, to: Snapshot, catalog: CatalogFilm[]): Promise<boolean> {
	const d = await db();
	const byId = new Map(catalog.map((f) => [f.tmdbId, f]));
	let changed = false;

	const known = new Set(await d.getAllKeys('films'));
	const added = Object.values(to.films).filter((f) => !same(f, from.films[f.tmdbId]));
	// Also films whose details couldn't be fetched last time.
	const missing = Object.values(to.films)
		.map((f) => f.tmdbId)
		.filter((id) => !known.has(id));

	// Films that aren't in the catalog are looked up a few at a time.
	for (let i = 0; i < missing.length; i += 6) {
		const films = await Promise.all(missing.slice(i, i + 6).map((id) => filmFor(id, byId)));
		for (const film of films) {
			if (!film) continue;
			await d.put('films', film);
			changed = true;
		}
	}

	// Saved even without details, so the next sync doesn't take it for a removal.
	for (const userFilm of added) {
		await d.put('userFilms', userFilm);
		changed = true;
	}
	for (const id of Object.keys(from.films)) {
		if (!(id in to.films)) {
			await d.delete('userFilms', Number(id));
			changed = true;
		}
	}

	const thrown = Object.entries(to.trash).filter(([id]) => !(id in from.trash));
	const restored = Object.keys(from.trash).filter((id) => !(id in to.trash));
	if (thrown.length) {
		await putBackInTrash(thrown.map(([id, date]) => ({ tmdbId: Number(id), date })));
	}
	if (restored.length) await restoreFromTrash(restored.map(Number));
	changed ||= thrown.length > 0 || restored.length > 0;

	for (const [key, value] of Object.entries(to.settings)) {
		if (!same(value, from.settings[key as keyof Snapshot['settings']])) {
			await setSetting(key, value);
			changed = true;
		}
	}
	return changed;
}

export interface DeviceSyncResult {
	/** True when another device had something new for this one. */
	changed: boolean;
}

/**
 * Brings this device and the room up to date with each other. With `join`, the room has to
 * exist already, so a mistyped code doesn't quietly start a new one.
 */
export async function syncDevices(
	code: string,
	catalog: CatalogFilm[],
	{ join = false } = {}
): Promise<DeviceSyncResult> {
	const { room, key } = await keysFor(code);
	let changed = false;

	for (let attempt = 0; attempt < 4; attempt++) {
		const state = await getRoom(room);
		if (!state && join) throw new EmptyRoomError('Nothing is linked with this code yet.');
		const remote = state ? (await open<Payload>(key, state.data)).snapshot : null;

		const saved = await getSetting<Base>('syncBase');
		// An empty room never means everything was removed, only that nothing was sent yet.
		const base = remote && saved?.room === room ? saved.snapshot : empty();
		const local = await readSnapshot();
		const merged = merge3(base, local, remote ?? empty());

		changed = (await apply(local, merged, catalog)) || changed;

		let version = state?.version ?? 0;
		if (!remote || !same(merged, remote)) {
			const result = await putRoom(room, version, await seal(key, { v: 1, snapshot: merged }));
			// Another device wrote in between. Merge again with what it sent.
			if ('conflict' in result) continue;
			version = result.version;
		}

		await setSetting('syncBase', { room, version, snapshot: merged } satisfies Base);
		return { changed };
	}
	throw new Error('Another device kept syncing at the same time. Try again in a moment.');
}

export async function forgetSync() {
	const d = await db();
	await Promise.all([d.delete('settings', 'syncCode'), d.delete('settings', 'syncBase')]);
}
