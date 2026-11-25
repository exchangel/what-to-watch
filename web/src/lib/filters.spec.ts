import { describe, expect, it } from 'vitest';
import { applyFilters, defaultFilters, type Filters } from './filters';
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
		source: 'zip',
		...over
	};
}

const films = [
	film(1, { year: 1979, runtime: 162, genres: ['Drama', 'Science Fiction'] }),
	film(2, { year: 2019, runtime: 95, genres: ['Comedy'] }),
	film(3, { year: 2021, runtime: null, genres: ['Horror'], watched: false, inWatchlist: true })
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
});
