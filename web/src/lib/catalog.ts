import { readVectors, type Vectors } from './recommend';
import type { CatalogFilm, Film, ListedFilm, MyFilm, Ratings } from './types';

const NO_RATINGS: Ratings = {
	imdbRating: null,
	imdbVotes: null,
	lbRating: null,
	lbVotes: null,
	lbSlug: null
};

// the catalog is built daily and shipped next to the site. locally it usually isn't there.
export async function loadCatalog(): Promise<CatalogFilm[]> {
	try {
		const res = await fetch('/catalog.json');
		return res.ok ? ((await res.json()) as CatalogFilm[]) : [];
	} catch {
		return [];
	}
}

/** null when the site was deployed without vectors, as in local development. */
export async function loadVectors(catalog: CatalogFilm[]): Promise<Vectors | null> {
	try {
		const res = await fetch('/vectors.bin');
		if (!res.ok) return null;
		return readVectors(
			await res.arrayBuffer(),
			catalog.map((f) => f.tmdbId)
		);
	} catch {
		return null;
	}
}

export function withoutRatings(film: CatalogFilm): Film {
	const { imdbRating, imdbVotes, lbRating, lbVotes, lbSlug, ...rest } = film;
	void [imdbRating, imdbVotes, lbRating, lbVotes, lbSlug];
	return rest;
}

function ratingsOf(film: CatalogFilm | undefined): Ratings {
	if (!film) return NO_RATINGS;
	const { imdbRating, imdbVotes, lbRating, lbVotes, lbSlug } = film;
	return { imdbRating, imdbVotes, lbRating, lbVotes, lbSlug };
}

export function combine(myFilms: MyFilm[], catalog: CatalogFilm[]): ListedFilm[] {
	const byId = new Map(catalog.map((f) => [f.tmdbId, f]));
	const mine = new Set(myFilms.map((f) => f.tmdbId));

	const listed: ListedFilm[] = myFilms.map(({ source, ...film }) => {
		void source;
		return { ...film, ...ratingsOf(byId.get(film.tmdbId)), mine: true };
	});

	for (const film of catalog) {
		if (mine.has(film.tmdbId)) continue;
		listed.push({
			...film,
			watched: false,
			watchedDate: null,
			rating: null,
			liked: false,
			rewatch: false,
			inWatchlist: false,
			watchlistAdded: null,
			mine: false
		});
	}
	return listed;
}
