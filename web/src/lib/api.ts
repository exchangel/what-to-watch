import type { Film } from './types';

const API_URL =
	(import.meta.env.VITE_API_URL as string | undefined) ??
	'https://what-to-watch-api.leventb151.workers.dev';

export class ApiError extends Error {}

async function get<T>(path: string): Promise<T | null> {
	const res = await fetch(API_URL + path);
	if (res.status === 404) return null;
	if (!res.ok) throw new ApiError(`Request failed (${res.status})`);
	return (await res.json()) as T;
}

export function matchFilm(title: string, year: number | null, uri: string | null) {
	const params = new URLSearchParams({ title });
	if (year) params.set('year', String(year));
	if (uri) params.set('uri', uri);
	return get<Film>(`/match?${params}`);
}

export function posterUrl(path: string | null, width: 185 | 342 | 500 = 342) {
	return path ? `https://image.tmdb.org/t/p/w${width}${path}` : null;
}

export interface DiaryEntry {
	tmdbId: number;
	title: string;
	year: number | null;
	watchedDate: string | null;
	rating: number | null;
	rewatch: boolean;
	liked: boolean;
}

export function getDiary(username: string) {
	return get<DiaryEntry[]>(`/rss/${encodeURIComponent(username)}`);
}

export function getMovie(tmdbId: number) {
	return get<Film>(`/movie/${tmdbId}`);
}

export async function getSummary(tmdbId: number) {
	return (await get<{ summary: string | null }>(`/summary/${tmdbId}`))?.summary ?? null;
}

export interface RoomState {
	version: number;
	data: string;
}

export function getRoom(room: string) {
	return get<RoomState>(`/sync/${room}`);
}

/** The new version, or what is there now if another device wrote first. */
export async function putRoom(
	room: string,
	base: number,
	data: string
): Promise<{ version: number } | { conflict: RoomState }> {
	const res = await fetch(`${API_URL}/sync/${room}`, {
		method: 'PUT',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ base, data })
	});
	if (res.status === 409) return { conflict: (await res.json()) as RoomState };
	if (!res.ok) throw new ApiError(`Request failed (${res.status})`);
	return (await res.json()) as { version: number };
}
