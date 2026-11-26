import type { ListedFilm } from './types';

// Film vectors come from the catalog build: films with similar genres, keywords,
// plot and director point in similar directions.
export interface Vectors {
	dims: number;
	// Row i belongs to catalog film i. Each row has length 1, so a dot product is the cosine.
	rows: Float32Array;
	rowOf: Map<number, number>;
}

export function readVectors(bytes: ArrayBuffer, tmdbIds: number[]): Vectors {
	const raw = new Int8Array(bytes);
	const dims = raw.length / tmdbIds.length;
	if (!Number.isInteger(dims) || dims === 0) throw new Error("Vectors don't match the catalog");

	const rows = new Float32Array(raw.length);
	for (let start = 0; start < raw.length; start += dims) {
		let norm = 0;
		for (let d = 0; d < dims; d++) norm += raw[start + d] ** 2;
		const scale = norm ? 1 / Math.sqrt(norm) : 0;
		for (let d = 0; d < dims; d++) rows[start + d] = raw[start + d] * scale;
	}
	return { dims, rows, rowOf: new Map(tmdbIds.map((id, row) => [id, row])) };
}

export function similarity(v: Vectors, a: number, b: number): number {
	const { dims, rows } = v;
	let sum = 0;
	for (let d = 0; d < dims; d++) sum += rows[a * dims + d] * rows[b * dims + d];
	return sum;
}

export interface Anchor {
	tmdbId: number;
	row: number;
	weight: number;
}

export interface Taste {
	liked: Anchor[];
	disliked: Anchor[];
}

// More anchors barely change the picks but cost time on every film.
const MAX_ANCHORS = 120;
const DAY = 24 * 60 * 60 * 1000;

// Something watched in the last year counts up to 50% more.
function recency(watchedDate: string | null, today: Date): number {
	if (!watchedDate) return 1;
	const age = (today.getTime() - new Date(watchedDate).getTime()) / DAY;
	return age < 365 ? 1 + 0.5 * (1 - Math.max(age, 0) / 365) : 1;
}

function strongest(anchors: Anchor[]): Anchor[] {
	return anchors.sort((a, b) => b.weight - a.weight).slice(0, MAX_ANCHORS);
}

/**
 * What the user's history says about their taste. Ratings are compared with the
 * user's own average, so a 3 means something different for a harsh rater.
 */
export function buildTaste(films: ListedFilm[], v: Vectors, today = new Date()): Taste {
	const watched = films.filter((f) => f.watched && v.rowOf.has(f.tmdbId));
	const ratings = watched.flatMap((f) => (f.rating === null ? [] : [f.rating]));
	const mean = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 3;
	const spread =
		Math.sqrt(ratings.reduce((sum, r) => sum + (r - mean) ** 2, 0) / (ratings.length || 1)) || 1;

	const liked: Anchor[] = [];
	const disliked: Anchor[] = [];
	for (const film of watched) {
		const row = v.rowOf.get(film.tmdbId)!;
		// An unrated film still says something: they chose to watch it.
		let weight = film.rating === null ? 0.3 : (film.rating - mean) / spread;
		if (film.liked) weight = Math.max(weight, 0) + 0.5;

		if (weight > 0) {
			liked.push({ tmdbId: film.tmdbId, row, weight: weight * recency(film.watchedDate, today) });
		} else if (weight <= -0.5) {
			disliked.push({ tmdbId: film.tmdbId, row, weight: -weight });
		}
	}
	return { liked: strongest(liked), disliked: strongest(disliked) };
}

/** Anchors for films picked by hand: the seeds, or the films in the trash. */
export function anchorsFor(v: Vectors, tmdbIds: number[], weight: number): Anchor[] {
	return tmdbIds.flatMap((tmdbId) => {
		const row = v.rowOf.get(tmdbId);
		return row === undefined ? [] : [{ tmdbId, row, weight }];
	});
}

export interface Closeness {
	// How close each catalog film is to the anchors, by row.
	score: Float32Array;
	// The two anchors each film is closest to, by row: [first, second], -1 when there is none.
	nearest: Int32Array;
}

/**
 * For every catalog film, the average closeness to its `top` nearest anchors,
 * with heavier anchors counting more.
 */
