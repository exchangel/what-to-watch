import type { ListedFilm } from './types';

export interface Filters {
	list: 'all' | 'watched' | 'watchlist' | 'discover';
	yearFrom: number | null;
	yearTo: number | null;
	maxRuntime: number | null;
	includeGenres: string[];
	excludeGenres: string[];
	minImdb: number | null;
	minRt: number | null;
	minLb: number | null;
	minVotes: number | null;
	// Most films get their RT and Letterboxd score over the first weeks, so this matters early on.
	keepUnrated: boolean;
}

export const defaultFilters: Filters = {
	list: 'all',
	yearFrom: null,
	yearTo: null,
	maxRuntime: null,
	includeGenres: [],
	excludeGenres: [],
	minImdb: null,
	minRt: null,
	minLb: null,
	minVotes: null,
	keepUnrated: false
};

function atLeast(value: number | null, min: number | null, keepUnrated: boolean) {
	if (min === null) return true;
	if (value === null) return keepUnrated;
	return value >= min;
}

function inList(film: ListedFilm, list: Filters['list']) {
	switch (list) {
		case 'all':
			return film.mine;
		case 'watched':
			return film.watched;
		case 'watchlist':
			return film.inWatchlist;
		case 'discover':
			return !film.mine;
	}
}

export function applyFilters(films: ListedFilm[], f: Filters): ListedFilm[] {
	return films.filter((film) => {
		if (!inList(film, f.list)) return false;

		// Films without a year or runtime are hidden only when that filter is in use.
		if (f.yearFrom && (!film.year || film.year < f.yearFrom)) return false;
		if (f.yearTo && (!film.year || film.year > f.yearTo)) return false;
		if (f.maxRuntime && (!film.runtime || film.runtime > f.maxRuntime)) return false;

		if (f.includeGenres.length && !f.includeGenres.some((g) => film.genres.includes(g)))
			return false;
		if (f.excludeGenres.some((g) => film.genres.includes(g))) return false;

		if (!atLeast(film.imdbRating, f.minImdb, f.keepUnrated)) return false;
		if (!atLeast(film.rt, f.minRt, f.keepUnrated)) return false;
		if (!atLeast(film.lbRating, f.minLb, f.keepUnrated)) return false;
		if (!atLeast(film.imdbVotes ?? film.lbVotes, f.minVotes, f.keepUnrated)) return false;

		return true;
	});
}

export function allGenres(films: ListedFilm[]): string[] {
	return [...new Set(films.flatMap((f) => f.genres))].sort();
}

export function isDefault(f: Filters): boolean {
	return JSON.stringify(f) === JSON.stringify(defaultFilters);
}
