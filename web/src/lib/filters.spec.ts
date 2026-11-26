import { describe, expect, it } from 'vitest';
import { applyFilters, defaultFilters, restoreFilters, type Filters } from './filters';
import type { ListedFilm } from './types';

function film(id: number, over: Partial<ListedFilm>): ListedFilm {
	return {
		tmdbId: id,
		imdbId: null,
		title: `Film ${id}`,
		year: 2000,
		runtime: 100,
		genres: [],
		countries: [],
		language: 'en',
		directors: [],
		cast: [],
		poster: null,
		watched: true,
		watchedDate: null,
		rating: null,
		liked: false,
		rewatch: false,
		inWatchlist: false,
		watchlistAdded: null,
		imdbRating: null,
		imdbVotes: null,
		lbRating: null,
		lbVotes: null,
		lbSlug: null,
		mine: true,
		...over
	};
}

const films = [
	film(1, { year: 1979, runtime: 162, genres: ['Drama', 'Science Fiction'] }),
	film(2, { year: 2019, runtime: 95, genres: ['Comedy'] }),
	film(3, { year: 2021, runtime: null, genres: ['Horror'], watched: false, inWatchlist: true })
];

const rated = [
	film(10, { mine: false, imdbRating: 8.2, imdbVotes: 500000, lbRating: 4.2 }),
	film(11, { mine: false, imdbRating: 6.1, imdbVotes: 2000, lbRating: 2.9 }),
	film(12, { mine: false, imdbRating: 7.5, imdbVotes: 80000, lbRating: null })
];

const ids = (f: Partial<Filters>) =>
	applyFilters(films, { ...defaultFilters, ...f }).map((x) => x.tmdbId);

describe('applyFilters', () => {
	it('keeps everything by default', () => {
		expect(ids({})).toEqual([1, 2, 3]);
	});

	it('filters by year range', () => {
		expect(ids({ yearFrom: 2000 })).toEqual([2, 3]);
		expect(ids({ yearFrom: 2000, yearTo: 2020 })).toEqual([2]);
	});

	it('filters by runtime and drops films without one', () => {
		expect(ids({ maxRuntime: 100 })).toEqual([2]);
	});

	it('includes and excludes genres', () => {
		expect(ids({ includeGenres: ['Drama', 'Comedy'] })).toEqual([1, 2]);
		expect(ids({ excludeGenres: ['Horror'] })).toEqual([1, 2]);
	});

	it('splits watched and watchlist', () => {
		expect(ids({ list: 'watched' })).toEqual([1, 2]);
		expect(ids({ list: 'watchlist' })).toEqual([3]);
	});

	it('shows films I have not seen in discover', () => {
		const discover = applyFilters([...films, ...rated], { ...defaultFilters, list: 'discover' });
		expect(discover.map((f) => f.tmdbId)).toEqual([10, 11, 12]);
	});

	it('filters by minimum ratings and votes', () => {
		const ids = (f: Partial<Filters>) =>
			applyFilters(rated, { ...defaultFilters, list: 'discover', ...f }).map((x) => x.tmdbId);
		expect(ids({ minImdb: 7 })).toEqual([10, 12]);
		expect(ids({ minVotes: 50000 })).toEqual([10, 12]);
		expect(ids({ minLb: 3.5, keepUnrated: true })).toEqual([10, 12]);
	});
});

it('restoreFilters drops keys the site no longer has', () => {
	const saved = { minImdb: 7, minRt: 90 } as Partial<Filters>;
	expect(restoreFilters(saved)).toEqual({ ...defaultFilters, minImdb: 7 });
	expect(restoreFilters(undefined)).toEqual(defaultFilters);
});
