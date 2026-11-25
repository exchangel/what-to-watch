import { describe, expect, it } from 'vitest';
import { combine, withoutRatings } from './catalog';
import type { CatalogFilm, MyFilm } from './types';

const base = {
	imdbId: null,
	year: 2000,
	runtime: 100,
	genres: [],
	countries: [],
	language: 'en',
	directors: [],
	cast: [],
	poster: null
};

const catalogFilm = (tmdbId: number, imdbRating: number): CatalogFilm => ({
	...base,
	tmdbId,
	title: `Film ${tmdbId}`,
	imdbRating,
	imdbVotes: 1000,
	rt: 90,
	lbRating: 4,
	lbVotes: 500,
	lbSlug: `film-${tmdbId}`
});

const myFilm = (tmdbId: number): MyFilm => ({
	...base,
	tmdbId,
	title: `Film ${tmdbId}`,
	watched: true,
	watchedDate: '2024-01-01',
	rating: 4,
	liked: false,
	rewatch: false,
	inWatchlist: false,
	watchlistAdded: null,
	source: 'zip'
});

describe('combine', () => {
	const listed = combine([myFilm(1), myFilm(3)], [catalogFilm(1, 8.1), catalogFilm(2, 7.2)]);

	it('adds ratings to my films', () => {
		expect(listed.find((f) => f.tmdbId === 1)).toMatchObject({
			mine: true,
			imdbRating: 8.1,
			rating: 4
		});
	});

	it('keeps my films that are not in the catalog, without ratings', () => {
		expect(listed.find((f) => f.tmdbId === 3)).toMatchObject({ mine: true, imdbRating: null });
	});

	it('adds catalog films I have not touched', () => {
		expect(listed.find((f) => f.tmdbId === 2)).toMatchObject({ mine: false, watched: false });
		expect(listed).toHaveLength(3);
	});
});

it('withoutRatings keeps only the film fields', () => {
	const film = withoutRatings(catalogFilm(5, 7));
	expect(film).not.toHaveProperty('imdbRating');
	expect(film).not.toHaveProperty('lbSlug');
	expect(film.title).toBe('Film 5');
});
