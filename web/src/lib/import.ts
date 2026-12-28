import { matchFilm } from './api';
import { db } from './db';
import { parseExport, type ExportEntry } from './letterboxd-zip';
import type { Film, UserFilm } from './types';

export interface ImportProgress {
	done: number;
	total: number;
}

export interface ImportResult {
	matched: number;
	unmatched: ExportEntry[];
}

const PARALLEL_REQUESTS = 6;

async function forEachLimited<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
	let next = 0;
	const worker = async () => {
		while (next < items.length) await fn(items[next++]);
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

function toUserFilm(tmdbId: number, entry: ExportEntry, existing?: UserFilm): UserFilm {
	// keep anything RSS already knows that is newer than the export.
	const watchedDate =
		existing?.watchedDate && (!entry.watchedDate || existing.watchedDate > entry.watchedDate)
			? existing.watchedDate
			: entry.watchedDate;

	return {
		tmdbId,
		watched: entry.watched || Boolean(existing?.watched),
		watchedDate,
		rating: entry.rating ?? existing?.rating ?? null,
		liked: entry.liked || Boolean(existing?.liked),
		rewatch: entry.rewatch || Boolean(existing?.rewatch),
		inWatchlist: entry.inWatchlist,
		watchlistAdded: entry.watchlistAdded,
		source: 'zip'
	};
}

export async function importExport(
	file: File,
	onProgress: (p: ImportProgress) => void
): Promise<ImportResult> {
	const entries = parseExport(new Uint8Array(await file.arrayBuffer()));
	const d = await db();
	const unmatched: ExportEntry[] = [];
	let done = 0;

	onProgress({ done, total: entries.length });

	await forEachLimited(entries, PARALLEL_REQUESTS, async (entry) => {
		const key = `${entry.name}|${entry.year}`;
		const knownId = await d.get('matches', key);
		let film: Film | null | undefined = knownId ? await d.get('films', knownId) : undefined;

		// a previous null means we already tried. try again anyway, TMDB gets new entries all the time.
		if (!film) {
			film = await matchFilm(entry.name, entry.year, entry.uri);
			await d.put('matches', film?.tmdbId ?? null, key);
			if (film) await d.put('films', film);
		}

		if (film) {
			const existing = await d.get('userFilms', film.tmdbId);
			await d.put('userFilms', toUserFilm(film.tmdbId, entry, existing));
		} else {
			unmatched.push(entry);
		}

		onProgress({ done: ++done, total: entries.length });
	});

	return { matched: entries.length - unmatched.length, unmatched };
}
