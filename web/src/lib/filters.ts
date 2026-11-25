import type { ListedFilm } from './types';

export interface Filters {
	yearFrom: number | null;
	yearTo: number | null;
	maxRuntime: number | null;
	includeGenres: string[];
	excludeGenres: string[];
	list: 'all' | 'watched' | 'watchlist';
}

export const defaultFilters: Filters = {
	yearFrom: null,
	yearTo: null,
	maxRuntime: null,
	includeGenres: [],
	excludeGenres: [],
	list: 'all'
};

export function applyFilters(films: ListedFilm[], f: Filters): ListedFilm[] {
	return films.filter((film) => {
		if (f.list === 'watched' && !film.watched) return false;
		if (f.list === 'watchlist' && !film.inWatchlist) return false;

		// Films without a year or runtime are hidden only when that filter is in use.
		if (f.yearFrom && (!film.year || film.year < f.yearFrom)) return false;
		if (f.yearTo && (!film.year || film.year > f.yearTo)) return false;
		if (f.maxRuntime && (!film.runtime || film.runtime > f.maxRuntime)) return false;

		if (f.includeGenres.length && !f.includeGenres.some((g) => film.genres.includes(g)))
			return false;
		if (f.excludeGenres.some((g) => film.genres.includes(g))) return false;

		return true;
	});
}

export function allGenres(films: ListedFilm[]): string[] {
	return [...new Set(films.flatMap((f) => f.genres))].sort();
}

export function isDefault(f: Filters): boolean {
	return JSON.stringify(f) === JSON.stringify(defaultFilters);
}
