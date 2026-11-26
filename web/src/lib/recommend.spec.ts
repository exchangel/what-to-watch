import { describe, expect, it } from 'vitest';
import { buildTaste, closeness, pickDiverse, rank, readVectors, type Vectors } from './recommend';
import type { ListedFilm } from './types';

// Four films in four dimensions: 1 and 2 point the same way, 3 and 4 elsewhere.
const ids = [1, 2, 3, 4];
const raw = new Int8Array([
	100, 0, 0, 0,
	90, 10, 0, 0,
	0, 0, 100, 0,
	0, 0, 0, 100
]); // prettier-ignore
const vectors: Vectors = readVectors(raw.buffer, ids);

function film(tmdbId: number, over: Partial<ListedFilm> = {}): ListedFilm {
	return {
		tmdbId,
		imdbId: null,
		title: `Film ${tmdbId}`,
		year: 2000,
		runtime: 100,
		genres: [],
		countries: [],
		language: 'en',
		directors: [`Director ${tmdbId}`],
		cast: [],
		poster: null,
		imdbRating: 7,
		imdbVotes: 10000,
		lbRating: 3.5,
		lbVotes: 10000,
		lbSlug: null,
		watched: false,
		watchedDate: null,
		rating: null,
		liked: false,
		rewatch: false,
		inWatchlist: false,
		watchlistAdded: null,
		mine: false,
		...over
	};
}

it('readVectors scales every row to length 1', () => {
	expect(vectors.dims).toBe(4);
	expect(vectors.rows[0]).toBeCloseTo(1);
	expect(vectors.rowOf.get(3)).toBe(2);
	expect(() => readVectors(new Int8Array(5).buffer, ids)).toThrow();
});

describe('buildTaste', () => {
	const history = [
		film(1, { watched: true, rating: 5 }),
		film(3, { watched: true, rating: 1 }),
		film(4, { watched: true, rating: null }),
		film(99, { watched: true, rating: 5 }) // not in the catalog
	];

	it('splits films around my own average rating', () => {
		const taste = buildTaste(history, vectors, []);
		expect(taste.liked.map((a) => a.tmdbId)).toEqual([1, 4]);
		expect(taste.disliked.map((a) => a.tmdbId)).toEqual([3]);
	});

	it('counts films in the trash as a mild dislike', () => {
		const taste = buildTaste(history, vectors, [2]);
		expect(taste.disliked.find((a) => a.tmdbId === 2)?.weight).toBe(0.5);
	});
});

describe('ranking', () => {
	const anchors = [{ tmdbId: 1, row: 0, weight: 1 }];
	const near = closeness(vectors, anchors, 5);
	const none = closeness(vectors, [], 1);

	it('names the anchor a film is close to', () => {
		expect(near.score[1]).toBeGreaterThan(near.score[2]);
		expect(near.nearest[1 * 2]).toBe(1);
	});

	it('puts close films first and gives the watchlist a push', () => {
		const ranked = rank([film(3), film(2), film(4)], vectors, near, none);
		expect(ranked[0].film.tmdbId).toBe(2);
		expect(ranked[0].because).toEqual([1]);

		const withWatchlist = rank([film(3), film(4, { inWatchlist: true })], vectors, near, none);
		expect(withWatchlist[0].film.tmdbId).toBe(4);
	});

	it('pushes down films that look like ones I disliked', () => {
		const dislike = closeness(vectors, [{ tmdbId: 3, row: 2, weight: 1 }], 1);
		const ranked = rank([film(3), film(4)], vectors, none, dislike);
		expect(ranked[0].film.tmdbId).toBe(4);
	});
});

describe('pickDiverse', () => {
	const scored = (f: ListedFilm, score: number) => ({
		film: f,
		row: vectors.rowOf.get(f.tmdbId)!,
		score,
		because: []
	});
	const ranked = [
		scored(film(1), 1),
		scored(film(2), 0.9),
		scored(film(3), 0.6),
		scored(film(4), 0.5)
	];

	it('skips a film that is almost the same as one already picked', () => {
		expect(pickDiverse(ranked, vectors, 2).map((p) => p.film.tmdbId)).toEqual([1, 3]);
	});

	it('never picks two films by the same director', () => {
		const sameDirector = [
			scored(film(1), 1),
			scored(film(3, { directors: ['Director 1'] }), 0.9),
			scored(film(4), 0.5)
		];
		expect(pickDiverse(sameDirector, vectors, 2).map((p) => p.film.tmdbId)).toEqual([1, 4]);
	});

	it('leaves out skipped films and the cards being kept', () => {
		const keep = ranked.filter((p) => p.film.tmdbId === 3);
		const picked = pickDiverse(ranked, vectors, 3, keep, new Set([1]));
		expect(picked.map((p) => p.film.tmdbId).sort()).toEqual([2, 4]);
	});
});
