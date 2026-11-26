import { db } from './db';

// "Never show" puts a film in the trash. It stays there until it is restored.
export interface TrashEntry {
	tmdbId: number;
	date: string;
}

export async function listTrash(): Promise<TrashEntry[]> {
	const all = await (await db()).getAll('feedback');
	return all
		.filter((f) => f.type === 'never')
		.map(({ tmdbId, date }) => ({ tmdbId, date }))
		.sort((a, b) => b.date.localeCompare(a.date));
}

export async function addToTrash(tmdbId: number) {
	await (await db()).add('feedback', { tmdbId, type: 'never', date: new Date().toISOString() });
}

/** Takes films out of the trash and returns what was removed, so it can be put back. */
export async function restoreFromTrash(tmdbIds: number[]): Promise<TrashEntry[]> {
	const tx = (await db()).transaction('feedback', 'readwrite');
	const removed: TrashEntry[] = [];
	for (const tmdbId of tmdbIds) {
		for (const entry of await tx.store.index('byFilm').getAll(tmdbId)) {
			if (entry.type !== 'never') continue;
			removed.push({ tmdbId, date: entry.date });
			await tx.store.delete(entry.id!);
		}
	}
	await tx.done;
	return removed;
}

export async function putBackInTrash(entries: TrashEntry[]) {
	const tx = (await db()).transaction('feedback', 'readwrite');
	for (const entry of entries) await tx.store.add({ ...entry, type: 'never' });
	await tx.done;
}
