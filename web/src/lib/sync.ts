import { getDiary, getMovie, type DiaryEntry } from './api';
import { withoutRatings } from './catalog';
import { db, setSetting } from './db';
import type { CatalogFilm, UserFilm } from './types';

export class UnknownUserError extends Error {}

export function mergeDiaryEntry(entry: DiaryEntry, existing?: UserFilm): UserFilm {
	const newer = !existing?.watchedDate || (entry.watchedDate ?? '') >= existing.watchedDate;
	return {
		tmdbId: entry.tmdbId,
		watched: true,
		watchedDate: newer ? entry.watchedDate : (existing?.watchedDate ?? null),
		// the latest diary rating wins, but an unrated rewatch shouldn't wipe an older rating.
		rating: (newer ? entry.rating : null) ?? existing?.rating ?? null,
		liked: entry.liked || Boolean(existing?.liked),
		rewatch: entry.rewatch || Boolean(existing?.rewatch),
		// logging a film on letterboxd takes it off the watchlist.
		inWatchlist: false,
		watchlistAdded: existing?.watchlistAdded ?? null,
		source: existing?.source ?? 'rss'
	};
}

export interface SyncResult {
	added: number;
	undo: () => Promise<void>;
}

export async function syncDiary(username: string, catalog: CatalogFilm[]): Promise<SyncResult> {
	const diary = await getDiary(username);
	if (!diary) throw new UnknownUserError(`There is no Letterboxd user called "${username}".`);

	const d = await db();
	const catalogById = new Map(catalog.map((f) => [f.tmdbId, f]));
	const before = new Map<number, UserFilm | undefined>();
	let added = 0;

	for (const entry of diary) {
		if (!(await d.get('films', entry.tmdbId))) {
			const fromCatalog = catalogById.get(entry.tmdbId);
			const film = fromCatalog ? withoutRatings(fromCatalog) : await getMovie(entry.tmdbId);
			if (!film) continue;
			await d.put('films', film);
		}

		const existing = await d.get('userFilms', entry.tmdbId);
		if (!before.has(entry.tmdbId)) before.set(entry.tmdbId, existing);
		if (!existing?.watched) added++;
		await d.put('userFilms', mergeDiaryEntry(entry, existing));
	}

	await setSetting('lastSync', new Date().toISOString());

	return {
		added,
		async undo() {
			for (const [tmdbId, previous] of before) {
				if (previous) await d.put('userFilms', previous);
				else await d.delete('userFilms', tmdbId);
			}
		}
	};
}
