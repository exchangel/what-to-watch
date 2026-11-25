import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Film, ListedFilm, UserFilm } from './types';

interface Schema extends DBSchema {
	films: { key: number; value: Film };
	userFilms: { key: number; value: UserFilm };
	// "name|year" from the export -> tmdb id, or null when nothing was found.
	matches: { key: string; value: number | null };
	feedback: {
		key: number;
		value: { id?: number; tmdbId: number; type: 'never' | 'skipped' | 'picked'; date: string };
		indexes: { byFilm: number };
	};
	settings: { key: string; value: unknown };
}

let dbPromise: Promise<IDBPDatabase<Schema>> | undefined;

export function db() {
	dbPromise ??= openDB<Schema>('what-to-watch', 1, {
		upgrade(db) {
			db.createObjectStore('films', { keyPath: 'tmdbId' });
			db.createObjectStore('userFilms', { keyPath: 'tmdbId' });
			db.createObjectStore('matches');
			const feedback = db.createObjectStore('feedback', { keyPath: 'id', autoIncrement: true });
			feedback.createIndex('byFilm', 'tmdbId');
			db.createObjectStore('settings');
		}
	});
	return dbPromise;
}

export async function listMyFilms(): Promise<ListedFilm[]> {
	const d = await db();
	const [films, userFilms] = await Promise.all([d.getAll('films'), d.getAll('userFilms')]);
	const byId = new Map(films.map((f) => [f.tmdbId, f]));
	return userFilms.flatMap((u) => {
		const film = byId.get(u.tmdbId);
		return film ? [{ ...film, ...u }] : [];
	});
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
	return (await (await db()).get('settings', key)) as T | undefined;
}

export async function setSetting(key: string, value: unknown) {
	await (await db()).put('settings', value, key);
}