export function closeness(v: Vectors, anchors: Anchor[], top: number): Closeness {
	const count = v.rowOf.size;
	const score = new Float32Array(count);
	const nearest = new Int32Array(count * 2).fill(-1);
	if (!anchors.length) return { score, nearest };

	const { dims, rows } = v;
	const heaviest = Math.max(...anchors.map((a) => a.weight));
	const k = Math.min(top, anchors.length);
	// The k best values for each row, best first, and which anchor gave them.
	const best = new Float32Array(count * k).fill(-Infinity);
	const bestAnchor = new Int32Array(count * k);

	// This runs over every film for every anchor, so it is written for speed.
	anchors.forEach((anchor, i) => {
		const factor = 0.5 + (0.5 * anchor.weight) / heaviest;
		const a = rows.subarray(anchor.row * dims, (anchor.row + 1) * dims);
		for (let row = 0, base = 0; row < count; row++, base += dims) {
			let dot = 0;
			for (let d = 0; d < dims; d++) dot += rows[base + d] * a[d];
			const value = dot * factor;

			const first = row * k;
			if (value <= best[first + k - 1]) continue;
			let j = k - 1;
			while (j > 0 && best[first + j - 1] < value) {
				best[first + j] = best[first + j - 1];
				bestAnchor[first + j] = bestAnchor[first + j - 1];
				j--;
			}
			best[first + j] = value;
			bestAnchor[first + j] = i;
		}
	});

	for (let row = 0; row < count; row++) {
		const first = row * k;
		let sum = 0;
		for (let j = 0; j < k; j++) sum += best[first + j];
		score[row] = sum / k;
		nearest[row * 2] = anchors[bestAnchor[first]].tmdbId;
		if (k > 1) nearest[row * 2 + 1] = anchors[bestAnchor[first + 1]].tmdbId;
	}
	return { score, nearest };
}

// Pulls a score towards the middle when only a few people have rated the film.
function steady(value: number, votes: number | null, typicalVotes: number): number {
	const n = votes ?? 0;
	return (n * value + typicalVotes * 0.62) / (n + typicalVotes);
}

export function quality(film: ListedFilm): number {
	const parts: number[] = [];
	if (film.lbRating !== null) parts.push(steady(film.lbRating / 5, film.lbVotes, 2000));
	if (film.imdbRating !== null) parts.push(steady(film.imdbRating / 10, film.imdbVotes, 5000));
	return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 0.58;
}

function standardize(values: number[]): number[] {
	const mean = values.reduce((a, b) => a + b, 0) / (values.length || 1);
	const sd = Math.sqrt(values.reduce((s, x) => s + (x - mean) ** 2, 0) / (values.length || 1));
	return values.map((x) => (sd ? (x - mean) / sd : 0));
}

export interface Pick {
	film: ListedFilm;
	row: number;
	score: number;
	because: number[];
}

const WEIGHTS = { closeness: 1, quality: 0.4, dislike: 0.5, watchlist: 0.5 };

/** Candidates from best to worst. Films without a vector are left out. */
export function rank(
	candidates: ListedFilm[],
	v: Vectors,
	near: Closeness,
	dislike: Closeness
): Pick[] {
	const rows: number[] = [];
	const films: ListedFilm[] = [];
	for (const film of candidates) {
		const row = v.rowOf.get(film.tmdbId);
		if (row === undefined) continue;
		rows.push(row);
		films.push(film);
	}

	const close = standardize(rows.map((r) => near.score[r]));
	const good = standardize(films.map(quality));
	const unlike = standardize(rows.map((r) => dislike.score[r]));

	return films
		.map((film, i) => {
			const row = rows[i];
			const score =
				WEIGHTS.closeness * close[i] +
				WEIGHTS.quality * good[i] -
				// Only films that are clearly close to something disliked lose points.
				WEIGHTS.dislike * Math.max(0, unlike[i]) +
				(film.inWatchlist ? WEIGHTS.watchlist : 0);
			const because = [near.nearest[row * 2], near.nearest[row * 2 + 1]].filter((id) => id >= 0);
			return { film, row, score, because };
		})
		.sort((a, b) => b.score - a.score);
}

// How much a card loses for each bit of likeness to the cards already chosen.
const SAMENESS_PENALTY = 2;
const LOOK_AT = 300;

/**
 * Picks `count` films from the top of the ranking that aren't too alike, neither
 * to each other nor to the cards in `keep`, and never two by the same director.
 */
export function pickDiverse(
	ranked: Pick[],
	v: Vectors,
	count: number,
	keep: Pick[] = [],
	skip: Set<number> = new Set()
): Pick[] {
	const taken = new Set(keep.map((p) => p.film.tmdbId));
	const pool = ranked
		.filter((p) => !skip.has(p.film.tmdbId) && !taken.has(p.film.tmdbId))
		.slice(0, LOOK_AT);
	const chosen: Pick[] = [];

	while (chosen.length < count && pool.length) {
		const others = [...keep, ...chosen];
		const directors = new Set(others.flatMap((p) => p.film.directors));
		let bestIndex = -1;
		let bestValue = -Infinity;
		pool.forEach((p, i) => {
			if (p.film.directors.some((d) => directors.has(d))) return;
			const sameness = Math.max(0, ...others.map((o) => similarity(v, p.row, o.row)));
			const value = p.score - SAMENESS_PENALTY * sameness;
			if (value > bestValue) {
				bestValue = value;
				bestIndex = i;
			}
		});
		// Every film left shares a director with a card: let one through rather than show nothing.
		if (bestIndex === -1) bestIndex = 0;
		chosen.push(pool.splice(bestIndex, 1)[0]);
	}
	return chosen;
}
